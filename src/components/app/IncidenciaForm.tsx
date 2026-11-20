import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DIMENSIONES, ESTADOS_INC, IMPACTOS, SEVERIDADES, validarIncidencia } from "@/lib/calidad";
import { hoyISO, useDominios, useMe, useRefrescar, type Incidencia } from "@/lib/data";

type Campos = Record<string, string>;
const CAMPOS_TEXTO = [
  "fecha_deteccion", "subdominio_id", "dato_elemento", "descripcion", "dimension", "fuente_sistema", "evidencia", "severidad",
  "impacto", "data_owner", "data_steward", "estado", "accion_correctiva", "responsable_accion", "fecha_compromiso",
  "fecha_cierre", "causa_raiz", "reincidente", "observaciones", "decision_comite", "fecha_decision",
] as const;

export interface PrecargaIncidencia { subdominio_id?: string; dimension?: string }

export function IncidenciaForm({
  open, onOpenChange, incidencia, precarga,
}: { open: boolean; onOpenChange: (o: boolean) => void; incidencia?: Incidencia | null; precarga?: PrecargaIncidencia }) {
  const { data: dominios = [] } = useDominios();
  const { data: me } = useMe();
  const refrescar = useRefrescar();
  const [f, setF] = useState<Campos>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!open) return;
    const base: Campos = {};
    for (const k of CAMPOS_TEXTO) base[k] = incidencia ? String((incidencia as Record<string, unknown>)[k] ?? "") : "";
    if (!incidencia) {
      base["fecha_deteccion"] = hoyISO();
      base["estado"] = "Nueva";
      base["severidad"] = "Media";
      base["reincidente"] = "No";
      base["dimension"] = precarga?.dimension && precarga.dimension !== "Otro" ? precarga.dimension : "Completitud";
      base["subdominio_id"] = precarga?.subdominio_id ?? me?.subdominios[0] ?? dominios[0]?.id ?? "";
    }
    setF(base);
  }, [open, incidencia, precarga, me, dominios]);

  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const editable = !!me && (me.canEditSub(f["subdominio_id"] ?? "") || me.isOwnerOf(f["subdominio_id"] ?? "") || me.roles.includes("comite"));

  async function guardar() {
    const err = validarIncidencia(f);
    if (err) { toast.error(err); return; }
    if (!f["descripcion"]?.trim()) { toast.error("La descripción es obligatoria."); return; }
    const payload: Record<string, string | null> = {};
    for (const k of CAMPOS_TEXTO) payload[k] = f[k]?.trim() ? f[k]!.trim() : null;
    payload["reincidente"] = f["reincidente"] || "No";
    setGuardando(true);
    const q = incidencia
      ? supabase.from("incidencias").update(payload as never).eq("id", incidencia.id)
      : supabase.from("incidencias").insert({ ...payload, created_by: me?.id } as never);
    const { error } = await q;
    setGuardando(false);
    if (error) { toast.error(error.message); return; }
    toast.success(incidencia ? "Incidencia actualizada" : "Incidencia registrada");
    refrescar();
    onOpenChange(false);
  }

  const sel = (k: string, label: string, opts: readonly { v: string; l: string }[] | readonly string[]) => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Select value={f[k] ?? ""} onValueChange={set(k)}>
        <SelectTrigger><SelectValue placeholder="Seleccionar" /></SelectTrigger>
        <SelectContent>
          {opts.map((o) => {
            const v = typeof o === "string" ? o : o.v;
            const l = typeof o === "string" ? o : o.l;
            return <SelectItem key={v} value={v}>{l}</SelectItem>;
          })}
        </SelectContent>
      </Select>
    </div>
  );
  const txt = (k: string, label: string, type = "text") => (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input type={type} value={f[k] ?? ""} onChange={(e) => set(k)(e.target.value)} />
    </div>
  );
  const area = (k: string, label: string) => (
    <div className="space-y-1 sm:col-span-2">
      <Label>{label}</Label>
      <Textarea rows={2} value={f[k] ?? ""} onChange={(e) => set(k)(e.target.value)} />
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{incidencia ? `Incidencia ${incidencia.id}` : "Registrar incidencia"}</DialogTitle>
        </DialogHeader>
        <p className="rounded-md bg-secondary px-3 py-2 text-xs text-secondary-foreground">
          No registres RUT, nombres ni datos personales. Usa el identificador del registro en el sistema fuente.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {txt("fecha_deteccion", "Fecha de detección", "date")}
          {sel("subdominio_id", "Subdominio", dominios.map((d) => ({ v: d.id, l: `${d.subdominio} (${d.dominio})` })))}
          {txt("dato_elemento", "Dato / elemento")}
          {sel("dimension", "Dimensión", DIMENSIONES)}
          {area("descripcion", "Descripción *")}
          {txt("fuente_sistema", "Fuente / sistema")}
          {txt("evidencia", "Evidencia")}
          {sel("severidad", "Severidad", SEVERIDADES)}
          {sel("impacto", "Impacto", IMPACTOS)}
          {txt("data_owner", "Data Owner")}
          {txt("data_steward", "Data Steward")}
          {sel("estado", "Estado", ESTADOS_INC)}
          {sel("reincidente", "Reincidente", ["Sí", "No"])}
          {area("accion_correctiva", "Acción correctiva")}
          {txt("responsable_accion", `Responsable de la acción${f["severidad"] === "Alta" || f["severidad"] === "Crítica" ? " *" : ""}`)}
          {txt("fecha_compromiso", `Fecha compromiso${f["severidad"] === "Alta" || f["severidad"] === "Crítica" ? " *" : ""}`, "date")}
          {txt("fecha_cierre", `Fecha de cierre${f["estado"] === "Cerrada" ? " *" : ""}`, "date")}
          {txt("causa_raiz", `Causa raíz${f["estado"] === "Cerrada" ? " *" : ""}`)}
          {area("observaciones", "Observaciones")}
          {(f["estado"] === "Escalada" || f["decision_comite"]) && area("decision_comite", "Decisión del Comité")}
          {(f["estado"] === "Escalada" || f["decision_comite"]) && txt("fecha_decision", "Fecha de decisión", "date")}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={guardar} disabled={guardando || !editable}>
            {editable ? (guardando ? "Guardando…" : "Guardar") : "Sin permiso de edición"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
