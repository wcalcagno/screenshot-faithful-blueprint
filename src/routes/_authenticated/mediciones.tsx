import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/app/AppShell";
import { FiltroMes } from "@/components/app/Filtros";
import { EstadoPill } from "@/components/app/Estado";
import { contieneRut, fmtMeta, fmtNum, periodoDe, RUT_MENSAJE, semaforo, type IndicadorDef } from "@/lib/calidad";
import { useRefrescar } from "@/lib/data";
import { useTablero } from "@/lib/useTablero";

interface Busqueda { per?: string }
export const Route = createFileRoute("/_authenticated/mediciones")({
  validateSearch: (s: Record<string, unknown>): Busqueda => (typeof s["per"] === "string" ? { per: s["per"] } : {}),
  head: () => ({ meta: [{ title: "Mediciones — Tablero de Calidad de Datos" }, { name: "description", content: "Ingreso mensual de mediciones por subdominio." }] }),
  component: Mediciones,
});

function Mediciones() {
  const { per } = Route.useSearch();
  const navigate = useNavigate({ from: "/mediciones" });
  const periodo = per ?? periodoDe(new Date());
  const { cargando, dominios, indicadores, datos, me } = useTablero();
  const [sub, setSub] = useState<string>("");
  useEffect(() => {
    if (!sub && dominios.length) setSub(me?.subdominios[0] ?? dominios[0]!.id);
  }, [dominios, me, sub]);
  const lista = indicadores.filter((i) => i.origen === "medicion");
  const puedeEditar = !!me && me.canEditSub(sub);

  if (cargando) return <p className="text-muted-foreground">Cargando…</p>;
  return (
    <div>
      <PageHeader title="Mediciones mensuales" subtitle="Ingresa numerador y denominador; el porcentaje se calcula automáticamente.">
        <div className="space-y-1">
          <Label className="text-xs">Subdominio</Label>
          <Select value={sub} onValueChange={setSub}>
            <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>{dominios.map((d) => <SelectItem key={d.id} value={d.id}>{d.subdominio}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <FiltroMes value={periodo} onChange={(v) => navigate({ search: { per: v } })} />
      </PageHeader>
      {!puedeEditar && <p className="mb-3 rounded-md bg-secondary px-3 py-2 text-sm text-secondary-foreground">Solo lectura: no eres Steward asignado a este subdominio.</p>}
      <div className="overflow-x-auto rounded-lg border bg-card">
        <Table>
          <TableHeader><TableRow>
            <TableHead>Indicador</TableHead><TableHead>Meta</TableHead><TableHead>Numerador</TableHead><TableHead>Denominador</TableHead>
            <TableHead>Valor</TableHead><TableHead>Estado</TableHead><TableHead>Comentario</TableHead><TableHead />
          </TableRow></TableHeader>
          <TableBody>
            {lista.map((ind) => {
              const m = datos.mediciones.find((x) => x.periodo === periodo && x.subdominio_id === sub && x.indicador_codigo === ind.codigo);
              return <Fila key={`${ind.codigo}-${sub}-${periodo}`} ind={ind} periodo={periodo} sub={sub} inicial={m} editable={puedeEditar} usuario={me?.id} />;
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function Fila({ ind, periodo, sub, inicial, editable, usuario }: {
  ind: IndicadorDef; periodo: string; sub: string; editable: boolean; usuario: string | undefined;
  inicial: { numerador: number | null; denominador: number | null; valor: number | null; comentario?: string | null } | undefined;
}) {
  const refrescar = useRefrescar();
  const conteo = ind.unidad === "n";
  const [num, setNum] = useState(inicial?.numerador?.toString() ?? "");
  const [den, setDen] = useState(inicial?.denominador?.toString() ?? "");
  const [val, setVal] = useState(inicial?.valor?.toString() ?? "");
  const [com, setCom] = useState(inicial?.comentario ?? "");
  const parse = (s: string) => (s.trim() === "" ? null : Number(s.replace(",", ".")));
  const valor = conteo ? parse(val) : parse(num) !== null && parse(den) ? (parse(num)! / parse(den)!) * 100 : null;

  async function guardar() {
    if (contieneRut(com)) { toast.error(RUT_MENSAJE); return; }
    if (!conteo && parse(num) !== null && parse(den) && parse(num)! > parse(den)!) { toast.error("El numerador no puede ser mayor que el denominador."); return; }
    const { error } = await supabase.from("mediciones").upsert(
      { periodo, subdominio_id: sub, indicador_codigo: ind.codigo, numerador: conteo ? null : parse(num), denominador: conteo ? null : parse(den),
        valor, comentario: com || null, registrado_por: usuario ?? null, fecha: new Date().toISOString() },
      { onConflict: "periodo,subdominio_id,indicador_codigo" },
    );
    if (error) { toast.error(error.message); return; }
    toast.success(`${ind.codigo} guardado`);
    refrescar();
  }

  return (
    <TableRow>
      <TableCell className="max-w-xs"><b className="text-xs text-muted-foreground">{ind.codigo}</b> {ind.nombre}</TableCell>
      <TableCell className="whitespace-nowrap">{fmtMeta(ind)}</TableCell>
      <TableCell>{conteo ? <span className="text-xs text-muted-foreground">—</span> : <Input className="w-24" inputMode="decimal" value={num} onChange={(e) => setNum(e.target.value)} disabled={!editable} />}</TableCell>
      <TableCell>{conteo ? <Input className="w-24" inputMode="numeric" placeholder="Conteo" value={val} onChange={(e) => setVal(e.target.value)} disabled={!editable} /> : <Input className="w-24" inputMode="decimal" value={den} onChange={(e) => setDen(e.target.value)} disabled={!editable} />}</TableCell>
      <TableCell className="font-semibold tabular-nums">{fmtNum(valor, ind.unidad)}</TableCell>
      <TableCell><EstadoPill estado={semaforo(valor, ind)} /></TableCell>
      <TableCell><Input className="w-56" value={com} onChange={(e) => setCom(e.target.value)} disabled={!editable} placeholder="Opcional" /></TableCell>
      <TableCell><Button size="sm" onClick={guardar} disabled={!editable}>Guardar</Button></TableCell>
    </TableRow>
  );
}
