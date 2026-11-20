import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from "recharts";
import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  abiertaAl, fechaCorte, fmtFecha, fmtMeta, fmtNum, fmtPeriodo, semaforo, serieIndicador, ultimosPeriodos, valorIndicador,
  type DatosCalculo, type IndicadorDef,
} from "@/lib/calidad";
import type { Dominio, Incidencia } from "@/lib/data";
import { ESTADO_INFO, EstadoPill } from "./Estado";

const IMP: Record<string, string> = { IM1: "Personas atendidas", IM2: "Donantes y recaudación", IM3: "Reportes y decisiones" };

export function relacionadas(ind: IndicadorDef, incs: Incidencia[], subs: string[], per: string, ref?: string): Incidencia[] {
  const fin = fechaCorte(per, ref);
  return incs.filter((i) => {
    if (!subs.includes(i.subdominio_id)) return false;
    if (IMP[ind.codigo]) return i.impacto === IMP[ind.codigo] && abiertaAl(i, fin);
    if (ind.dimension && ind.dimension !== "Otro") return i.dimension === ind.dimension;
    if (ind.codigo === "PR2") return i.severidad === "Crítica" && abiertaAl(i, fin);
    if (ind.codigo === "PR4") return abiertaAl(i, fin) && !!i.fecha_compromiso && i.fecha_compromiso < fin;
    if (ind.codigo === "GO3") return !!i.escalada_at && i.escalada_at.slice(0, 10) <= fin;
    if (ind.codigo === "PR5") return i.reincidente === "Sí";
    return abiertaAl(i, fin);
  });
}

export function IndicadorPanel({
  ind, onClose, periodo, subs, dominios, datos, incidencias, onRegistrarIncidencia, fechaRef,
}: {
  fechaRef?: string;
  ind: IndicadorDef | null; onClose: () => void; periodo: string; subs: string[]; dominios: Dominio[];
  datos: DatosCalculo; incidencias: Incidencia[]; onRegistrarIncidencia: (subId: string | undefined, dim: string) => void;
}) {
  if (!ind) return null;
  const serie = serieIndicador(ind, ultimosPeriodos(periodo, 12), subs, datos, fechaRef).map((p) => ({ ...p, label: fmtPeriodo(p.periodo) }));
  const rel = relacionadas(ind, incidencias, subs, periodo, fechaRef).slice(0, 12);
  const color = ESTADO_INFO[semaforo(serie[serie.length - 1]?.valor ?? null, ind)].color;
  return (
    <Sheet open={!!ind} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{ind.codigo} · {ind.nombre}</SheetTitle>
          <p className="text-sm text-muted-foreground">{ind.definicion} Meta: {fmtMeta(ind)} · Ámbar hasta {fmtNum(ind.umbral_amarillo, ind.unidad)}</p>
        </SheetHeader>
        <div className="mt-4 h-60">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={serie} margin={{ top: 10, right: 16, bottom: 0, left: -10 }}>
              <CartesianGrid stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} />
              <RTooltip formatter={(v: number) => fmtNum(v, ind.unidad)} />
              <ReferenceLine y={ind.meta} stroke="var(--foreground)" strokeDasharray="4 4" label={{ value: "Meta", fontSize: 11, position: "insideTopRight" }} />
              <Line type="monotone" dataKey="valor" stroke={color} strokeWidth={2.5} connectNulls dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <h3 className="mt-6 text-sm font-semibold">Por subdominio · {fmtPeriodo(periodo, true)}</h3>
        <Table>
          <TableHeader><TableRow><TableHead>Subdominio</TableHead><TableHead>Valor</TableHead><TableHead>Estado</TableHead></TableRow></TableHeader>
          <TableBody>
            {dominios.filter((d) => subs.includes(d.id)).map((d) => {
              const v = valorIndicador(ind, periodo, [d.id], datos, fechaRef);
              return (
                <TableRow key={d.id}>
                  <TableCell>{d.subdominio}</TableCell>
                  <TableCell className="tabular-nums">{fmtNum(v, ind.unidad)}</TableCell>
                  <TableCell><EstadoPill estado={semaforo(v, ind)} /></TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <h3 className="mt-6 text-sm font-semibold">Incidencias relacionadas</h3>
        {rel.length === 0 ? <p className="text-sm text-muted-foreground">No hay incidencias relacionadas.</p> : (
          <ul className="mt-2 divide-y rounded-md border text-sm">
            {rel.map((i) => (
              <li key={i.id} className="flex items-center justify-between gap-2 px-3 py-2">
                <span><b>{i.id}</b> · {i.descripcion.slice(0, 70)}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{i.estado} · {fmtFecha(i.fecha_deteccion)}{ind.codigo === "GO3" && (i.fecha_decision ? ` · Decisión ${fmtFecha(i.fecha_decision)}` : " · Sin decisión")}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-6 flex flex-wrap gap-2">
          <Button onClick={() => onRegistrarIncidencia(subs.length === 1 ? subs[0] : undefined, ind.dimension ?? "Otro")}>Registrar incidencia</Button>
          {ind.origen === "medicion" && (
            <Button variant="outline" asChild><Link to="/mediciones" search={{ per: periodo }}>Registrar medición</Link></Button>
          )}
          {ind.origen === "ciclo" && (
            <Button variant="outline" asChild><Link to="/ciclo" search={{ per: periodo }}>Abrir ciclo mensual</Link></Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
