
alter table public.incidencias add column if not exists fecha_decision date;

create table public.configuracion (
  id int primary key default 1 check (id = 1),
  modo_demo boolean not null default false,
  fecha_referencia date
);
grant select, update on public.configuracion to authenticated;
grant all on public.configuracion to service_role;
alter table public.configuracion enable row level security;
create policy "config lectura" on public.configuracion for select to authenticated using (true);
create policy "config admin" on public.configuracion for update to authenticated using (public.has_role(auth.uid(),'admin'));
insert into public.configuracion(id) values (1);

create or replace function public.validar_incidencia() returns trigger language plpgsql set search_path = public as $$
begin
  if contiene_rut(new.dato_elemento) or contiene_rut(new.descripcion) or contiene_rut(new.fuente_sistema)
     or contiene_rut(new.evidencia) or contiene_rut(new.accion_correctiva) or contiene_rut(new.causa_raiz)
     or contiene_rut(new.observaciones) or contiene_rut(new.decision_comite) or contiene_rut(new.responsable_accion) then
    raise exception 'No incluyas RUT, nombres ni datos personales. Usa el identificador del registro en el sistema fuente.';
  end if;
  if new.severidad in ('Alta','Crítica') and (coalesce(trim(new.responsable_accion),'') = '' or new.fecha_compromiso is null) then
    raise exception 'Severidad Alta o Crítica exige responsable de la acción y fecha de compromiso.';
  end if;
  if new.estado = 'Cerrada' and (new.fecha_cierre is null or coalesce(trim(new.causa_raiz),'') = '') then
    raise exception 'Para cerrar la incidencia se requiere fecha de cierre y causa raíz.';
  end if;
  if new.estado = 'Escalada' and new.escalada_at is null then new.escalada_at := now(); end if;
  if coalesce(trim(new.decision_comite),'') <> '' and new.fecha_decision is null then new.fecha_decision := current_date; end if;
  return new;
end $$;

create or replace function public.quitar_datos_ejemplo() returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_role(auth.uid(),'admin') then raise exception 'Solo un administrador puede gestionar los datos de ejemplo.'; end if;
  delete from mediciones where es_ejemplo = true;
  delete from ciclo_mensual where es_ejemplo = true;
  delete from incidencias where es_ejemplo = true;
  update configuracion set modo_demo = false, fecha_referencia = null where id = 1;
end $$;

create or replace function public.cargar_datos_ejemplo() returns void language plpgsql security definer set search_path = public as $$
declare
  r record; f text[]; ln text; sid uuid; n numeric; v numeric; m int; k int; i int; per text;
  pasos text[] := array['Perfilar','Validar','Medir','Corregir','Reportar'];
  inc_txt text := $t$INC-001|Participantes|2025-12-09|Fecha de nacimiento|Fichas de participantes sin fecha de nacimiento|Completitud|Media|Personas atendidas|Cerrada|2026-01-15|2026-01-12|Campo no obligatorio en el formulario de ingreso|No|-|-
