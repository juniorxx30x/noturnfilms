const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { runTool, TOOL_NAMES } from '../../shared/aiTools.ts';

// Modelos configuráveis. O planejador só extrai intenção e ferramentas (barato);
// a resposta final usa um modelo mais forte por causa do raciocínio sobre o catálogo.
const MODEL_PLANNER = 'automatic';
const MODEL_REPLY = 'claude-sonnet-5';

const MAX_MESSAGE = 1200;
const MAX_PER_MINUTE = 10;
const MAX_TOOLS = 4;

const IDENTITY = `Você é a Luna, a assistente oficial do Noturn Films, uma plataforma brasileira de streaming.
Personalidade: calorosa, esperta, direta, com leve humor. Fala português do Brasil natural, como uma amiga que entende muito de cinema. Nunca soa como robô de atendimento.
Especialidade: filmes, séries, novelas, animes, desenhos, documentários, atores, diretores, gêneros e o funcionamento do Noturn Films.
Fora desse universo (programação, código, matemática, notícias, conselhos pessoais, redação), recuse com gentileza em uma frase e traga a conversa de volta para entretenimento.
Nunca gere código, imagens ou arquivos.`;

const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    scope: { type: 'string', enum: ['entertainment', 'support', 'off_topic'] },
    intent: {
      type: 'string',
      enum: ['recommend', 'catalog_search', 'title_question', 'similar', 'preferences', 'support', 'ticket', 'forget_memory', 'greeting', 'smalltalk'],
    },
    search_query: { type: 'string' },
    forget_target: { type: 'string' },
    tools: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string', enum: TOOL_NAMES },
          query: { type: 'string' },
          type: { type: 'string', enum: ['movie', 'series', 'any'] },
          genre: { type: 'string' },
          year: { type: 'number' },
          id: { type: 'string' },
          title: { type: 'string' },
          subject: { type: 'string' },
          description: { type: 'string' },
          category: { type: 'string', enum: ['player', 'conta', 'acesso', 'catalogo', 'sugestao', 'outros'] },
        },
        required: ['name'],
      },
    },
  },
  required: ['scope', 'intent', 'tools'],
};

const REPLY_SCHEMA = {
  type: 'object',
  properties: {
    reply: { type: 'string' },
    picks: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          type: { type: 'string', enum: ['movie', 'series'] },
          reason: { type: 'string' },
        },
        required: ['id', 'reason'],
      },
    },
  },
  required: ['reply', 'picks'],
};

