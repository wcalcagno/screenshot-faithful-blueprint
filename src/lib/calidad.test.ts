import { describe, it, expect } from "vitest";
import { semaforo, contieneRut, calcularDesdeIncidencias, variacion, validarIncidencia, type IncidenciaLite } from "./calidad";

const base: IncidenciaLite = {
  id: "INC-001", fecha_deteccion: "2026-03-10", fecha_cierre: null, fecha_compromiso: "2026-03-20",
  subdominio_id: "s", severidad: "Media", impacto: "Personas atendidas", estado: "Nueva",
  reincidente: "No", escalada_at: null, decision_comite: null, dimension: "Unicidad",
};

describe("semáforo", () => {
  it("mayor_mejor: verde en meta, ámbar en umbral, rojo bajo umbral", () => {
    const ind = { sentido: "mayor_mejor", meta: 95, umbral_amarillo: 90 };
    expect(semaforo(95, ind)).toBe("verde");
    expect(semaforo(90, ind)).toBe("ambar");
    expect(semaforo(89.9, ind)).toBe("rojo");
  });
  it("menor_mejor: verde ≤ meta, ámbar ≤ umbral, rojo sobre umbral", () => {
    const ind = { sentido: "menor_mejor", meta: 0, umbral_amarillo: 2 };
    expect(semaforo(0, ind)).toBe("verde");
    expect(semaforo(2, ind)).toBe("ambar");
    expect(semaforo(3, ind)).toBe("rojo");
  });
  it("sin dato es gris", () => expect(semaforo(null, { sentido: "mayor_mejor", meta: 1, umbral_amarillo: 0 })).toBe("gris"));
});

describe("variación", () => {
  it("en menor_mejor bajar es mejorar", () => expect(variacion(1, 3, "menor_mejor").mejora).toBe(true));
});

describe("RUT", () => {
  it("detecta 12.345.678-9 y 12345678-K", () => {
    expect(contieneRut("cliente 12.345.678-9")).toBe(true);
    expect(contieneRut("12345678-K")).toBe(true);
    expect(contieneRut("ID-PART-004512")).toBe(false);
  });
});

describe("incidencias al cierre de mes", () => {
  it("abierta al fin de marzo y vencida si compromiso anterior al fin", () => {
    expect(calcularDesdeIncidencias("IM1", [base], "2026-03")).toBe(1);
    expect(calcularDesdeIncidencias("PR4", [base], "2026-03")).toBe(1);
  });
  it("cerrada después del fin de mes sigue abierta en ese mes", () => {
    const c = { ...base, fecha_cierre: "2026-04-02", estado: "Cerrada" };
    expect(calcularDesdeIncidencias("IM1", [c], "2026-03")).toBe(1);
    expect(calcularDesdeIncidencias("IM1", [c], "2026-04")).toBe(0);
    expect(calcularDesdeIncidencias("PR3", [c], "2026-04")).toBe(23);
  });
});

describe("reglas de incidencia", () => {
  it("Crítica exige responsable y fecha compromiso", () =>
    expect(validarIncidencia({ severidad: "Crítica", estado: "Nueva" })).toMatch(/exige/));
  it("Cerrada exige fecha de cierre y causa raíz", () =>
    expect(validarIncidencia({ severidad: "Baja", estado: "Cerrada", fecha_cierre: "2026-01-01" })).toMatch(/causa raíz/));
});
