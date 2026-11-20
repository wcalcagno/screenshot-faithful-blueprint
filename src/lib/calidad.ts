// Lógica pura de cálculo del tablero (sin dependencias de UI ni base de datos).

export type Sentido = "mayor_mejor" | "menor_mejor";
export type EstadoSemaforo = "verde" | "ambar" | "rojo" | "gris";

export interface IndicadorDef {
  codigo: string;
  nombre: string;
  perspectiva: string;
  dimension: string | null;
  definicion: string | null;
  formula_texto: string | null;
  unidad: string;
  sentido: string;
  meta: number;
  umbral_amarillo: number;
  frecuencia: string;
  responsable: string | null;
  origen: string;
  sugerido: boolean;
  orden: number;
}

export interface IncidenciaLite {
  id: string;
  fecha_deteccion: string;
  fecha_cierre: string | null;
  fecha_compromiso: string | null;
  subdominio_id: string;
  severidad: string;
  impacto: string | null;
  estado: string;
  reincidente: string;
  escalada_at: string | null;
  decision_comite: string | null;
  fecha_decision?: string | null;
  dimension: string;
}

export interface MedicionLite {
  periodo: string;
  subdominio_id: string;
  indicador_codigo: string;
  numerador: number | null;
  denominador: number | null;
  valor: number | null;
}

export interface CicloLite {
  periodo: string;
  subdominio_id: string;
  paso: string;
  completado: boolean;
  fecha?: string | null;
}

export interface DatosCalculo {
  incidencias: IncidenciaLite[];
  mediciones: MedicionLite[];
  ciclo: CicloLite[];
}

export const RUT_MENSAJE =
  "No incluyas RUT, nombres ni datos personales. Usa el identificador del registro en el sistema fuente.";

const RUT_RE = /\b\d{1,2}\.?\d{3}\.?\d{3}\s?-\s?[0-9kK]\b/;
export function contieneRut(texto: string | null | undefined): boolean {
  return !!texto && RUT_RE.test(texto);
}

export function semaforo(
  valor: number | null | undefined,
  ind: { sentido: string; meta: number; umbral_amarillo: number },
): EstadoSemaforo {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return "gris";
  if (ind.sentido === "mayor_mejor") {
    if (valor >= ind.meta) return "verde";
    if (valor >= ind.umbral_amarillo) return "ambar";
    return "rojo";
  }
  if (valor <= ind.meta) return "verde";
  if (valor <= ind.umbral_amarillo) return "ambar";
  return "rojo";
}

/** mejora: true si mejora, false si empeora, null si igual o sin datos. */
export function variacion(actual: number | null, anterior: number | null, sentido: string) {
  if (actual === null || anterior === null) return { delta: null as number | null, mejora: null as boolean | null };
  const delta = actual - anterior;
  if (Math.abs(delta) < 1e-9) return { delta: 0, mejora: null };
  const sube = delta > 0;
  return { delta, mejora: sentido === "mayor_mejor" ? sube : !sube };
}

