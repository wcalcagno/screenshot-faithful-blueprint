# Tablero de Calidad de Datos — Hogar de Cristo (Fase 1)

Balanced Scorecard de calidad de datos en español de Chile (dd-mm-aaaa, coma decimal). Sin datos personales; sin Fase 2.

## Diseño
- Fondo claro, teal #009CA6, tipografía DM Sans, sobrio e institucional, optimizado para escritorio/proyector y responsive.
- Semáforo verde/ámbar/rojo/gris siempre con ícono + texto ("En meta", "Atención", "Fuera de meta", "Sin datos").

## Backend (Lovable Cloud)
- Login por correo y contraseña, perfiles y tabla de roles separada (steward, owner, comite, admin) con subdominios asignados.
- Tablas: dominios (seed 8 subdominios, prioritarios Participantes/Donantes/Recaudación), indicadores (seed 19 del catálogo), mediciones, incidencias (columnas exactas de la plantilla + escalada_at, decision_comite, id INC-001 autogenerado), ciclo_mensual, decisiones del comité.
- RLS: Steward edita solo sus subdominios; Owner lee sus dominios y resuelve escaladas; Comité lee todo y registra decisiones; admin configura.
- Reglas validadas en base de datos y formulario: Alta/Crítica exige responsable y fecha compromiso; Cerrada exige fecha cierre y causa raíz; Escalada fija escalada_at; bloqueo de patrones RUT en texto libre con el mensaje indicado.
- El primer usuario registrado queda como admin.

## Cálculo
- Valores mensuales por indicador y subdominio + consolidado "Todos", últimos 12 meses.
- Calculados desde incidencias (abiertas, vencidas, días de cierre, % cerradas, reincidentes, escaladas >15 días, impacto IM1–IM3); medición = num/den×100 o conteo; GO2 desde ciclo mensual.
- Semáforo según sentido, meta y umbral; variación vs mes anterior con flecha y color según mejora/empeora.

## Pantallas
1. **Scorecard**: filtros (subdominio, mes, tendencia 6/12), resumen "X de 19 en meta", franja "Mi bandeja de hoy" (5 contadores clicables), 4 perspectivas con insignia y tarjetas (tooltip, valor, meta, pastilla, variación, sparkline con meta punteada, borde de color). Panel lateral: gráfico 12 meses, tabla por subdominio, incidencias relacionadas, botones "Registrar incidencia"/"Registrar medición".
2. **Incidencias**: tabla con filtros, vista tablero por estado, formulario completo, exportar a Excel en el orden de la plantilla.
3. **Mediciones**: grilla mensual de numerador/denominador con % calculado.
4. **Ciclo mensual**: checklist de 5 pasos por subdominio y mes.
5. **Informe mensual**: vista imprimible con perspectivas, indicadores en rojo, escaladas y "Decisiones solicitadas al Comité".
6. **Dominios y roles** y **Indicadores** (edición de metas/umbrales: admin y Owner).

## Datos de ejemplo
Botón "Cargar datos de ejemplo" (y quitar), banner visible mientras estén activos; 12 meses para 3 subdominios prioritarios con tendencias distintas, ~25 incidencias ficticias incluyendo el caso de duplicado en programas sociales con historial completo de estados.

## Detalles técnicos
- TanStack Start + rutas bajo `_authenticated`, Recharts, shadcn, `xlsx` (SheetJS) para exportar.
- Lógica de cálculo y semáforo en un módulo puro con tests (vitest) para reglas de semáforo, abiertas/vencidas y detección de RUT.
- Datos de ejemplo marcados con flag `es_ejemplo` para poder borrarlos.
