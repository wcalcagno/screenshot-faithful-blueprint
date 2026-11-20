import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/app/AppShell";
import { PERSPECTIVAS, type IndicadorDef } from "@/lib/calidad";
import { useIndicadores, useMe, useRefrescar } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/indicadores")({
  head: () => ({ meta: [{ title: "Indicadores — Tablero de Calidad de Datos" }, { name: "description", content: "Catálogo de indicadores, metas y umbrales." }] }),
  component: Indicadores,
});

const ORIGEN: Record<string, string> = { calculado: "Calculado desde incidencias", medicion: "Medición mensual", ciclo: "Ciclo mensual" };

function Indicadores() {
  const { data: lista = [], isLoading } = useIndicadores();
  const { data: me } = useMe();
  const puede = !!me && (me.isAdmin || me.roles.includes("owner"));
  if (isLoading) return <p className="text-muted-foreground">Cargando…</p>;
  return (
    <div>
      <PageHeader title="Catálogo de indicadores" subtitle={puede ? "Edita metas y umbrales ámbar. * = meta sugerida." : "Solo administradores y Data Owners pueden editar metas."} />
      {PERSPECTIVAS.map((p) => (
        <section key={p.id} className="mb-6">
          <h2 className="mb-2 font-semibold text-foreground">{p.titulo}</h2>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Código</TableHead><TableHead>Indicador</TableHead><TableHead>Sentido</TableHead><TableHead>Origen</TableHead><TableHead>Meta</TableHead><TableHead>Ámbar hasta</TableHead><TableHead /></TableRow></TableHeader>
              <TableBody>{lista.filter((i) => i.perspectiva === p.id).map((i) => <Fila key={i.codigo} ind={i} puede={puede} />)}</TableBody>
            </Table>
          </div>
        </section>
      ))}
    </div>
  );
}

function Fila({ ind, puede }: { ind: IndicadorDef; puede: boolean }) {
  const refrescar = useRefrescar();
  const [meta, setMeta] = useState(String(ind.meta).replace(".", ","));
  const [umb, setUmb] = useState(String(ind.umbral_amarillo).replace(".", ","));
  async function guardar() {
    const m = Number(meta.replace(",", ".")), u = Number(umb.replace(",", "."));
    if (Number.isNaN(m) || Number.isNaN(u)) { toast.error("Ingresa números válidos."); return; }
    if (ind.sentido === "mayor_mejor" ? u > m : u < m) { toast.error("El umbral ámbar debe ser menos exigente que la meta."); return; }
    const { error } = await supabase.from("indicadores").update({ meta: m, umbral_amarillo: u, sugerido: false }).eq("codigo", ind.codigo);
    if (error) { toast.error(error.message); return; }
    toast.success(`${ind.codigo} actualizado`);
    refrescar();
  }
  return (
    <TableRow>
      <TableCell className="font-semibold">{ind.codigo}</TableCell>
      <TableCell className="max-w-md">{ind.nombre}<p className="text-xs text-muted-foreground">{ind.formula_texto}</p></TableCell>
      <TableCell>{ind.sentido === "mayor_mejor" ? "Mayor es mejor" : "Menor es mejor"}</TableCell>
      <TableCell className="text-sm">{ORIGEN[ind.origen]}</TableCell>
      <TableCell><Input className="w-20" value={meta} onChange={(e) => setMeta(e.target.value)} disabled={!puede} />{ind.sugerido && "*"}</TableCell>
      <TableCell><Input className="w-20" value={umb} onChange={(e) => setUmb(e.target.value)} disabled={!puede} /></TableCell>
      <TableCell>{puede && <Button size="sm" onClick={guardar}>Guardar</Button>}</TableCell>
    </TableRow>
  );
}
