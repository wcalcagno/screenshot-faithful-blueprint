import { Line, LineChart, ReferenceLine, ResponsiveContainer, YAxis } from "recharts";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { fmtMeta, fmtNum, semaforo, variacion, type IndicadorDef } from "@/lib/calidad";
import { ESTADO_INFO, EstadoPill, Variacion } from "./Estado";
import { cn } from "@/lib/utils";

export function IndicadorCard({
  ind, serie, onClick, fraccion, nota,
}: { ind: IndicadorDef; serie: { periodo: string; valor: number | null }[]; onClick: () => void; fraccion?: { n: number; N: number } | null; nota?: string }) {
  const conDatos = serie.some((p) => p.valor !== null);
  const actual = serie[serie.length - 1]?.valor ?? null;
  const anterior = serie[serie.length - 2]?.valor ?? null;
  const est = semaforo(actual, ind);
  const info = ESTADO_INFO[est];
  const v = variacion(actual, anterior, ind.sentido);
  const lastIdx = serie.length - 1;
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex flex-col rounded-lg border border-l-4 bg-card p-4 text-left shadow-sm transition hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        info.border,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-1.5">
          <span className="mt-0.5 text-xs font-semibold text-muted-foreground">{ind.codigo}</span>
          <span className="text-sm font-medium leading-snug text-foreground">{ind.nombre}</span>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <span onClick={(e) => e.stopPropagation()} className="text-muted-foreground hover:text-foreground" aria-label="Detalle del indicador">
              <Info className="h-4 w-4" />
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs space-y-1 text-xs">
            <p><b>Definición:</b> {ind.definicion}</p>
            <p><b>Fórmula:</b> {ind.formula_texto}</p>
            <p><b>Frecuencia:</b> {ind.frecuencia}</p>
            <p><b>Responsable:</b> {ind.responsable}</p>
            {ind.sugerido && <p className="italic">Meta sugerida, editable.</p>}
          </TooltipContent>
        </Tooltip>
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div>
          <div className="text-3xl font-bold tabular-nums text-foreground">{fmtNum(actual, ind.unidad)}</div>
          <div className="text-xs text-muted-foreground">Meta: {fmtMeta(ind)}{ind.sugerido ? "*" : ""}</div>
          {fraccion && <div className="text-xs text-muted-foreground">{fmtNum(fraccion.n, "n")} de {fmtNum(fraccion.N, "n")}</div>}
        </div>
        {conDatos && <div className="h-12 w-28">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={serie} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
              <YAxis hide domain={["auto", "auto"]} />
              <ReferenceLine y={ind.meta} stroke="var(--muted-foreground)" strokeDasharray="3 3" />
              <Line
                type="monotone" dataKey="valor" stroke={info.color} strokeWidth={2} isAnimationActive={false} connectNulls
                dot={(p: { cx?: number; cy?: number; index?: number }) =>
                  p.index === lastIdx && p.cx !== undefined && p.cy !== undefined ? (
                    <circle key="last" cx={p.cx} cy={p.cy} r={3.5} fill={info.color} stroke="var(--card)" strokeWidth={1.5} />
                  ) : <g key={p.index} />
                }
              />
            </LineChart>
          </ResponsiveContainer>
        </div>}
      </div>
      {nota && <p className="mt-2 rounded bg-muted px-2 py-1 text-xs text-foreground">{nota}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <EstadoPill estado={est} />
        <Variacion delta={v.delta} mejora={v.mejora} unidad={ind.unidad} />
      </div>
    </button>
  );
}
