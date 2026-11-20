import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { IndicadorDef } from "./calidad";

export type Dominio = Tables<"dominios">;
export type Incidencia = Tables<"incidencias">;
export type Medicion = Tables<"mediciones">;
export type Ciclo = Tables<"ciclo_mensual">;
export type Rol = "steward" | "owner" | "comite" | "admin";

async function sel<T>(p: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(error.message);
  return data as T;
}

export function useDominios() {
  return useQuery({
    queryKey: ["dominios"],
    queryFn: () => sel<Dominio[]>(supabase.from("dominios").select("*").order("orden")),
  });
}
export function useIndicadores() {
  return useQuery({
    queryKey: ["indicadores"],
    queryFn: async () =>
      (await sel<IndicadorDef[]>(supabase.from("indicadores").select("*").order("orden"))).map((i) => ({
        ...i, meta: Number(i.meta), umbral_amarillo: Number(i.umbral_amarillo),
      })),
  });
}
export function useIncidencias() {
  return useQuery({
    queryKey: ["incidencias"],
    queryFn: () => sel<Incidencia[]>(supabase.from("incidencias").select("*").order("fecha_deteccion", { ascending: false })),
  });
}
export function useMediciones() {
  return useQuery({
    queryKey: ["mediciones"],
    queryFn: async () => {
      const all: Medicion[] = [];
      for (let from = 0; ; from += 1000) {
        const rows = await sel<Medicion[]>(supabase.from("mediciones").select("*").range(from, from + 999));
        all.push(...rows);
        if (rows.length < 1000) break;
      }
      return all.map((m) => ({
        ...m,
        numerador: m.numerador === null ? null : Number(m.numerador),
        denominador: m.denominador === null ? null : Number(m.denominador),
        valor: m.valor === null ? null : Number(m.valor),
      }));
    },
  });
}
export function useCiclo() {
  return useQuery({
    queryKey: ["ciclo"],
    queryFn: () => sel<Ciclo[]>(supabase.from("ciclo_mensual").select("*")),
  });
}

export function useMe() {
  return useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return null;
      const [roles, asig, perfil] = await Promise.all([
        sel<{ role: Rol }[]>(supabase.from("user_roles").select("role").eq("user_id", user.id)),
        sel<{ subdominio_id: string }[]>(supabase.from("asignaciones").select("subdominio_id").eq("user_id", user.id)),
        supabase.from("profiles").select("nombre").eq("id", user.id).maybeSingle(),
      ]);
      const r = roles.map((x) => x.role);
      return {
        id: user.id,
        email: user.email ?? "",
        nombre: perfil.data?.nombre ?? user.email ?? "",
        roles: r,
        subdominios: asig.map((a) => a.subdominio_id),
        isAdmin: r.includes("admin"),
        canEditSub: (sub: string) => r.includes("admin") || (r.includes("steward") && asig.some((a) => a.subdominio_id === sub)),
        isOwnerOf: (sub: string) => r.includes("owner") && asig.some((a) => a.subdominio_id === sub),
      };
    },
  });
}

export function useHayEjemplo() {
  return useQuery({
    queryKey: ["hay-ejemplo"],
    queryFn: async () => {
      const { count } = await supabase.from("incidencias").select("id", { count: "exact", head: true }).eq("es_ejemplo", true);
      return (count ?? 0) > 0;
    },
  });
}

export function useConfig() {
  return useQuery({
    queryKey: ["config"],
    queryFn: async () => {
      const { data } = await supabase.from("configuracion").select("*").eq("id", 1).maybeSingle();
      return data ?? { id: 1, modo_demo: false, fecha_referencia: null as string | null };
    },
  });
}

/** Fecha de referencia ("hoy") configurable; por defecto la fecha del sistema. */
export function useFechaRef(): string {
  const { data } = useConfig();
  return data?.fecha_referencia ?? hoyISO();
}

export function useRefrescar() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function hoyISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
