import { createFileRoute, Link } from "@tanstack/react-router";
import { BarChart3, ShieldCheck, ClipboardCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tablero de Calidad de Datos — Hogar de Cristo" },
      { name: "description", content: "Balanced Scorecard de calidad de datos para el Data Steward, los Data Owners y el Comité de Gobierno de Datos." },
      { property: "og:title", content: "Tablero de Calidad de Datos — Hogar de Cristo" },
      { property: "og:description", content: "Mide y gestiona la calidad de datos con indicadores, semáforos e incidencias." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto flex max-w-4xl flex-col items-start gap-6 px-6 py-24">
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-secondary-foreground">Hogar de Cristo · Gobierno de Datos</span>
        <h1 className="text-4xl font-bold tracking-tight text-foreground md:text-5xl">Tablero de Calidad de Datos</h1>
        <p className="max-w-2xl text-lg text-muted-foreground">
          Balanced Scorecard para medir y gestionar la calidad de los datos institucionales. No reemplaza los sistemas fuente ni almacena datos personales.
        </p>
        <Button asChild size="lg"><Link to="/scorecard">Ingresar al tablero</Link></Button>
        <div className="mt-8 grid w-full gap-4 sm:grid-cols-3">
          {[
            { I: BarChart3, t: "19 indicadores", d: "En cuatro perspectivas, con tendencia y semáforo." },
            { I: ClipboardCheck, t: "Incidencias", d: "Registro, seguimiento y escalamiento al Comité." },
            { I: ShieldCheck, t: "Sin datos personales", d: "Bloqueo automático de RUT en textos libres." },
          ].map(({ I, t, d }) => (
            <div key={t} className="rounded-lg border bg-card p-4">
              <I className="h-5 w-5 text-primary" aria-hidden />
              <p className="mt-2 font-semibold text-foreground">{t}</p>
              <p className="text-sm text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
