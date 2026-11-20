import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FlaskConical, LogOut } from "lucide-react";
import { toast } from "sonner";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useHayEjemplo, useMe, useRefrescar } from "@/lib/data";

const NAV = [
  { to: "/scorecard", label: "Scorecard" },
  { to: "/incidencias", label: "Incidencias" },
  { to: "/mediciones", label: "Mediciones" },
  { to: "/ciclo", label: "Ciclo mensual" },
  { to: "/informe", label: "Informe mensual" },
  { to: "/indicadores", label: "Indicadores" },
  { to: "/dominios", label: "Dominios y roles" },
] as const;

const ROL_TXT: Record<string, string> = { steward: "Data Steward", owner: "Data Owner", comite: "Comité", admin: "Administrador" };

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const { data: hayEjemplo } = useHayEjemplo();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const refrescar = useRefrescar();

  async function salir() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }
  async function quitarEjemplo() {
    const { error } = await supabase.rpc("quitar_datos_ejemplo");
    if (error) { toast.error(error.message); return; }
    toast.success("Datos de ejemplo eliminados");
    refrescar();
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="no-print border-b bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/scorecard" className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-sidebar-primary text-sm font-bold text-sidebar-primary-foreground">HC</span>
            <span className="leading-tight">
              <span className="block text-sm font-semibold">Tablero de Calidad de Datos</span>
              <span className="block text-xs opacity-75">Hogar de Cristo</span>
            </span>
          </Link>
          <nav className="flex flex-1 flex-wrap gap-1">
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className="rounded-md px-3 py-1.5 text-sm opacity-85 hover:bg-sidebar-accent hover:opacity-100"
                activeProps={{ className: "bg-sidebar-accent opacity-100 font-semibold" }}
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-right">
              <span className="block font-medium">{me?.nombre}</span>
              <span className="block opacity-75">{me?.roles.map((r) => ROL_TXT[r]).join(", ")}</span>
            </span>
            <Button size="sm" variant="secondary" onClick={salir}><LogOut className="h-4 w-4" />Salir</Button>
          </div>
        </div>
      </header>
      {hayEjemplo && (
        <div className="no-print border-b bg-warn-soft">
          <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-2 text-sm text-foreground">
            <span className="flex items-center gap-2"><FlaskConical className="h-4 w-4 text-warn" aria-hidden />
              <b>Datos de ejemplo activos.</b> Los valores e incidencias marcados son ficticios.</span>
            {me?.isAdmin && <Button size="sm" variant="outline" onClick={quitarEjemplo}>Quitar datos de ejemplo</Button>}
          </div>
        </div>
      )}
      <main className="mx-auto max-w-[1600px] px-4 py-6">{children}</main>
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-end gap-3">{children}</div>
    </div>
  );
}
