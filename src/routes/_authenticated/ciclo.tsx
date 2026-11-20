import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/app/AppShell";
import { FiltroMes } from "@/components/app/Filtros";
import { fmtFecha, fmtNum, PASOS, periodoDe } from "@/lib/calidad";
import { hoyISO, useRefrescar } from "@/lib/data";
import { useTablero } from "@/lib/useTablero";

interface Busqueda { per?: string }
export const Route = createFileRoute("/_authenticated/ciclo")({
  validateSearch: (s: Record<string, unknown>): Busqueda => (typeof s["per"] === "string" ? { per: s["per"] } : {}),
  head: () => ({ meta: [{ title: "Ciclo mensual — Tablero de Calidad de Datos" }, { name: "description", content: "Lista de verificación mensual por subdominio." }] }),
  component: Ciclo,
});

function Ciclo() {
  const { per } = Route.useSearch();
  const navigate = useNavigate({ from: "/ciclo" });
  const periodo = per ?? periodoDe(new Date());
  const { cargando, dominios, datos, me } = useTablero();
  const refrescar = useRefrescar();

  async function marcar(sub: string, paso: string, completado: boolean) {
    const { error } = await supabase.from("ciclo_mensual").upsert(
      { periodo, subdominio_id: sub, paso, completado, fecha: completado ? hoyISO() : null },
      { onConflict: "periodo,subdominio_id,paso" },
    );
    if (error) { toast.error(error.message); return; }
    refrescar();
  }

  if (cargando) return <p className="text-muted-foreground">Cargando…</p>;
  return (
    <div>
      <PageHeader title="Ciclo mensual" subtitle="Perfilar, Validar, Medir, Corregir y Reportar en cada subdominio.">
        <FiltroMes value={periodo} onChange={(v) => navigate({ search: { per: v } })} />
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {dominios.map((d) => {
          const filas = datos.ciclo.filter((c) => c.periodo === periodo && c.subdominio_id === d.id);
          const hechos = filas.filter((f) => f.completado).length;
          const editable = !!me?.canEditSub(d.id);
          return (
            <div key={d.id} className="rounded-lg border bg-card p-4">
              <div className="flex items-baseline justify-between">
                <h3 className="font-semibold text-foreground">{d.subdominio}{d.prioritario && <span className="ml-1 text-xs text-primary">★</span>}</h3>
                <span className="text-sm tabular-nums text-muted-foreground">{fmtNum((hechos / 5) * 100)}</span>
              </div>
              <Progress value={(hechos / 5) * 100} className="mt-2 h-2" />
              <ul className="mt-3 space-y-2">
                {PASOS.map((p, idx) => {
                  const f = filas.find((x) => x.paso === p);
                  return (
                    <li key={p} className="flex items-center gap-2 text-sm">
                      <Checkbox id={`${d.id}-${p}`} checked={!!f?.completado} disabled={!editable} onCheckedChange={(c) => marcar(d.id, p, c === true)} />
                      <label htmlFor={`${d.id}-${p}`} className="flex-1">{idx + 1}. {p}</label>
                      {f?.completado && <span className="text-xs text-muted-foreground">{fmtFecha(f.fecha)}</span>}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}
