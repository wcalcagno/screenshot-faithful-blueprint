import { useMemo } from "react";
import { useCiclo, useDominios, useIncidencias, useIndicadores, useMe, useMediciones } from "./data";
import type { DatosCalculo } from "./calidad";

export function useTablero() {
  const dom = useDominios();
  const ind = useIndicadores();
  const inc = useIncidencias();
  const med = useMediciones();
  const cic = useCiclo();
  const me = useMe();
  const datos: DatosCalculo = useMemo(
    () => ({ incidencias: inc.data ?? [], mediciones: med.data ?? [], ciclo: cic.data ?? [] }),
    [inc.data, med.data, cic.data],
  );
  const cargando = dom.isLoading || ind.isLoading || inc.isLoading || med.isLoading || cic.isLoading || me.isLoading;
  const error = dom.error || ind.error || inc.error || med.error || cic.error;
  return {
    cargando, error, datos,
    dominios: dom.data ?? [], indicadores: ind.data ?? [], incidencias: inc.data ?? [], me: me.data ?? null,
  };
}

/** Resuelve el filtro de subdominio ("mis", "todos" o un id) a la lista de ids. */
export function resolverSubs(filtro: string, dominios: { id: string }[], mis: string[]): string[] {
  if (filtro === "todos") return dominios.map((d) => d.id);
  if (filtro === "mis") return mis.length ? mis : dominios.map((d) => d.id);
  return [filtro];
}