// ---------- Periodos ----------
export function periodoDe(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
export function finMes(per: string): string {
  const [y, m] = per.split("-").map(Number) as [number, number];
  const last = new Date(y, m, 0).getDate();
  return `${per}-${String(last).padStart(2, "0")}`;
}
export function inicioMes(per: string): string {
  return `${per}-01`;
}
export function sumarMeses(per: string, n: number): string {
  const [y, m] = per.split("-").map(Number) as [number, number];
  return periodoDe(new Date(y, m - 1 + n, 1));
}
export function ultimosPeriodos(per: string, n: number): string[] {
  return Array.from({ length: n }, (_, i) => sumarMeses(per, i - n + 1));
}
function restarDias(fecha: string, dias: number): string {
  const d = new Date(fecha + "T00:00:00");
  d.setDate(d.getDate() - dias);
  return d.toISOString().slice(0, 10);
}
function diasEntre(a: string, b: string): number {
  return Math.round((new Date(b + "T00:00:00").getTime() - new Date(a + "T00:00:00").getTime()) / 86400000);
}

// ---------- Incidencias ----------
export function abiertaAl(i: IncidenciaLite, fecha: string): boolean {
  return i.fecha_deteccion <= fecha && (!i.fecha_cierre || i.fecha_cierre > fecha);
}

const IMPACTO_IM: Record<string, string> = {
  IM1: "Personas atendidas",
  IM2: "Donantes y recaudación",
  IM3: "Reportes y decisiones",
};

/** Fecha de corte F: último día del mes, o la fecha de referencia si cae dentro del mes en curso. */
export function fechaCorte(per: string, ref?: string): string {
  const fin = finMes(per);
  return ref && ref < fin ? ref : fin;
}

export function calcularDesdeIncidencias(codigo: string, incs: IncidenciaLite[], per: string, ref?: string): number | null {
  const fin = fechaCorte(per, ref);
  const ini = inicioMes(per);
  if (fin < ini) return null;
  const detectadas = incs.filter((i) => i.fecha_deteccion <= fin);
  if (detectadas.length === 0) return null;
  const abiertas = detectadas.filter((i) => abiertaAl(i, fin));
  if (IMPACTO_IM[codigo]) return abiertas.filter((i) => i.impacto === IMPACTO_IM[codigo]).length;
  switch (codigo) {
    case "PR1": {
      const cerradas = incs.filter((i) => i.fecha_cierre && i.fecha_cierre >= ini && i.fecha_cierre <= fin).length;
      const abiertasInicio = incs.filter((i) => i.fecha_deteccion < ini && (!i.fecha_cierre || i.fecha_cierre >= ini)).length;
      const nuevas = incs.filter((i) => i.fecha_deteccion >= ini && i.fecha_deteccion <= fin).length;
      const den = abiertasInicio + nuevas;
      return den === 0 ? null : (cerradas / den) * 100;
    }
    case "PR2":
      return abiertas.filter((i) => i.severidad === "Crítica").length;
    case "PR3": {
      const c = incs.filter((i) => i.fecha_cierre && i.fecha_cierre >= ini && i.fecha_cierre <= fin);
      if (c.length === 0) return null;
      return c.reduce((s, i) => s + diasEntre(i.fecha_deteccion, i.fecha_cierre!), 0) / c.length;
    }
    case "PR4":
      return abiertas.filter((i) => i.fecha_compromiso && i.fecha_compromiso < fin).length;
    case "PR5": {
      const desde = restarDias(fin, 90);
      const ventana = detectadas.filter((i) => i.fecha_deteccion > desde);
      if (ventana.length === 0) return null;
      return (ventana.filter((i) => i.reincidente === "Sí").length / ventana.length) * 100;
    }
    case "GO3":
      return escaladasSinDecision(abiertas, fin).length;
    default:
      return null;
  }
}

/** GO3: escaladas hace más de 15 días a la fecha F, aún abiertas y sin decisión a esa fecha. */
export function escaladasSinDecision<T extends IncidenciaLite>(abiertas: T[], F: string): T[] {
  const limite = restarDias(F, 15);
  return abiertas.filter(
    (i) => !!i.escalada_at && i.escalada_at.slice(0, 10) <= limite && (!i.fecha_decision || i.fecha_decision > F),
  );
}

export function calcularMedicion(meds: MedicionLite[], unidad: string): number | null {
  if (meds.length === 0) return null;
  if (meds.length === 1 && meds[0]!.valor !== null) return meds[0]!.valor;
  if (unidad === "n") return meds.reduce((s, m) => s + (m.valor ?? 0), 0);
  const conFraccion = meds.filter((m) => m.numerador !== null && m.denominador);
  if (conFraccion.length === meds.length) {
    const num = conFraccion.reduce((s, m) => s + (m.numerador ?? 0), 0);
    const den = conFraccion.reduce((s, m) => s + (m.denominador ?? 0), 0);
    return den ? (num / den) * 100 : null;
  }
  const vals = meds.map((m) => m.valor).filter((v): v is number => v !== null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export function calcularCiclo(ciclo: CicloLite[], per: string, subIds: string[]): number | null {
  const porSub = subIds
    .map((s) => ciclo.filter((c) => c.periodo === per && c.subdominio_id === s))
    .filter((rows) => rows.length > 0)
    .map((rows) => (rows.filter((r) => r.completado).length / 5) * 100);
  if (porSub.length === 0) return null;
  return porSub.reduce((a, b) => a + b, 0) / porSub.length;
}

export function valorIndicador(ind: IndicadorDef, per: string, subIds: string[], d: DatosCalculo, ref?: string): number | null {
  if (ind.origen === "calculado")
    return calcularDesdeIncidencias(ind.codigo, d.incidencias.filter((i) => subIds.includes(i.subdominio_id)), per, ref);
  if (ind.origen === "ciclo") return calcularCiclo(d.ciclo, per, subIds);
  return calcularMedicion(
    d.mediciones.filter((m) => m.periodo === per && m.indicador_codigo === ind.codigo && subIds.includes(m.subdominio_id)),
    ind.unidad,
  );
}

export function serieIndicador(ind: IndicadorDef, periodos: string[], subIds: string[], d: DatosCalculo, ref?: string) {
  return periodos.map((p) => ({ periodo: p, valor: valorIndicador(ind, p, subIds, d, ref) }));
}

/** "n de N" para mediciones porcentuales con numerador y denominador. */
export function fraccionMedicion(codigo: string, per: string, subIds: string[], d: DatosCalculo): { n: number; N: number } | null {
  const rows = d.mediciones.filter((m) => m.periodo === per && m.indicador_codigo === codigo && subIds.includes(m.subdominio_id));
  if (rows.length === 0 || rows.some((m) => m.numerador === null || !m.denominador)) return null;
  return { n: rows.reduce((a, m) => a + (m.numerador ?? 0), 0), N: rows.reduce((a, m) => a + (m.denominador ?? 0), 0) };
}

/** Subdominios (de los seleccionados) que tienen alguna medición, incidencia o ciclo. */
export function subsConDatos(subIds: string[], d: DatosCalculo): string[] {
  return subIds.filter(
    (s) => d.mediciones.some((m) => m.subdominio_id === s) || d.incidencias.some((i) => i.subdominio_id === s) || d.ciclo.some((c) => c.subdominio_id === s),
  );
}

// ---------- Bandeja ----------
export type FiltroBandeja = "vencidas" | "criticas" | "validacion" | "escaladas" | "vencen7";
export function enBandeja(i: IncidenciaLite, f: FiltroBandeja, hoy: string): boolean {
  const abierta = i.estado !== "Cerrada";
  const en7 = (() => {
    const d = new Date(hoy + "T00:00:00");
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  })();
  switch (f) {
    case "vencidas":
      return abierta && !!i.fecha_compromiso && i.fecha_compromiso < hoy;
    case "criticas":
      return abierta && i.severidad === "Crítica";
    case "validacion":
      return i.estado === "En validación";
    case "escaladas":
      return i.estado === "Escalada" && !i.decision_comite && !i.fecha_decision;
    case "vencen7":
      return abierta && !!i.fecha_compromiso && i.fecha_compromiso >= hoy && i.fecha_compromiso <= en7;
  }
}

// ---------- Formato es-CL ----------
export function fmtNum(v: number | null | undefined, unidad = "%", dec?: number): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "—";
  const d = dec ?? (unidad === "n" ? 0 : 1);
  const s = new Intl.NumberFormat("es-CL", { minimumFractionDigits: 0, maximumFractionDigits: d }).format(v);
  if (unidad === "%") return `${s}%`;
  if (unidad === "días") return `${s} días`;
  return s;
}
export function fmtFecha(f: string | null | undefined): string {
  if (!f) return "—";
  const [y, m, d] = f.slice(0, 10).split("-");
  return `${d}-${m}-${y}`;
}
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
export function fmtPeriodo(per: string, largo = false): string {
  const [y, m] = per.split("-");
  const nombre = largo
    ? ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"][Number(m) - 1]
    : MESES[Number(m) - 1];
  return largo ? `${nombre} ${y}` : `${nombre}-${y?.slice(2)}`;
}
export function fmtMeta(ind: { sentido: string; meta: number; unidad: string }): string {
  return `${ind.sentido === "mayor_mejor" ? "≥" : "≤"} ${fmtNum(ind.meta, ind.unidad)}`;
}

export const PERSPECTIVAS = [
  { id: "impacto", titulo: "Impacto en la misión", objetivo: "Que los problemas de datos no afecten a las personas, los donantes ni las decisiones." },
  { id: "calidad", titulo: "Calidad del dato", objetivo: "Datos completos, válidos, únicos, consistentes, oportunos y exactos." },
  { id: "incidencias", titulo: "Gestión de incidencias", objetivo: "Detectar, corregir y cerrar a tiempo los problemas de datos." },
  { id: "gobierno", titulo: "Gobierno y capacidades", objetivo: "Roles, reglas y rutinas que sostienen la calidad en el tiempo." },
] as const;

export const ESTADOS_INC = ["Nueva", "En análisis", "En corrección", "En validación", "Escalada", "Cerrada"] as const;
export const SEVERIDADES = ["Baja", "Media", "Alta", "Crítica"] as const;
export const DIMENSIONES = ["Completitud", "Validez", "Consistencia", "Unicidad", "Oportunidad", "Exactitud", "Integridad", "Otro"] as const;
export const IMPACTOS = ["Personas atendidas", "Donantes y recaudación", "Reportes y decisiones", "Cumplimiento y legal", "Operación interna"] as const;
export const PASOS = ["Perfilar", "Validar", "Medir", "Corregir", "Reportar"] as const;

/** Valida reglas de negocio de una incidencia. Devuelve mensaje de error o null. */
export function validarIncidencia(i: Record<string, unknown>): string | null {
  const textos = ["dato_elemento", "descripcion", "fuente_sistema", "evidencia", "accion_correctiva", "causa_raiz", "observaciones", "decision_comite", "responsable_accion"];
  if (textos.some((k) => contieneRut(i[k] as string | null))) return RUT_MENSAJE;
  const vacio = (k: string) => !i[k] || String(i[k]).trim() === "";
  if ((i["severidad"] === "Alta" || i["severidad"] === "Crítica") && (vacio("responsable_accion") || vacio("fecha_compromiso")))
    return "Severidad Alta o Crítica exige responsable de la acción y fecha de compromiso.";
  if (i["estado"] === "Cerrada" && (vacio("fecha_cierre") || vacio("causa_raiz")))
    return "Para cerrar la incidencia se requiere fecha de cierre y causa raíz.";
  return null;
}
