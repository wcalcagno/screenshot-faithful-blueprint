import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import * as XLSX from "xlsx";
import { Download, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/app/AppShell";
import { FiltroSub } from "@/components/app/Filtros";
import { IncidenciaForm } from "@/components/app/IncidenciaForm";
import { DIMENSIONES, enBandeja, ESTADOS_INC, fmtFecha, SEVERIDADES, type FiltroBandeja } from "@/lib/calidad";
import { hoyISO, type Incidencia } from "@/lib/data";
import { resolverSubs, useTablero } from "@/lib/useTablero";
import { cn } from "@/lib/utils";

const BANDEJAS: Record<FiltroBandeja, string> = {
  vencidas: "Vencidas", criticas: "Críticas abiertas", validacion: "En validación", escaladas: "Escaladas sin decisión", vencen7: "Vencen en 7 días",
};
interface Busqueda { bandeja?: FiltroBandeja }

export const Route = createFileRoute("/_authenticated/incidencias")({
  validateSearch: (s: Record<string, unknown>): Busqueda =>
    typeof s["bandeja"] === "string" && s["bandeja"] in BANDEJAS ? { bandeja: s["bandeja"] as FiltroBandeja } : {},
  head: () => ({ meta: [{ title: "Incidencias — Tablero de Calidad de Datos" }, { name: "description", content: "Registro y seguimiento de incidencias de calidad de datos." }] }),
  component: Incidencias,
});

const SEV_CLASE: Record<string, string> = { Baja: "bg-muted text-muted-foreground", Media: "bg-secondary text-secondary-foreground", Alta: "bg-warn-soft text-foreground", Crítica: "bg-bad-soft text-bad" };

export const COLUMNAS_PLANTILLA: [keyof Incidencia | "subdominio", string][] = [
  ["id", "ID"], ["fecha_deteccion", "Fecha detección"], ["subdominio", "Subdominio"], ["dato_elemento", "Dato / elemento"],
  ["descripcion", "Descripción"], ["dimension", "Dimensión"], ["fuente_sistema", "Fuente / sistema"], ["evidencia", "Evidencia"],
  ["severidad", "Severidad"], ["impacto", "Impacto"], ["data_owner", "Data Owner"], ["data_steward", "Data Steward"], ["estado", "Estado"],
  ["accion_correctiva", "Acción correctiva"], ["responsable_accion", "Responsable acción"], ["fecha_compromiso", "Fecha compromiso"],
  ["fecha_cierre", "Fecha cierre"], ["causa_raiz", "Causa raíz"], ["reincidente", "Reincidente"], ["observaciones", "Observaciones"],
];

function Incidencias() {
  const { bandeja } = Route.useSearch();
  const navigate = useNavigate({ from: "/incidencias" });
  const { cargando, dominios, incidencias, me } = useTablero();
  const [sub, setSub] = useState("todos");
  const [estado, setEstado] = useState("todos");
  const [sev, setSev] = useState("todos");
  const [dim, setDim] = useState("todos");
  const [soloVencidas, setSoloVencidas] = useState(false);
  const [editando, setEditando] = useState<Incidencia | null>(null);
  const [nueva, setNueva] = useState(false);
  const hoy = hoyISO();
  const subs = resolverSubs(sub, dominios, me?.subdominios ?? []);
  const nombreSub = (id: string) => dominios.find((d) => d.id === id)?.subdominio ?? "";

  const filtradas = incidencias.filter((i) =>
    subs.includes(i.subdominio_id) && (estado === "todos" || i.estado === estado) && (sev === "todos" || i.severidad === sev) &&
    (dim === "todos" || i.dimension === dim) && (!soloVencidas || enBandeja(i, "vencidas", hoy)) && (!bandeja || enBandeja(i, bandeja, hoy)),
  );

  function exportar() {
    const filas = filtradas.map((i) =>
      Object.fromEntries(COLUMNAS_PLANTILLA.map(([k, h]) => {
        const v = k === "subdominio" ? nombreSub(i.subdominio_id) : (i[k] as string | null);
        return [h, k.startsWith("fecha_") && v ? fmtFecha(v) : (v ?? "")];
      })),
    );
    const ws = XLSX.utils.json_to_sheet(filas, { header: COLUMNAS_PLANTILLA.map(([, h]) => h) });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Incidencias");
    XLSX.writeFile(wb, `incidencias_${hoy}.xlsx`);
  }

  const selFiltro = (label: string, v: string, on: (v: string) => void, opts: readonly string[]) => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Select value={v} onValueChange={on}>
        <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="todos">Todos</SelectItem>{opts.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );

  if (cargando) return <p className="text-muted-foreground">Cargando…</p>;

  return (
    <div>
      <PageHeader title="Incidencias" subtitle={`${filtradas.length} de ${incidencias.length} incidencias`}>
        <Button variant="outline" onClick={exportar}><Download className="h-4 w-4" />Exportar a Excel</Button>
        <Button onClick={() => setNueva(true)}><Plus className="h-4 w-4" />Registrar incidencia</Button>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border bg-card p-3">
        <FiltroSub value={sub} onChange={setSub} dominios={dominios} />
        {selFiltro("Estado", estado, setEstado, ESTADOS_INC)}
        {selFiltro("Severidad", sev, setSev, SEVERIDADES)}
        {selFiltro("Dimensión", dim, setDim, DIMENSIONES)}
        <label className="flex items-center gap-2 pb-2 text-sm"><Switch checked={soloVencidas} onCheckedChange={setSoloVencidas} />Solo vencidas</label>
        {bandeja && (
          <Button variant="secondary" size="sm" className="mb-1" onClick={() => navigate({ search: {} })}>
            Bandeja: {BANDEJAS[bandeja]} <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
      <Tabs defaultValue="tabla">
        <TabsList><TabsTrigger value="tabla">Tabla</TabsTrigger><TabsTrigger value="tablero">Tablero por estado</TabsTrigger></TabsList>
        <TabsContent value="tabla">
          <div className="overflow-x-auto rounded-lg border bg-card">
            <Table>
              <TableHeader><TableRow>
                <TableHead>ID</TableHead><TableHead>Detección</TableHead><TableHead>Subdominio</TableHead><TableHead>Descripción</TableHead>
                <TableHead>Dimensión</TableHead><TableHead>Severidad</TableHead><TableHead>Estado</TableHead><TableHead>Compromiso</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {filtradas.map((i) => {
                  const vencida = enBandeja(i, "vencidas", hoy);
                  return (
                    <TableRow key={i.id} className="cursor-pointer" onClick={() => setEditando(i)}>
                      <TableCell className="font-semibold">{i.id}{i.es_ejemplo && <span className="ml-1 text-xs font-normal text-muted-foreground">(ej.)</span>}</TableCell>
                      <TableCell>{fmtFecha(i.fecha_deteccion)}</TableCell>
                      <TableCell>{nombreSub(i.subdominio_id)}</TableCell>
                      <TableCell className="max-w-sm truncate">{i.descripcion}</TableCell>
                      <TableCell>{i.dimension}</TableCell>
                      <TableCell><span className={cn("rounded px-2 py-0.5 text-xs font-semibold", SEV_CLASE[i.severidad])}>{i.severidad}</span></TableCell>
                      <TableCell>{i.estado}</TableCell>
                      <TableCell className={vencida ? "font-semibold text-bad" : ""}>{fmtFecha(i.fecha_compromiso)}{vencida && " · vencida"}</TableCell>
                    </TableRow>
                  );
                })}
                {filtradas.length === 0 && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">Sin incidencias para estos filtros.</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="tablero">
          <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
            {ESTADOS_INC.map((e) => {
              const col = filtradas.filter((i) => i.estado === e);
              return (
                <div key={e} className="rounded-lg border bg-muted p-2">
                  <h3 className="mb-2 flex justify-between px-1 text-sm font-semibold">{e}<span className="text-muted-foreground">{col.length}</span></h3>
                  <div className="space-y-2">
                    {col.map((i) => (
                      <button key={i.id} onClick={() => setEditando(i)} className="w-full rounded-md border bg-card p-2 text-left text-xs shadow-sm hover:border-primary">
                        <div className="flex justify-between"><b>{i.id}</b><span className={cn("rounded px-1.5", SEV_CLASE[i.severidad])}>{i.severidad}</span></div>
                        <p className="mt-1 line-clamp-2 text-foreground">{i.descripcion}</p>
                        <p className="mt-1 text-muted-foreground">{nombreSub(i.subdominio_id)} · {i.dimension}</p>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
      <IncidenciaForm open={nueva || !!editando} onOpenChange={(o) => { if (!o) { setNueva(false); setEditando(null); } }} incidencia={editando} />
    </div>
  );
}
