const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

# Relatório de Segurança — NOTURN FILMS

Documento vivo. Atualizado em 2026-11-30.

## Arquitetura analisada

| Camada | Tecnologia |
| --- | --- |
| Front-end | React 18 + Vite, React Router, Tailwind, shadcn/ui |
| Backend | Base44 (auth gerenciada, entidades com RLS, funções em `base44/functions`) |
| Banco | Banco gerenciado da plataforma, acessado por SDK de entidades (sem SQL) |
| Catálogo externo | TMDB (somente leitura) e EmbedPlayAPI para reprodução |

Não há servidor próprio, banco SQL, ORM nem migrações SQL. Vários itens do
checklist clássico são atendidos pela plataforma e foram verificados, não
reimplementados.

---

## 1. HTTPS — IMPLEMENTADO (plataforma)

Todo o tráfego é servido por HTTPS pela plataforma (`https://noturnfilms.db.app`).
Adicionado `Permissions-Policy` e `X-Content-Type-Options` em `index.html`, além do
CSP já existente. HSTS e cabeçalhos de resposta completos são definidos pela borda
da plataforma, não pelo código do app.

## 2. Senhas com hash — IMPLEMENTADO (plataforma)

O app nunca recebe, processa ou armazena senhas em texto puro: `Login`/`Register`
enviam as credenciais ao endpoint de autenticação da plataforma, que faz o hash e a
verificação. Nenhuma senha é gravada em entidade, log ou localStorage.

## 3. MFA — IMPLEMENTADO (código) / requer ativação

`src/pages/Login.jsx` agora usa `loginWithMfa`; quando a resposta é `mfa_required`,
a tela `MfaScreen` + `MfaFlow` substitui o formulário (TOTP ou SMS, código, reenvio,
dispositivo confiável). A rota `/mfa` foi registrada em `src/App.jsx` e também serve
para gerenciar os fatores.

**Ação necessária no painel:** ativar *Settings → Authentication → Require MFA* para
exigir o segundo fator de todos os usuários.

## 4. Rate limit — PARCIAL

- Cliente: `loginThrottleState()` bloqueia após 5 tentativas em 15 min (localStorage).
- Servidor: `securityLog` limita a 10 eventos por minuto por usuário/worker.
- Plataforma: o endpoint de autenticação já aplica limite próprio.
- Não há rate limit genérico por IP nas rotas de dados — isso é responsabilidade da
  borda da plataforma, não do código do app.

## 5. Validação de inputs — IMPLEMENTADO

`src/lib/security.js` centraliza: `isValidEmail`, `sanitizeText`, `sanitizeUrl`,
`toIntInRange`, `toFloatInRange`, `splitList`, `isSafeContentId`.
Aplicado em `Login` (e-mail/senha) e no cadastro de filmes do admin (título, ano
1888–2100, duração 1–600 min, nota 0–10, URLs, listas com limite).
As funções `securityLog` e `exportBackup` validam o payload no servidor.

## 6. Sanitização / XSS — IMPLEMENTADO

- React escapa todo texto renderizado; o único `dangerouslySetInnerHTML` do projeto
  é o do `ui/chart.jsx` (CSS estático do shadcn), sem entrada de usuário.
- `sanitizeText` remove caracteres de controle e limita tamanho antes de gravar.
- CSP em `index.html` com `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`
  e `frame-src` restrito a EmbedPlayAPI, YouTube e Vimeo.
- `sanitizeUrl` impede `javascript:` e `data:` em campos de URL do admin.

## 7. SQL Injection — NÃO APLICÁVEL

O app não usa SQL: todo acesso a dados passa pelo SDK de entidades da plataforma, que
envia consultas estruturadas (sem concatenação de string). Não há ORM nem query crua
no código.

## 8. Migrations — NÃO APLICÁVEL (equivalente existente)

Não há banco relacional. O schema de cada entidade é declarado em
`base44/entities/*.jsonc` e versionado no Git — a alteração de schema é o próprio
"migration", aplicado pela plataforma ao salvar o arquivo.

## 9. Rollback — PARCIAL

- Código e schemas: `git revert` / `git checkout` (versionado).
- Dados: a plataforma permite restaurar registros excluídos pela interface; e o
  backup JSON (item 15) serve como ponto de retorno.
- Não existe migração SQL a reverter.

## 10. Controle de acesso — IMPLEMENTADO

Revisadas todas as 18 entidades:

| Entidade | Regra |
| --- | --- |
| `Movie`, `Series`, `Season`, `Episode`, `Channel`, `Program`, `Genre`, `HomeSection` | leitura pública (catálogo); escrita apenas `admin` |
| `Profile`, `Favorite`, `WatchHistory` | somente o dono (`created_by_id`) |
| `Rating` | leitura pública (avaliações); escrita do autor |
| `Notification` | dono, destinatário, broadcast ou admin |
| `SupportTicket`, `SupportMessage` | autor ou admin |
| `AdminLog` | somente admin |
| `SiteSettings` | leitura pública; escrita admin |

**Correção aplicada:** o campo `tmdb_api_key` existia em `SiteSettings`, entidade de
leitura pública — qualquer usuário podia ler a chave. O campo foi removido do schema
e do painel; segredos agora vão apenas para *Dashboard → Secrets*.

O painel admin exige papel de equipe (`admin`, `super_admin`, `editor`, `moderator`,
`support`) para renderizar.

