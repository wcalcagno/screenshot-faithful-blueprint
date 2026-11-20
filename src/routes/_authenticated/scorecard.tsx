import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlarmClock, AlertOctagon, CalendarClock, FileCheck2, Gavel, Database } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PageHeader } from "@/components/app/AppShell";
import { FiltroMes, FiltroSub } from "@/components/app/Filtros";
import { IndicadorCard } from "@/components/app/IndicadorCard";
import { IndicadorPanel } from "@/components/app/IndicadorPanel";
import { IncidenciaForm, type PrecargaIncidencia } from "@/components/app/IncidenciaForm";
import { enBandeja, periodoDe, PERSPECTIVAS, semaforo, serieIndicador, ultimosPeriodos, type FiltroBandeja, type IndicadorDef } from "@/lib/calidad";
import { hoyISO, useHayEjemplo, useRefrescar } from "@/lib/data";
import { resolverSubs, useTablero } from "@/lib/useTablero";

interface Busqueda { sub?: string; per?: string; n?: number }

export const Route = createFileRoute("/_authenticated/scorecard")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({
    ...(typeof s["sub"] === "string" ? { sub: s["sub"] } : {}),
    ...(typeof s["per"] === "string" ? { per: s["per"] } : {}),
    ...(s["n"] === 12 || s["n"] === "12" ? { n: 12 } : {}),
  }),
  head: () => ({ meta: [{ title: "Scorecard — Tablero de Calidad de Datos" }, { name: "description", content: "Balanced Scorecard de calidad de datos por perspectiva." }] }),
  component: Scorecard,
});

const BANDEJA: { id: FiltroBandeja; label: string; Icon: typeof AlarmClock }[] = [
  { id: "vencidas", label: "Vencidas", Icon: AlarmClock },
  { id: "criticas", label: "Críticas abiertas", Icon: AlertOctagon },
  { id: "validacion", label: "En validación", Icon: FileCheck2 },
  { id: "escaladas", label: "Escaladas sin decisión", Icon: Gavel },
  { id: "vencen7", label: "Vencen en 7 días", Icon: CalendarClock },
];

function Scorecard() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/scorecard" });
  const { cargando, error, datos, dominios, indicadores, incidencias, me } = useTablero();
  const { data: hayEjemplo } = useHayEjemplo();
  const refrescar = useRefrescar();
  const [abierto, setAbierto] = useState<IndicadorDef | null>(null);
  const [form, setForm] = useState<PrecargaIncidencia | null>(null);
  const [cargandoEj, setCargandoEj] = useState(false);

  const subFiltro = search.sub ?? (me?.subdominios.length ? "mis" : "todos");
  const periodo = search.per ?? periodoDe(new Date());
  const n = search.n ?? 6;
  const subs = resolverSubs(subFiltro, dominios, me?.subdominios ?? []);
  const periodos = ultimosPeriodos(periodo, n);
  const hoy = hoyISO();

  const series = useMemo(() => {
    const m = new Map<string, { periodo: string; valor: number | null }[]>();
    for (const ind of indicadores) m.set(ind.codigo, serieIndicador(ind, periodos, subs, datos));
    return m;
  }, [indicadores, periodos.join(), subs.join(), datos]);

  const enMeta = (lista: IndicadorDef[]) =>
    lista.filter((i) => semaforo(series.get(i.codigo)?.at(-1)?.valor ?? null, i) === "verde").length;

  const incsSubs = incidencias.filter((i) => subs.includes(i.subdominio_id));

  async function cargarEjemplo() {
    setCargandoEj(true);
    const { error } = await supabase.rpc("cargar_datos_ejemplo");
    setCargandoEj(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Datos de ejemplo cargados");
    refrescar();
  }

  if (cargando) return <p className="text-muted-foreground">Cargando tablero…</p>;
  if (error) return <p className="text-destructive">No se pudo cargar el tablero: {error.message}</p>;

  return (
    <div>
      <PageHeader title="Scorecard de calidad de datos" subtitle={`${enMeta(indicadores)} de ${indicadores.length} indicadores en meta`}>
        <FiltroSub value={subFiltro} onChange={(v) => navigate({ search: (p) => ({ ...p, sub: v }) })} dominios={dominios} />
        <FiltroMes value={periodo} onChange={(v) => navigate({ search: (p) => ({ ...p, per: v }) })} />
        <div className="space-y-1">
          <Label className="text-xs">Tendencia</Label>
          <ToggleGroup type="single" variant="outline" value={String(n)} onValueChange={(v) => v && navigate({ search: (p) => { const { n: _n, ...r } = p; return v === "12" ? { ...r, n: 12 } : r; } })}>
            <ToggleGroupItem value="6">6 meses</ToggleGroupItem>
            <ToggleGroupItem value="12">12 meses</ToggleGroupItem>
          </ToggleGroup>
        </div>
        {me?.isAdmin && !hayEjemplo && (
          <Button variant="outline" onClick={cargarEjemplo} disabled={cargandoEj}><Database className="h-4 w-4" />{cargandoEj ? "Cargando…" : "Cargar datos de ejemplo"}</Button>
        )}
      </PageHeader>

      <section aria-label="Mi bandeja de hoy" className="mb-8 rounded-lg border bg-card p-4">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Mi bandeja de hoy</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          {BANDEJA.map(({ id, label, Icon }) => {
            const c = incsSubs.filter((i) => enBandeja(i, id, hoy)).length;
            return (
              <Link key={id} to="/incidencias" search={{ bandeja: id }}
                className="flex items-center gap-3 rounded-md border bg-background p-3 transition hover:border-primary hover:bg-accent">
                <Icon className={c > 0 ? "h-5 w-5 text-bad" : "h-5 w-5 text-muted-foreground"} aria-hidden />
                <span>
                  <span className="block text-2xl font-bold tabular-nums text-foreground">{c}</span>
                  <span className="block text-xs text-muted-foreground">{label}</span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <div className="space-y-8">
        {PERSPECTIVAS.map((p) => {
          const lista = indicadores.filter((i) => i.perspectiva === p.id);
          return (
            <section key={p.id}>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2 border-b pb-2">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{p.titulo}</h2>
                  <p className="text-sm text-muted-foreground">{p.objetivo}</p>
                </div>
                <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">
                  {enMeta(lista)} de {lista.length} en meta
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                {lista.map((ind) => (
                  <IndicadorCard key={ind.codigo} ind={ind} serie={series.get(ind.codigo) ?? []} onClick={() => setAbierto(ind)} />
                ))}
              </div>
            </section>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-muted-foreground">* Meta sugerida, editable en Indicadores.</p>

      <IndicadorPanel
        ind={abierto} onClose={() => setAbierto(null)} periodo={periodo} subs={subs} dominios={dominios}
        datos={datos} incidencias={incidencias}
        onRegistrarIncidencia={(sub, dim) => setForm({ ...(sub ? { subdominio_id: sub } : {}), dimension: dim })}
      />
      <IncidenciaForm open={!!form} onOpenChange={(o) => !o && setForm(null)} precarga={form ?? {}} />
    </div>
  );
}
