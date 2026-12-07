const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { UserPlus, Mail, Shield, Ban, CheckCircle, Eye } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("user");
  const [inviting, setInviting] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [userHistory, setUserHistory] = useState([]);
  const [userFavs, setUserFavs] = useState([]);

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.User.list("-created_date", 100);
      setUsers(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const invite = async () => {
    if (!inviteEmail.trim()) return;
    setInviting(true);
    try {
      await db.users.inviteUser(inviteEmail.trim(), inviteRole);
      toast({ title: "Convite enviado!", description: `Email enviado para ${inviteEmail}` });
      setInviteEmail("");
      load();
    } catch (e) {
      toast({ title: "Erro ao convidar", description: String(e.message || e) });
    } finally { setInviting(false); }
  };

  const changeRole = async (userId, newRole) => {
    try {
      await db.entities.User.update(userId, { role: newRole });
      toast({ title: "Função alterada!" });
      load();
      if (selectedUser?.id === userId) setSelectedUser((u) => ({ ...u, role: newRole }));
    } catch (e) {
      toast({ title: "Erro ao alterar função", description: String(e.message || e) });
    }
  };

  const viewUserDetails = async (u) => {
    setSelectedUser(u);
    setUserHistory([]);
    setUserFavs([]);
    try {
      const [history, favs] = await Promise.all([
        db.entities.WatchHistory.filter({ created_by_id: u.id }, "-last_watched_at", 20).catch(() => []),
        db.entities.Favorite.filter({ created_by_id: u.id }, "-created_date", 20).catch(() => []),
      ]);
      setUserHistory(history);
      setUserFavs(favs);
    } catch (e) {}
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="font-semibold flex items-center gap-2"><UserPlus className="w-5 h-5 text-primary" /> Convidar usuário</h3>
        <div className="grid sm:grid-cols-[1fr_auto_auto] gap-3">
          <div>
            <Label className="mb-1.5 block">Email</Label>
            <Input type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="usuario@email.com" />
          </div>
          <div>
            <Label className="mb-1.5 block">Função</Label>
            <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} className="h-9 rounded-md border border-input bg-transparent px-3 text-sm">
              <option value="user">Usuário</option>
              <option value="admin">Administrador</option>
            </select>
          </div>
          <div className="flex items-end">
            <Button onClick={invite} disabled={inviting} className="bg-primary">{inviting ? "Enviando..." : <><Mail className="w-4 h-4 mr-2" /> Convidar</>}</Button>
          </div>
        </div>
      </div>

      {selectedUser && (
        <div className="rounded-xl border border-primary/30 bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2"><Eye className="w-5 h-5 text-primary" /> Detalhes do usuário</h3>
            <button onClick={() => setSelectedUser(null)} className="text-muted-foreground hover:text-foreground text-sm">Fechar</button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div><p className="text-muted-foreground text-xs">Nome</p><p className="font-medium">{selectedUser.full_name || "Sem nome"}</p></div>
            <div><p className="text-muted-foreground text-xs">Email</p><p className="font-medium">{selectedUser.email}</p></div>
            <div><p className="text-muted-foreground text-xs">Função</p><p className="font-medium">{selectedUser.role}</p></div>
            <div><p className="text-muted-foreground text-xs">Cadastro</p><p className="font-medium">{new Date(selectedUser.created_date).toLocaleDateString("pt-BR")}</p></div>
          </div>
          <div>
            <Label className="mb-1.5 block">Alterar função</Label>
            <div className="flex gap-2 flex-wrap">
              {["user", "admin"].map((r) => (
                <button key={r} onClick={() => changeRole(selectedUser.id, r)} className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${selectedUser.role === r ? "bg-primary text-white" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                  {r === "admin" ? "Administrador" : "Usuário"}
                </button>
              ))}
            </div>
          </div>
          {userHistory.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Histórico de visualização ({userHistory.length})</p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {userHistory.map((h) => (
                  <div key={h.id} className="text-xs text-muted-foreground flex justify-between">
                    <span className="truncate">{h.content_title}</span>
                    <span>{h.last_watched_at ? new Date(h.last_watched_at).toLocaleDateString("pt-BR") : ""}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {userFavs.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Favoritos ({userFavs.length})</p>
              <div className="flex gap-2 flex-wrap">
                {userFavs.map((f) => (
                  <span key={f.id} className="text-xs px-2 py-1 rounded bg-secondary">{f.content_title}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div>
        <h3 className="text-lg font-semibold mb-3">Usuários ({users.length})</h3>
        {loading ? (
          <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
        ) : (
          <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
            {users.map((u) => (
              <div key={u.id} className="p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
                    {(u.full_name || u.email || "?").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{u.full_name || "Sem nome"}</p>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <select
                    value={u.role || "user"}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                    className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
                  >
                    <option value="user">Usuário</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button onClick={() => viewUserDetails(u)} className="p-2 rounded-lg bg-secondary hover:bg-secondary/80" title="Ver detalhes">
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}