import { CheckCircle2, AlertTriangle, XCircle, MinusCircle, ArrowUp, ArrowDown, ArrowRight } from "lucide-react";
import type { EstadoSemaforo } from "@/lib/calidad";
import { cn } from "@/lib/utils";

export const ESTADO_INFO: Record<EstadoSemaforo, { texto: string; Icon: typeof CheckCircle2; text: string; bg: string; border: string; color: string }> = {
  verde: { texto: "En meta", Icon: CheckCircle2, text: "text-ok", bg: "bg-ok-soft", border: "border-l-ok", color: "var(--ok)" },
  ambar: { texto: "Atención", Icon: AlertTriangle, text: "text-warn", bg: "bg-warn-soft", border: "border-l-warn", color: "var(--warn)" },
  rojo: { texto: "Fuera de meta", Icon: XCircle, text: "text-bad", bg: "bg-bad-soft", border: "border-l-bad", color: "var(--bad)" },
  gris: { texto: "Sin datos", Icon: MinusCircle, text: "text-muted-foreground", bg: "bg-nodata-soft", border: "border-l-nodata", color: "var(--nodata)" },
};

export function EstadoPill({ estado, className }: { estado: EstadoSemaforo; className?: string }) {
  const e = ESTADO_INFO[estado];
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", e.bg, e.text, className)}>
      <e.Icon className="h-3.5 w-3.5" aria-hidden />
      {e.texto}
    </span>
  );
}

export function Variacion({ delta, mejora, unidad }: { delta: number | null; mejora: boolean | null; unidad: string }) {
  if (delta === null) return <span className="text-xs text-muted-foreground">Sin comparación</span>;
  const Icon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : ArrowRight;
  const color = mejora === null ? "text-muted-foreground" : mejora ? "text-ok" : "text-bad";
  const n = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 1 }).format(Math.abs(delta));
  return (
    <span className={cn("inline-flex items-center gap-0.5 text-xs font-medium", color)}>
      <Icon className="h-3.5 w-3.5" aria-hidden />
      {n}
      {unidad === "%" ? " pp" : ""} vs mes anterior
      <span className="sr-only">{mejora === null ? "sin cambio" : mejora ? "mejora" : "empeora"}</span>
    </span>
  );
}
