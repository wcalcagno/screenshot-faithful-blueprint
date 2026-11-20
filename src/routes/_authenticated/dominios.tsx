import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/app/AppShell";
import { useDominios, useMe, useRefrescar, type Rol } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/dominios")({
  head: () => ({ meta: [{ title: "Dominios y roles — Tablero de Calidad de Datos" }, { name: "description", content: "Dominios, subdominios y asignación de roles." }] }),
  component: Dominios,
});

const ROLES: { id: Rol; l: string }[] = [{ id: "steward", l: "Steward" }, { id: "owner", l: "Owner" }, { id: "comite", l: "Comité" }, { id: "admin", l: "Admin" }];

function Dominios() {
  const { data: dominios = [] } = useDominios();
  const { data: me } = useMe();
  const refrescar = useRefrescar();
  const admin = !!me?.isAdmin;
  const { data: usuarios = [] } = useQuery({
    queryKey: ["usuarios-admin"],
    enabled: admin,
    queryFn: async () => {
      const [p, r, a] = await Promise.all([
        supabase.from("profiles").select("id,email,nombre").order("created_at"),
        supabase.from("user_roles").select("user_id,role"),
        supabase.from("asignaciones").select("user_id,subdominio_id"),
      ]);
      return (p.data ?? []).map((u) => ({
        ...u,
        roles: (r.data ?? []).filter((x) => x.user_id === u.id).map((x) => x.role as Rol),
        subs: (a.data ?? []).filter((x) => x.user_id === u.id).map((x) => x.subdominio_id),
      }));
    },
  });

  async function toggleRol(uid: string, role: Rol, on: boolean) {
    const { error } = on ? await supabase.from("user_roles").insert({ user_id: uid, role }) : await supabase.from("user_roles").delete().eq("user_id", uid).eq("role", role);
    if (error) { toast.error(error.message); return; }
    refrescar();
  }
  async function toggleSub(uid: string, sub: string, on: boolean) {
    const { error } = on ? await supabase.from("asignaciones").insert({ user_id: uid, subdominio_id: sub }) : await supabase.from("asignaciones").delete().eq("user_id", uid).eq("subdominio_id", sub);
    if (error) { toast.error(error.message); return; }
    refrescar();
  }

  const grupos = [...new Set(dominios.map((d) => d.dominio))];
  return (
    <div>
      <PageHeader title="Dominios y roles" subtitle="★ = subdominio prioritario." />
      <div className="mb-8 grid gap-4 md:grid-cols-3">
        {grupos.map((g) => (
          <div key={g} className="rounded-lg border bg-card p-4">
            <h3 className="font-semibold text-foreground">{g}</h3>
            <ul className="mt-2 space-y-1 text-sm">{dominios.filter((d) => d.dominio === g).map((d) => <li key={d.id}>{d.subdominio}{d.prioritario && <span className="ml-1 text-primary">★</span>}</li>)}</ul>
          </div>
        ))}
      </div>
      {admin ? (
        <div className="overflow-x-auto rounded-lg border bg-card">
          <Table>
            <TableHeader><TableRow>
              <TableHead>Usuario</TableHead>{ROLES.map((r) => <TableHead key={r.id}>{r.l}</TableHead>)}
              {dominios.map((d) => <TableHead key={d.id} className="text-xs">{d.subdominio}</TableHead>)}
            </TableRow></TableHeader>
            <TableBody>
              {usuarios.map((u) => (
                <TableRow key={u.id}>
                  <TableCell><span className="font-medium">{u.nombre}</span><span className="block text-xs text-muted-foreground">{u.email}</span></TableCell>
                  {ROLES.map((r) => (
                    <TableCell key={r.id}><Checkbox aria-label={`${r.l} ${u.email}`} checked={u.roles.includes(r.id)} disabled={u.id === me?.id && r.id === "admin"} onCheckedChange={(c) => toggleRol(u.id, r.id, c === true)} /></TableCell>
                  ))}
                  {dominios.map((d) => (
                    <TableCell key={d.id}><Checkbox aria-label={`${d.subdominio} ${u.email}`} checked={u.subs.includes(d.id)} onCheckedChange={(c) => toggleSub(u.id, d.id, c === true)} /></TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : <p className="text-sm text-muted-foreground">Solo el administrador puede asignar roles y subdominios.</p>}
    </div>
  );
}
