import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/app/AppShell";
import { FiltroMes, FiltroSub } from "@/components/app/Filtros";
import { EstadoPill, Variacion } from "@/components/app/Estado";
import { escaladasSinDecision, fechaCorte, fmtFecha, fmtMeta, fmtNum, fmtPeriodo, PERSPECTIVAS, semaforo, sumarMeses, valorIndicador, variacion } from "@/lib/calidad";
import { resolverSubs, useTablero } from "@/lib/useTablero";

interface Busqueda { per?: string; sub?: string }
export const Route = createFileRoute("/_authenticated/informe")({
  validateSearch: (s: Record<string, unknown>): Busqueda => ({
    ...(typeof s["per"] === "string" ? { per: s["per"] } : {}),
    ...(typeof s["sub"] === "string" ? { sub: s["sub"] } : {}),
  }),
  head: () => ({ meta: [{ title: "Informe mensual — Tablero de Calidad de Datos" }, { name: "description", content: "Informe mensual imprimible para el Comité de Gobierno de Datos." }] }),
  component: Informe,
});

function Informe() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: "/informe" });
  const { cargando, dominios, indicadores, datos, incidencias, me, ref, periodoRef } = useTablero();
  const periodo = search.per ?? periodoRef;
  const sub = search.sub ?? "todos";
  if (cargando) return <p className="text-muted-foreground">Cargando…</p>;
  const subs = resolverSubs(sub, dominios, me?.subdominios ?? []);
  const nombreSub = (id: string) => dominios.find((d) => d.id === id)?.subdominio ?? "";
  const filas = indicadores.map((ind) => {
    const v = valorIndicador(ind, periodo, subs, datos, ref);
    const a = valorIndicador(ind, sumarMeses(periodo, -1), subs, datos, ref);
    return { ind, v, est: semaforo(v, ind), varr: variacion(v, a, ind.sentido) };
  });
  const rojos = filas.filter((f) => f.est === "rojo");
  const F = fechaCorte(periodo, ref);
  const escaladas = incidencias.filter((i) => subs.includes(i.subdominio_id) && !!i.escalada_at && i.escalada_at.slice(0, 10) <= F && (!i.fecha_cierre || i.fecha_cierre > F));
  const pendientes = escaladas.filter((i) => !i.fecha_decision || i.fecha_decision > F);
  const vencidasGO3 = new Set(escaladasSinDecision(escaladas, F).map((i) => i.id));
  const alcance = sub === "todos" ? "Todos los subdominios" : sub === "mis" ? "Mis subdominios" : nombreSub(sub);

  return (
    <div className="mx-auto max-w-5xl">
      <div className="no-print">
        <PageHeader title="Informe mensual" subtitle="Usa «Imprimir» y elige «Guardar como PDF».">
          <FiltroSub value={sub} onChange={(v) => navigate({ search: (p) => ({ ...p, sub: v }) })} dominios={dominios} />
          <FiltroMes value={periodo} onChange={(v) => navigate({ search: (p) => ({ ...p, per: v }) })} />
          <Button onClick={() => window.print()}><Printer className="h-4 w-4" />Imprimir</Button>
        </PageHeader>
      </div>
      <article className="space-y-8 rounded-lg border bg-card p-8 print:border-0 print:p-0">
        <header className="border-b pb-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Hogar de Cristo · Gobierno de Datos</p>
          <h1 className="text-2xl font-bold text-foreground">Informe de Calidad de Datos — {fmtPeriodo(periodo, true)}</h1>
          <p className="text-sm text-muted-foreground">{alcance} · {filas.filter((f) => f.est === "verde").length} de {filas.length} indicadores en meta · Fecha de referencia {fmtFecha(ref)}</p>
        </header>

        {PERSPECTIVAS.map((p) => (
          <section key={p.id} className="break-inside-avoid">
            <h2 className="text-lg font-semibold text-foreground">{p.titulo}</h2>
            <p className="mb-2 text-sm text-muted-foreground">{p.objetivo}</p>
            <Table>
              <TableHeader><TableRow><TableHead>Indicador</TableHead><TableHead>Valor</TableHead><TableHead>Meta</TableHead><TableHead>Estado</TableHead><TableHead>Variación</TableHead></TableRow></TableHeader>
              <TableBody>
                {filas.filter((f) => f.ind.perspectiva === p.id).map((f) => (
                  <TableRow key={f.ind.codigo}>
                    <TableCell><b className="text-xs text-muted-foreground">{f.ind.codigo}</b> {f.ind.nombre}</TableCell>
                    <TableCell className="tabular-nums font-semibold">{fmtNum(f.v, f.ind.unidad)}</TableCell>
                    <TableCell className="whitespace-nowrap">{fmtMeta(f.ind)}</TableCell>
                    <TableCell><EstadoPill estado={f.est} /></TableCell>
                    <TableCell><Variacion delta={f.varr.delta} mejora={f.varr.mejora} unidad={f.ind.unidad} /></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </section>
        ))}

        <section className="break-inside-avoid">
          <h2 className="text-lg font-semibold text-foreground">Indicadores fuera de meta</h2>
          {rojos.length === 0 ? <p className="text-sm text-muted-foreground">Ningún indicador fuera de meta este mes.</p> : (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {rojos.map((f) => <li key={f.ind.codigo}><b>{f.ind.codigo}</b> {f.ind.nombre}: {fmtNum(f.v, f.ind.unidad)} (meta {fmtMeta(f.ind)})</li>)}
            </ul>
          )}
        </section>

        <section className="break-inside-avoid">
          <h2 className="text-lg font-semibold text-foreground">Incidencias escaladas</h2>
          {escaladas.length === 0 ? <p className="text-sm text-muted-foreground">No hay incidencias escaladas.</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>ID</TableHead><TableHead>Subdominio</TableHead><TableHead>Descripción</TableHead><TableHead>Severidad</TableHead><TableHead>Escalada</TableHead><TableHead>Decisión</TableHead></TableRow></TableHeader>
              <TableBody>
                {escaladas.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="font-semibold">{i.id}</TableCell><TableCell>{nombreSub(i.subdominio_id)}</TableCell>
                    <TableCell>{i.descripcion}</TableCell><TableCell>{i.severidad}</TableCell>
                    <TableCell>{fmtFecha(i.escalada_at)}</TableCell><TableCell>{i.fecha_decision ? `${fmtFecha(i.fecha_decision)}: ${i.decision_comite ?? ""}` : vencidasGO3.has(i.id) ? "Pendiente, más de 15 días" : "Pendiente"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </section>

        <section className="break-inside-avoid rounded-lg border-2 border-primary p-4">
          <h2 className="text-lg font-semibold text-foreground">Decisiones solicitadas al Comité</h2>
          {pendientes.length === 0 ? <p className="text-sm text-muted-foreground">No hay decisiones pendientes.</p> : (
            <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm">
              {pendientes.map((i) => (
                <li key={i.id}><b>{i.id}</b> ({nombreSub(i.subdominio_id)}, {i.severidad}): {i.descripcion} {i.accion_correctiva && <>Propuesta: {i.accion_correctiva}.</>}</li>
              ))}
            </ol>
          )}
        </section>
      </article>
    </div>
  );
}