## 11. Expiração de sessão — PARCIAL

- Implementado `useIdleLogout` (`src/lib/useIdleLogout.js`): encerra a sessão após
  30 min sem atividade, escutando mouse, teclado, toque e scroll, com log do evento.
- A expiração/renovação do token em si é da plataforma (JWT), não do app.

## 12. Secrets — PARCIAL

- Removido o campo de chave no banco (item 10).
- As funções de backend usam `createClientFromRequest`/`asServiceRole` e não contêm
  credenciais; novos segredos devem ser cadastrados em *Dashboard → Secrets*
  (`process.env`/`secrets.get`).
- **Pendência conhecida:** o token de leitura do TMDB está embutido em
  `src/lib/tmdb.js` e por isso é visível no bundle do navegador. É uma chave de
  catálogo público, somente leitura, mas o correto é movê-la para uma função de proxy
  com o token em `Secrets`. Isso exige cadastrar o segredo antes de remover o valor
  atual, senão o catálogo para de carregar.

## 13. CORS — IMPLEMENTADO (plataforma)

As funções são chamadas pelo SDK a partir da própria origem (`/functions/...`), sem
`Access-Control-Allow-Origin: *`. O app não expõe API própria com CORS aberto.

## 14. Logs — IMPLEMENTADO

- `base44/functions/securityLog` grava em `AdminLog` (`entity_type: "Security"`) apenas
  eventos de uma allowlist (`auth.login_failed`, `auth.login_success`, `auth.logout`,
  `auth.idle_timeout`, `auth.throttled`, `security.tamper`, `admin.action`).
- Os campos são truncados e têm caracteres de controle removidos; **nenhuma senha,
  token ou dado sensível é aceito ou gravado**.
- `AdminLog` é legível apenas por admin.

## 15. Backups — IMPLEMENTADO (sob demanda)

`base44/functions/exportBackup` (somente admin, paginado, limite de 2.000 linhas por
entidade) exporta todas as entidades em JSON. No painel, aba **Segurança → Baixar
backup**, o arquivo é baixado para o operador guardar.

Recomendação operacional: gerar o backup semanalmente e guardar fora da plataforma
(nuvem própria). Backup automático gerenciado não é configurável pelo código do app.

## 16. Criptografia — IMPLEMENTADO (plataforma)

Dados em trânsito via TLS e em repouso criptografados pela plataforma. O app não
armazena dados de cartão, documentos ou credenciais — não há campo sensível que exija
criptografia em nível de aplicação.

## 17. Dependências — IMPLEMENTADO

Atualizados para a correção mais recente dentro da mesma versão principal: `vite`
6.4.6, `postcss` 8.5.34, `moment` 2.31.0 e `baseline-browser-mapping` 2.11.41.
Resultado do `npm audit`: de **19 vulnerabilidades (9 high, 8 moderate, 2 low)** para
**13 (5 high, 6 moderate, 2 low)**, zero críticas. As restantes exigem salto de versão
principal (`react-router-dom` 7, `zod` 4, `react-quill-new` 3.7) e não foram forçadas
para não quebrar o app — ficam registradas como pendência de manutenção.

## 18. PMP (proteção contra manipulação de parâmetros) — IMPLEMENTADO

- Ids de rota validados por `isSafeContentId` em `MovieDetail`, `SeriesDetail` e
  `Watch` antes de qualquer consulta.
- `safeReturnTo` rejeita redirecionamento para outra origem, remove parâmetros de
  bootstrap (`app_id`, `app_base_url`, `access_token`, `from_url`, `returnTo`) e
  nunca retorna para uma tela de autenticação.
- Toda autorização real é revalidada no servidor pelo RLS: um id adulterado não
  concede acesso a registro de outro usuário.

## 19. Monitoramento — IMPLEMENTADO

Nova aba **Segurança** no painel admin: falhas de login nas últimas 24 h, total de
eventos, lista dos eventos recentes com autor e horário, e botão de backup.
Erros de runtime ficam em *Dashboard → Logs*.

## 20. Plano de recuperação — IMPLEMENTADO (documentado)

1. **Detecção:** acompanhar a aba Segurança (picos de `auth.login_failed`/`auth.throttled`).
2. **Contenção:** desativar a conta comprometida em *App Users*, forçar redefinição de
   senha, revisar `AdminLog`.
3. **Correção:** `git revert` do commit suspeito; publicar novamente.
4. **Restauração de dados:** usar o JSON do backup mais recente como referência e
   recriar/importar os registros afetados (a plataforma também restaura registros
   excluídos pela interface).
5. **Pós-incidente:** rotacionar segredos em *Dashboard → Secrets*, revisar RLS e
   registrar o ocorrido.

---

## Bugs corrigidos nesta revisão

1. **Loop de redirecionamento no login** (`/login?from_url=/login?from_url=...`):
   `navigateToLogin` agora não redireciona quando já está em uma tela de autenticação,
   passa apenas o caminho interno (sem URL completa) e limpa o `base44_from_url`
   envenenado no localStorage. `App.jsx` só redireciona fora das rotas de auth, e
   `safeReturnTo` descarta destinos que sejam telas de auth.
2. **Item fixado "Grand Theft Auto: Um Olhar Estendido"** removido da Home (era um
   `findByImdb("tt43749709")` fixo no código que forçava o título no topo).
