import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/app/AppShell";
import { fmtFecha } from "@/lib/calidad";
import { hoyISO, useConfig, useHayEjemplo, useMe, useRefrescar } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/administracion")({
  head: () => ({ meta: [{ title: "Administración — Tablero de Calidad de Datos" }, { name: "description", content: "Datos de ejemplo y fecha de referencia del tablero." }] }),
  component: Administracion,
});

function Confirmar({ titulo, texto, accion, onOk, variante = "default" }: { titulo: string; texto: string; accion: string; onOk: () => void; variante?: "default" | "destructive" }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant={variante}>{accion}</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>{titulo}</AlertDialogTitle><AlertDialogDescription>{texto}</AlertDialogDescription></AlertDialogHeader>
        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={onOk}>{accion}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Administracion() {
  const { data: me } = useMe();
  const { data: config } = useConfig();
  const { data: hayEjemplo } = useHayEjemplo();
  const refrescar = useRefrescar();
  const [fecha, setFecha] = useState("");
  useEffect(() => setFecha(config?.fecha_referencia ?? ""), [config]);

  if (!me?.isAdmin) return <p className="text-muted-foreground">Esta sección es solo para el rol administrador.</p>;

  async function rpc(nombre: "cargar_datos_ejemplo" | "quitar_datos_ejemplo", ok: string) {
    const { error } = await supabase.rpc(nombre);
    if (error) { toast.error(error.message); return; }
    toast.success(ok);
    refrescar();
  }
  async function guardarFecha(valor: string | null) {
    const { error } = await supabase.from("configuracion").update({ fecha_referencia: valor }).eq("id", 1);
    if (error) { toast.error(error.message); return; }
    toast.success("Fecha de referencia actualizada");
    refrescar();
  }

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader title="Administración" />
      <section className="rounded-lg border bg-card p-5">
        <h2 className="font-semibold text-foreground">Datos de ejemplo</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {hayEjemplo ? "Hay datos de ejemplo cargados." : "No hay datos de ejemplo cargados."} Estas acciones solo afectan los registros marcados como ejemplo; los datos reales quedan intactos.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Confirmar titulo="¿Cargar datos de ejemplo?" accion="Cargar datos de ejemplo"
            texto="Se borrarán los datos de ejemplo actuales y se cargarán de nuevo: 35 incidencias, 12 meses de mediciones y ciclo mensual para Participantes, Donantes y Recaudación. La fecha de referencia quedará en 20-11-2026."
            onOk={() => rpc("cargar_datos_ejemplo", "Datos de ejemplo cargados")} />
          <Confirmar titulo="¿Borrar datos de ejemplo?" accion="Borrar datos de ejemplo" variante="destructive"
            texto="Se eliminarán solo los registros de ejemplo. Los datos reales no se modifican."
            onOk={() => rpc("quitar_datos_ejemplo", "Datos de ejemplo borrados")} />
        </div>
      </section>
      <section className="rounded-lg border bg-card p-5">
        <h2 className="font-semibold text-foreground">Fecha de referencia</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Es el "hoy" del tablero: define el mes en curso, los vencimientos y la bandeja. Actual: {fmtFecha(config?.fecha_referencia ?? hoyISO())}
          {config?.fecha_referencia ? "" : " (fecha del sistema)"}.
        </p>
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="space-y-1"><Label htmlFor="fr">Fecha</Label><Input id="fr" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="w-48" /></div>
          <Button onClick={() => guardarFecha(fecha || null)}>Guardar</Button>
          <Button variant="outline" onClick={() => guardarFecha(null)}>Usar fecha del sistema</Button>
        </div>
      </section>
    </div>
  );
}