INC-002|Participantes|2025-12-16|Identificador de persona|Misma persona registrada dos veces en distintos programas sociales|Unicidad|Alta|Personas atendidas|Cerrada|2026-01-20|2026-01-30|Sin búsqueda previa de duplicados al ingresar|No|-|-
INC-003|Participantes|2026-01-13|RUT|RUT con dígito verificador inválido en ingresos del mes|Validez|Media|Personas atendidas|Cerrada|2026-02-10|2026-02-06|Digitación manual sin validación al ingreso|No|-|-
INC-004|Donantes|2026-01-20|Correo electrónico|Correos con formato inválido en la base de socios|Validez|Baja|Donantes y recaudación|Cerrada|2026-02-20|2026-02-12|Sin validación de formato en el formulario web|No|-|-
INC-005|Participantes|2026-02-03|Programa de atención|Atenciones registradas con programa distinto al del reporte|Consistencia|Media|Reportes y decisiones|Cerrada|2026-03-05|2026-03-02|Catálogo de programas desactualizado|No|-|-
INC-006|Recaudación|2026-02-10|Medio de pago|Medio de pago sin informar en pagos de un banco|Completitud|Media|Donantes y recaudación|Cerrada|2026-03-10|2026-03-04|Campo no mapeado en el archivo del banco|No|-|-
INC-007|Participantes|2026-02-17|Fecha de atención|Atenciones registradas con más de 5 días de atraso|Oportunidad|Media|Personas atendidas|Cerrada|2026-03-17|2026-03-20|Registro en papel antes del ingreso al sistema|No|-|-
INC-008|Donantes|2026-02-24|Monto de donación|Montos en cero o negativos en un lote de donaciones|Validez|Alta|Donantes y recaudación|Cerrada|2026-03-10|2026-03-06|Carga manual del lote sin controles|No|-|-
INC-009|Participantes|2026-03-10|Identificador de persona|Nuevos duplicados entre residencias y programas ambulatorios|Unicidad|Alta|Personas atendidas|Cerrada|2026-04-10|2026-04-08|Sin búsqueda previa de duplicados al ingresar|Sí|-|-
INC-010|Participantes|2026-04-07|Comuna de residencia|Comunas escritas de formas distintas|Validez|Baja|Reportes y decisiones|Cerrada|2026-05-07|2026-04-24|Campo de texto libre en vez de lista|No|-|-
INC-011|Donantes|2026-04-14|Fecha de alta|Socios sin fecha de alta|Completitud|Media|Donantes y recaudación|Cerrada|2026-05-12|2026-05-18|Migración desde el sistema anterior|No|-|-
INC-012|Recaudación|2026-04-21|Número de pago|Número de pago duplicado en dos depósitos|Unicidad|Crítica|Donantes y recaudación|Cerrada|2026-05-05|2026-05-08|Reproceso del archivo del banco|No|-|-
INC-013|Participantes|2026-05-12|Fecha de nacimiento|Fichas incompletas en un programa nuevo|Completitud|Media|Personas atendidas|Cerrada|2026-06-09|2026-06-05|Campo no obligatorio en el formulario de ingreso|Sí|-|-
INC-014|Recaudación|2026-05-19|Monto depositado|Diferencia entre monto cobrado y depositado en un lote|Exactitud|Alta|Donantes y recaudación|Cerrada|2026-06-02|2026-06-12|Comisión bancaria no registrada|No|-|-
INC-015|Donantes|2026-05-26|Identificador de socio|Socios duplicados por escritura distinta de datos de contacto|Unicidad|Media|Donantes y recaudación|Cerrada|2026-06-23|2026-06-19|Sin búsqueda previa de duplicados al ingresar|No|-|-
INC-016|Participantes|2026-06-16|Nivel de escolaridad|Fichas sin nivel de escolaridad|Completitud|Baja|Reportes y decisiones|Cerrada|2026-07-14|2026-07-10|Falta de capacitación en el ingreso|No|-|-
INC-017|Recaudación|2026-06-23|Fecha de depósito|Depósitos conciliados con más de 3 días de atraso|Oportunidad|Alta|Donantes y recaudación|Cerrada|2026-07-21|2026-07-28|Archivo del banco llega con retraso|Sí|-|-
INC-018|Donantes|2026-07-07|Campaña|Donaciones sin campaña asociada|Integridad|Media|Reportes y decisiones|Cerrada|2026-08-04|2026-08-11|Campo opcional en la carga|No|-|-
INC-019|Recaudación|2026-07-14|Número de pago|Pagos sin número de pago asociado|Integridad|Crítica|Donantes y recaudación|Cerrada|2026-07-28|2026-08-04|Cambio en el formato del archivo del banco|No|-|-
INC-020|Participantes|2026-07-21|Identificador de persona|Formatos de identificador distintos entre sistemas|Consistencia|Alta|Personas atendidas|Cerrada|2026-08-18|2026-08-14|Reglas de formato distintas por sistema|No|-|-
INC-021|Recaudación|2026-08-11|Estado del mandato|Mandatos activos en un sistema y vencidos en otro|Consistencia|Alta|Donantes y recaudación|En corrección|2026-11-10|-|-|No|2026-08-25|2026-09-15
INC-022|Donantes|2026-08-18|Teléfono|Teléfonos con formato inconsistente|Consistencia|Baja|Donantes y recaudación|Cerrada|2026-09-18|2026-09-09|Reglas de formato distintas por sistema|No|-|-
INC-023|Participantes|2026-09-08|Dirección|Direcciones sin comuna ni región|Completitud|Media|Reportes y decisiones|Cerrada|2026-11-13|2026-11-13|Campo de dirección sin lista de comunas|No|-|-
INC-024|Recaudación|2026-09-15|Número de pago|Pagos duplicados entre el lote de septiembre y su reproceso|Unicidad|Crítica|Donantes y recaudación|En corrección|2026-11-06|-|-|Sí|-|-
INC-025|Donantes|2026-09-22|Frecuencia de donación|Socios con frecuencia distinta a la del mandato|Consistencia|Alta|Donantes y recaudación|Cerrada|2026-11-30|2026-11-12|Cambio de frecuencia no replicado entre sistemas|No|-|-
INC-026|Recaudación|2026-09-29|Cierre mensual|Diferencias en el cierre mensual entre recaudación y finanzas|Consistencia|Alta|Reportes y decisiones|Escalada|2026-11-13|-|-|No|2026-10-16|-
INC-027|Participantes|2026-10-06|Fecha de egreso|Egresos sin fecha de egreso registrada|Integridad|Alta|Personas atendidas|En corrección|2026-12-01|-|-|No|-|-
INC-028|Recaudación|2026-10-13|RUT|RUT inválidos en mandatos nuevos|Validez|Alta|Donantes y recaudación|Cerrada|2026-11-27|2026-11-14|Digitación manual sin validación al ingreso|No|-|-
INC-029|Donantes|2026-10-20|Fecha de registro|Donaciones registradas con 3 días de atraso|Oportunidad|Media|Donantes y recaudación|En análisis|2026-12-02|-|-|No|-|-
INC-030|Participantes|2026-10-27|Identificador de persona|Posibles duplicados entre dos programas, pendientes de revisión|Unicidad|Alta|Personas atendidas|En análisis|2026-12-04|-|-|Sí|-|-
INC-031|Recaudación|2026-10-30|Fecha de cobro|Cobros registrados fuera de plazo|Oportunidad|Alta|Donantes y recaudación|En corrección|2026-12-01|-|-|Sí|-|-
INC-032|Recaudación|2026-11-05|Monto cobrado|Cobros con monto distinto al del mandato|Exactitud|Crítica|Donantes y recaudación|Escalada|2026-11-24|-|-|No|2026-11-10|-
INC-033|Participantes|2026-11-10|Programa de atención|Atenciones sin programa informado|Consistencia|Media|Reportes y decisiones|Nueva|-|-|-|No|-|-
INC-034|Donantes|2026-11-12|Correo electrónico|Nuevos correos inválidos en la campaña de octubre|Validez|Baja|Donantes y recaudación|Nueva|-|-|-|No|-|-
INC-035|Recaudación|2026-11-17|Número de pago|Pagos sin número de pago en el archivo del día|Integridad|Crítica|Donantes y recaudación|Nueva|2026-11-24|-|-|No|-|-$t$;
begin
  if not has_role(auth.uid(),'admin') then raise exception 'Solo un administrador puede gestionar los datos de ejemplo.'; end if;
  delete from mediciones where es_ejemplo = true;
  delete from ciclo_mensual where es_ejemplo = true;
  delete from incidencias where es_ejemplo = true;

  foreach ln in array string_to_array(inc_txt, E'\n') loop
    f := string_to_array(ln, '|');
    for i in 1..15 loop if f[i] = '-' then f[i] := null; end if; end loop;
    select id into sid from dominios where subdominio = f[2];
    insert into incidencias(id, subdominio_id, fecha_deteccion, dato_elemento, descripcion, dimension, severidad, impacto, estado,
      fecha_compromiso, fecha_cierre, causa_raiz, reincidente, escalada_at, fecha_decision, decision_comite,
      fuente_sistema, data_owner, data_steward, accion_correctiva, responsable_accion, es_ejemplo)
    values (f[1], sid, f[3]::date, f[4], f[5], f[6], f[7], f[8], f[9],
      f[10]::date, f[11]::date, f[12], f[13], f[14]::timestamptz, f[15]::date,
      case when f[15] is not null then 'Se define el sistema de recaudación como fuente oficial del estado del mandato' end,
      case f[2] when 'Participantes' then 'Sistema de Participantes' when 'Donantes' then 'CRM de Socios' else 'Sistema de Recaudación' end,
      'Owner ' || f[2], 'Steward ' || f[2],
      case when f[9] = 'Nueva' then null else case f[6]
        when 'Unicidad' then 'Agregar validación de duplicados al ingreso'
        when 'Validez' then 'Agregar validación de formato al ingreso'
        when 'Completitud' then 'Hacer obligatorio el campo en el formulario de ingreso'
        when 'Consistencia' then 'Unificar reglas y catálogos entre sistemas'
        when 'Oportunidad' then 'Acortar el plazo de registro y monitorear atrasos'
        when 'Exactitud' then 'Conciliar montos contra la fuente'
        else 'Mapear el campo en el archivo de origen' end end,
      case when f[9] <> 'Nueva' or f[10] is not null then 'Steward ' || f[2] end, true);
  end loop;
  perform setval('incidencias_seq', greatest(35, (select last_value from incidencias_seq)));

  for r in select * from (values
    ('Participantes','CA1','{86.0,86.9,87.4,88.6,89.1,90.2,90.8,91.5,92.0,92.6,93.4,93.1}'),
    ('Participantes','CA2','{16,15,14,12,11,9,8,7,6,5,4,3}'),
    ('Participantes','CA3','{92.0,92.6,93.1,93.8,94.4,95.0,95.6,96.1,96.5,96.9,97.2,97.4}'),
    ('Participantes','CA4','{3.9,3.7,3.4,3.1,2.8,2.5,2.2,2.0,1.8,1.6,1.4,1.3}'),
    ('Participantes','CA5','{55,55,60,60,65,65,70,75,75,80,85,85}'),
    ('Participantes','CA6','{78.0,79.5,80.9,82.4,84.0,85.1,86.7,88.0,89.2,90.1,90.8,91.2}'),
    ('Participantes','CA7','{84.0,84.8,85.5,86.9,87.6,88.4,89.5,90.2,91.0,91.6,92.1,92.5}'),
    ('Participantes','GO1','{60,60,60,80,80,80,80,100,100,100,100,100}'),
    ('Participantes','GO4','{20,20,30,30,40,40,50,50,60,60,70,70}'),
    ('Donantes','CA1','{96.8,97.1,96.5,96.9,97.3,96.6,96.8,97.0,96.4,96.9,96.7,96.4}'),
    ('Donantes','CA2','{2,1,0,1,0,0,1,0,0,0,1,0}'),
    ('Donantes','CA3','{98.2,98.5,98.1,98.6,98.4,98.3,98.7,98.5,98.2,98.6,98.4,98.5}'),
    ('Donantes','CA4','{0.7,0.8,0.6,0.7,0.8,0.7,0.6,0.8,0.7,0.9,0.8,0.8}'),
    ('Donantes','CA5','{90,90,90,90,90,95,95,95,95,95,95,95}'),
    ('Donantes','CA6','{92.0,92.6,91.8,92.4,93.0,92.2,92.7,92.1,91.8,91.0,90.2,88.7}'),
    ('Donantes','CA7','{94.6,94.9,95.2,95.0,95.4,95.1,95.5,95.7,95.3,95.6,95.9,95.8}'),
    ('Donantes','GO1','{100,100,100,100,100,100,100,100,100,100,100,100}'),
    ('Donantes','GO4','{60,60,60,70,70,70,70,80,80,80,80,80}'),
    ('Recaudación','CA1','{95.5,95.7,95.2,95.4,94.6,94.1,93.8,93.2,92.6,92.0,91.4,91.0}'),
    ('Recaudación','CA2','{1,1,2,2,3,3,4,5,6,7,8,9}'),
    ('Recaudación','CA3','{98.4,98.2,98.0,97.6,97.1,96.7,96.2,95.7,95.2,94.8,94.4,94.0}'),
    ('Recaudación','CA4','{0.9,0.9,1.0,1.1,1.3,1.5,1.7,1.9,2.1,2.3,2.5,2.6}'),
    ('Recaudación','CA5','{100,100,95,95,90,90,85,80,75,75,70,70}'),
    ('Recaudación','CA6','{93.0,92.8,91.9,90.7,89.2,87.4,85.1,83.0,80.6,78.2,76.0,74.0}'),
    ('Recaudación','CA7','{95.2,95.0,94.4,93.8,93.0,92.3,91.5,90.6,89.8,89.2,88.6,88.0}'),
    ('Recaudación','GO1','{100,100,100,100,100,100,100,100,75,75,75,75}'),
    ('Recaudación','GO4','{80,80,80,70,70,60,60,60,50,50,50,50}')
  ) as t(sub, cod, vals) loop
    select id into sid from dominios where subdominio = r.sub;
    n := case when r.cod in ('CA2','CA4') then null
      when r.cod in ('CA1','CA3','CA6') then (case r.sub when 'Participantes' then 1200 when 'Donantes' then 2500 else 1800 end)
      when r.cod = 'CA7' then (case r.sub when 'Donantes' then 200 else 150 end)
      when r.cod = 'CA5' then 20
      when r.cod = 'GO1' then (case r.sub when 'Participantes' then 5 else 4 end)
      else 10 end;
    for m in 1..12 loop
      v := (r.vals::numeric[])[m];
      per := to_char(date '2025-12-01' + make_interval(months => m - 1), 'YYYY-MM');
      insert into mediciones(periodo, subdominio_id, indicador_codigo, numerador, denominador, valor, es_ejemplo, comentario)
      values (per, sid, r.cod, case when n is null then null else round(v * n / 100) end, n, v, true, 'Dato ficticio de demostración');
    end loop;
  end loop;

  for r in select * from (values
    ('Participantes','{3,3,4,4,4,5,5,5,5,5,5,3}'),
    ('Donantes','{5,5,5,5,5,5,5,5,5,5,5,4}'),
    ('Recaudación','{5,5,5,5,5,5,5,5,4,3,3,1}')
  ) as t(sub, vals) loop
    select id into sid from dominios where subdominio = r.sub;
    for m in 1..12 loop
      k := (r.vals::int[])[m];
      per := to_char(date '2025-12-01' + make_interval(months => m - 1), 'YYYY-MM');
      for i in 1..5 loop
        insert into ciclo_mensual(periodo, subdominio_id, paso, completado, fecha, es_ejemplo)
        values (per, sid, pasos[i], i <= k, case when i <= k then (per || '-' || lpad((5 + i * 3)::text, 2, '0'))::date end, true);
      end loop;
    end loop;
  end loop;

  update configuracion set modo_demo = true, fecha_referencia = date '2026-11-20' where id = 1;
end $$;