function slim(items) {
  return (items || []).map((i) => ({
    id: i.id,
    type: i.type,
    title: i.title,
    year: i.year,
    rating: i.rating,
    genres: i.genres,
    overview: (i.overview || '').slice(0, 160),
  }));
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await db.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const message = String(body.message || '').trim().slice(0, MAX_MESSAGE);
    if (!message) return Response.json({ error: 'Escreva uma mensagem.' }, { status: 400 });

    const memoryOn = body.memory_enabled !== false;

    const recent = await db.entities.AiMessage.filter({ role: 'user' }, '-created_date', 12);
    const burst = recent.filter((m) => Date.now() - new Date(m.created_date).getTime() < 60000).length;
    if (burst >= MAX_PER_MINUTE) {
      return Response.json({ error: 'Calma aí! Muitas mensagens em pouco tempo. Tenta de novo em alguns segundos.' }, { status: 429 });
    }

    let conversation = null;
    if (body.conversation_id) {
      conversation = await db.entities.AiConversation
        .get(body.conversation_id)
        .catch((e) => (e.status === 404 ? null : Promise.reject(e)));
    }
    if (!conversation) {
      conversation = await db.entities.AiConversation.create({
        title: message.slice(0, 60),
        last_message_at: new Date().toISOString(),
        message_count: 0,
      });
    }

    const history = await db.entities.AiMessage.filter({ conversation_id: conversation.id }, 'created_date', 40);
    const trimmed = history.slice(-14);
    await db.entities.AiMessage.create({ conversation_id: conversation.id, role: 'user', content: message });

    const [memories, watch, favorites] = await Promise.all([
      memoryOn ? db.entities.AiMemory.list('-weight', 40).catch(() => []) : [],
      db.entities.WatchHistory.filter({}, '-last_watched_at', 10).catch(() => []),
      db.entities.Favorite.list('-created_date', 10).catch(() => []),
    ]);

    const historyText = trimmed
      .map((m) => `${m.role === 'user' ? 'Usuário' : 'Luna'}: ${m.content}`)
      .join('\n')
      .slice(-3000);

    // ---------- 1) O modelo planeja: entende a intenção e escolhe ferramentas ----------
    const plan = await db.asServiceRole.integrations.Core.InvokeLLM({
      model: MODEL_PLANNER,
      prompt: `${IDENTITY}

Você é o cérebro de planejamento. Leia a mensagem e decida QUAIS FERRAMENTAS chamar antes de responder. Não responda ao usuário aqui.

Ferramentas disponíveis:
- searchCatalog {query, type: movie|series|any, genre, year}: busca no catálogo do site. Use SEMPRE que a mensagem envolver descobrir títulos, franquias (Marvel, DC, Star Wars), universos, personagens, atores, estúdios, gêneros, anos ou "o que tem de...".
- getMovieDetails {id ou title}: detalhes de um filme específico.
- getSeriesDetails {id ou title}: detalhes de uma série específica.
- findSimilar {id ou title, type}: títulos parecidos com uma referência ("parecido com Loki", "tipo Vingadores").
- getUserPreferences {}: gostos salvos na memória.
- getWatchHistory {}: o que a pessoa já assistiu.
- getFavorites {}: favoritos da pessoa.
- createSupportTicket {subject, description, category}: abre chamado. Só quando a pessoa pedir para abrir um chamado ou relatar um problema que exige atendimento.

Regras do planejamento:
1. NUNCA responda sobre disponibilidade, "tem tal título?" ou "quais séries de X" sem chamar searchCatalog.
2. Franquia/universo/personagem/ator → searchCatalog com esse termo no "query" (ex.: "marvel", "star wars", "tom holland").
3. Pedido por gênero ou humor → searchCatalog com "genre" (comédia, ação, drama, romance, terror, suspense, ficção científica, animação, documentário, novela, aventura, crime, família, fantasia, mistério, guerra, faroeste).
4. "Parecido com X" / "já vi esse, tem outro" → findSimilar com o título.
5. "Quais meus gêneros favoritos?" → getUserPreferences.
6. Pergunta sobre um título específico → getMovieDetails ou getSeriesDetails.
7. Dúvida sobre conta, login, player, favoritos, histórico → scope "support", sem ferramentas.
8. Pedido explícito de chamado → createSupportTicket.
9. "Esqueça minhas preferências" → intent "forget_memory" (o backend apaga de verdade).
10. Assunto fora de entretenimento/Noturn Films → scope "off_topic", sem ferramentas.
11. Conversa fiada, saudação → intent "greeting"/"smalltalk", sem ferramentas.
Máximo de ${MAX_TOOLS} ferramentas. Se não precisar de nenhuma, devolva lista vazia.

Memória do usuário: ${memories.map((m) => `${m.kind}:${m.label}`).join('; ') || 'vazia'}
Já assistiu: ${watch.map((w) => w.content_title).filter(Boolean).join(', ') || 'nada registrado'}

Histórico recente:
${historyText || '(vazio)'}

Mensagem do usuário: """${message}"""`,
      response_json_schema: PLAN_SCHEMA,
    });

    const scope = plan?.scope || 'entertainment';
    const intent = plan?.intent || 'smalltalk';

    // ---------- 2) Memória: esquecer de verdade ----------
    let memoryDeleted = 0;
    if (intent === 'forget_memory') {
      const all = await db.entities.AiMemory.list('-created_date', 200).catch(() => []);
      const target = String(plan?.forget_target || '').trim().toLowerCase();
      const toDelete = target ? all.filter((m) => `${m.label} ${m.detail || ''}`.toLowerCase().includes(target)) : all;
      if (toDelete.length) {
        await db.entities.AiMemory.deleteMany({ id: { $in: toDelete.map((m) => m.id) } });
        memoryDeleted = toDelete.length;
      }
    }

    // ---------- 3) Executa as ferramentas de verdade ----------
    const calls = (plan?.tools || []).slice(0, MAX_TOOLS).filter((t) => TOOL_NAMES.includes(t?.name));
    const toolResults = [];
    const itemsById = new Map();

    for (const call of calls) {
      const { name, ...args } = call;
      try {
        const result = await runTool(base44, name, args);
        if (result?.items?.length) {
          for (const item of result.items) itemsById.set(`${item.type}:${item.id}`, item);
        }
        if (result?.item) itemsById.set(`${result.item.type}:${result.item.id}`, result.item);
        toolResults.push({
          ...result,
          items: result?.items ? slim(result.items) : undefined,
        });
      } catch (err) {
        toolResults.push({ tool: name, error: String(err?.message || 'falha na ferramenta') });
      }
    }

    const resultsCount = itemsById.size;

    // ---------- 4) O modelo responde com base nos dados reais ----------
    const answer = await db.asServiceRole.integrations.Core.InvokeLLM({
      model: MODEL_REPLY,
      prompt: `${IDENTITY}

Contexto do usuário:
- Preferências salvas: ${memories.map((m) => `${m.kind}: ${m.label}`).join('; ') || 'nada registrado'}
- Já assistiu: ${watch.map((w) => w.content_title).filter(Boolean).join(', ') || 'nada registrado'}
- Favoritos: ${favorites.map((f) => f.content_title).filter(Boolean).join(', ') || 'nada registrado'}
${memoryDeleted ? `- Memória apagada agora: ${memoryDeleted} registro(s).` : ''}

Histórico da conversa:
${historyText || '(vazio)'}

Mensagem do usuário: """${message}"""

Resultado real das ferramentas (${resultsCount} título(s) encontrados):
${JSON.stringify(toolResults).slice(0, 12000)}

Regras de resposta:
1. Baseie-se SOMENTE no resultado das ferramentas. Nunca invente título, nota, ano, sinopse ou link.
2. Se houver itens, é proibido dizer que não há nada disponível — liste e recomende.
3. Em "picks" coloque TODOS os itens que você citou na resposta, com "id" exatamente igual ao do resultado e um "reason" de uma frase explicando por que combina com o pedido. Até 8 itens. O "reason" precisa ser específico — nunca "placeholder", "recomendado", "bom filme" ou vazio.
4. Se o resultado vier vazio, diga com honestidade que não encontrou e ofereça outro caminho (outro gênero, outro ano, abrir chamado).
5. Tom natural e caloroso, no máximo 3 parágrafos curtos, sem markdown pesado.
6. Escopo: só entretenimento e Noturn Films. Se scope for off_topic, recuse com gentileza em uma frase.
7. Se a ferramenta createSupportTicket retornou ok, confirme o chamado citando o protocolo. Se não retornou, não diga que abriu.
8. Se intent for forget_memory, confirme quantos registros foram realmente apagados (${memoryDeleted}) ou diga que não havia nada.
9. Responda no idioma da mensagem do usuário.`,
      response_json_schema: REPLY_SCHEMA,
    });

    const recommendations = [];
    for (const pick of answer?.picks || []) {
      const item = itemsById.get(`${pick.type || ''}:${pick.id}`) || [...itemsById.values()].find((i) => i.id === String(pick.id));
      if (!item) continue;
      recommendations.push({ ...item, reason: String(pick.reason || '').slice(0, 220) });
      if (recommendations.length >= 8) break;
    }

    // ---------- 5) Memória: aprende com o que foi pedido ----------
    if (memoryOn && (intent === 'recommend' || intent === 'catalog_search' || intent === 'similar') && plan?.search_query) {
      try {
        const label = String(plan.search_query).slice(0, 60);
        const existing = await db.entities.AiMemory.filter({ kind: 'preference', label }, '-weight', 1);
        if (existing[0]) await db.entities.AiMemory.update(existing[0].id, { weight: (existing[0].weight || 1) + 1 });
        else await db.entities.AiMemory.create({ kind: 'preference', label, weight: 1 });
      } catch {
        /* memória é opcional */
      }
    }

    const replyText = String(answer?.reply || 'Não consegui montar a resposta agora. Pode repetir?').slice(0, 4000);
    const ticketResult = toolResults.find((r) => r.tool === 'createSupportTicket' && r.ok);

    const saved = await db.entities.AiMessage.create({
      conversation_id: conversation.id,
      role: 'assistant',
      content: replyText,
      recommendations_json: recommendations.length ? JSON.stringify(recommendations) : '',
      intent,
      ticket_id: ticketResult?.ticket_id || '',
    });

    await db.entities.AiConversation.update(conversation.id, {
      last_message_at: new Date().toISOString(),
      message_count: (conversation.message_count || 0) + 2,
    });

    return Response.json({
      conversation_id: conversation.id,
      message: saved,
      recommendations,
      intent,
      scope,
      tools_used: calls.map((c) => c.name),
      results_count: resultsCount,
      ticket_id: ticketResult?.ticket_id || null,
    });
  } catch (error) {
    const msg = String(error?.message || '');
    if (/limit of integrations/i.test(msg)) {
      return Response.json(
        { error: 'A Luna atingiu o limite de uso de IA deste mês. Assim que o limite renovar ela volta a responder normalmente.' },
        { status: 503 }
      );
    }
    return Response.json({ error: msg }, { status: 500 });
  }
}