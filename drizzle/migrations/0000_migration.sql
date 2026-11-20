
create type public.app_role as enum ('steward','owner','comite','admin');

create table public.dominios (
  id uuid primary key default gen_random_uuid(),
  dominio text not null, subdominio text not null unique,
  prioritario boolean not null default false, orden int not null default 0
);
grant select on public.dominios to authenticated;
grant all on public.dominios to service_role;
alter table public.dominios enable row level security;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, nombre text, created_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role app_role not null, unique(user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.asignaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, subdominio_id uuid not null references public.dominios(id) on delete cascade,
  unique(user_id, subdominio_id)
);
grant select, insert, delete on public.asignaciones to authenticated;
grant all on public.asignaciones to service_role;
alter table public.asignaciones enable row level security;

create table public.indicadores (
  codigo text primary key, nombre text not null, perspectiva text not null, dimension text,
  definicion text, formula_texto text, unidad text not null default '%',
  sentido text not null check (sentido in ('mayor_mejor','menor_mejor')),
  meta numeric not null, umbral_amarillo numeric not null, frecuencia text not null default 'Mensual',
  responsable text, origen text not null check (origen in ('calculado','medicion','ciclo')),
  sugerido boolean not null default false, orden int not null default 0
);
grant select, update on public.indicadores to authenticated;
grant all on public.indicadores to service_role;
alter table public.indicadores enable row level security;

create table public.mediciones (
  id uuid primary key default gen_random_uuid(),
  periodo text not null, subdominio_id uuid not null references public.dominios(id) on delete cascade,
  indicador_codigo text not null references public.indicadores(codigo) on delete cascade,
  numerador numeric, denominador numeric, valor numeric, comentario text,
  registrado_por uuid, fecha timestamptz not null default now(), es_ejemplo boolean not null default false,
  unique(periodo, subdominio_id, indicador_codigo)
);
grant select, insert, update, delete on public.mediciones to authenticated;
grant all on public.mediciones to service_role;
alter table public.mediciones enable row level security;

create sequence public.incidencias_seq;
create table public.incidencias (
  id text primary key default ('INC-' || lpad(nextval('public.incidencias_seq')::text, 3, '0')),
  fecha_deteccion date not null default current_date,
  subdominio_id uuid not null references public.dominios(id) on delete cascade,
  dato_elemento text, descripcion text not null,
  dimension text not null check (dimension in ('Completitud','Validez','Consistencia','Unicidad','Oportunidad','Exactitud','Integridad','Otro')),
  fuente_sistema text, evidencia text,
  severidad text not null check (severidad in ('Baja','Media','Alta','Crítica')),
  impacto text check (impacto in ('Personas atendidas','Donantes y recaudación','Reportes y decisiones','Cumplimiento y legal','Operación interna')),
  data_owner text, data_steward text,
  estado text not null default 'Nueva' check (estado in ('Nueva','En análisis','En corrección','En validación','Cerrada','Escalada')),
  accion_correctiva text, responsable_accion text, fecha_compromiso date, fecha_cierre date,
  causa_raiz text, reincidente text not null default 'No' check (reincidente in ('Sí','No')),
  observaciones text, escalada_at timestamptz, decision_comite text,
  es_ejemplo boolean not null default false, created_by uuid, created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.incidencias to authenticated;
grant usage on sequence public.incidencias_seq to authenticated;
grant all on public.incidencias to service_role;
alter table public.incidencias enable row level security;

create table public.incidencia_eventos (
  id uuid primary key default gen_random_uuid(),
  incidencia_id text not null references public.incidencias(id) on delete cascade,
  estado text not null, fecha timestamptz not null default now(), usuario uuid
);
grant select, insert on public.incidencia_eventos to authenticated;
grant all on public.incidencia_eventos to service_role;
alter table public.incidencia_eventos enable row level security;

create table public.ciclo_mensual (
  id uuid primary key default gen_random_uuid(),
  periodo text not null, subdominio_id uuid not null references public.dominios(id) on delete cascade,
  paso text not null check (paso in ('Perfilar','Validar','Medir','Corregir','Reportar')),
  completado boolean not null default false, fecha date, nota text, es_ejemplo boolean not null default false,
  unique(periodo, subdominio_id, paso)
);
grant select, insert, update, delete on public.ciclo_mensual to authenticated;
grant all on public.ciclo_mensual to service_role;
alter table public.ciclo_mensual enable row level security;

-- helper functions
create or replace function public.has_role(_user_id uuid, _role app_role) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create or replace function public.can_read_sub(_sub uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'comite')
    or exists (select 1 from public.asignaciones where user_id = auth.uid() and subdominio_id = _sub) $$;

create or replace function public.can_edit_sub(_sub uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(),'admin')
    or (public.has_role(auth.uid(),'steward') and exists (select 1 from public.asignaciones where user_id = auth.uid() and subdominio_id = _sub)) $$;

create or replace function public.is_owner_of(_sub uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.has_role(auth.uid(),'owner') and exists (select 1 from public.asignaciones where user_id = auth.uid() and subdominio_id = _sub) $$;

-- policies
create policy "dominios lectura" on public.dominios for select to authenticated using (true);
create policy "perfiles lectura" on public.profiles for select to authenticated using (true);
create policy "perfil propio" on public.profiles for update to authenticated using (id = auth.uid());
create policy "roles lectura" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "roles admin ins" on public.user_roles for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "roles admin del" on public.user_roles for delete to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "asig lectura" on public.asignaciones for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'comite'));
create policy "asig admin ins" on public.asignaciones for insert to authenticated with check (public.has_role(auth.uid(),'admin'));
create policy "asig admin del" on public.asignaciones for delete to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "ind lectura" on public.indicadores for select to authenticated using (true);
create policy "ind edicion" on public.indicadores for update to authenticated using (public.has_role(auth.uid(),'admin') or public.has_role(auth.uid(),'owner'));
create policy "med lectura" on public.mediciones for select to authenticated using (public.can_read_sub(subdominio_id));
create policy "med ins" on public.mediciones for insert to authenticated with check (public.can_edit_sub(subdominio_id));
create policy "med upd" on public.mediciones for update to authenticated using (public.can_edit_sub(subdominio_id));
create policy "med del" on public.mediciones for delete to authenticated using (public.can_edit_sub(subdominio_id));
create policy "inc lectura" on public.incidencias for select to authenticated using (public.can_read_sub(subdominio_id));
create policy "inc ins" on public.incidencias for insert to authenticated with check (public.can_edit_sub(subdominio_id));
create policy "inc upd" on public.incidencias for update to authenticated using (public.can_edit_sub(subdominio_id) or public.is_owner_of(subdominio_id) or public.has_role(auth.uid(),'comite'));
create policy "inc del" on public.incidencias for delete to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "ev lectura" on public.incidencia_eventos for select to authenticated using (exists (select 1 from public.incidencias i where i.id = incidencia_id and public.can_read_sub(i.subdominio_id)));
create policy "ciclo lectura" on public.ciclo_mensual for select to authenticated using (public.can_read_sub(subdominio_id));
create policy "ciclo ins" on public.ciclo_mensual for insert to authenticated with check (public.can_edit_sub(subdominio_id));
create policy "ciclo upd" on public.ciclo_mensual for update to authenticated using (public.can_edit_sub(subdominio_id));

-- RUT detection + validations
create or replace function public.contiene_rut(t text) returns boolean language sql immutable as $$
  select coalesce(t ~ '\m\d{1,2}\.?\d{3}\.?\d{3}\s?-\s?[0-9kK]\M', false) $$;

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
  return new;
end $$;
create trigger trg_validar_incidencia before insert or update on public.incidencias for each row execute function public.validar_incidencia();

create or replace function public.log_estado_incidencia() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.estado is distinct from old.estado then
    insert into incidencia_eventos(incidencia_id, estado, usuario) values (new.id, new.estado, auth.uid());
  end if;
  return new;
end $$;
create trigger trg_log_estado after insert or update on public.incidencias for each row execute function public.log_estado_incidencia();

create or replace function public.validar_texto_libre() returns trigger language plpgsql set search_path = public as $$
begin
  if contiene_rut(to_jsonb(new)->>'comentario') or contiene_rut(to_jsonb(new)->>'nota') then
    raise exception 'No incluyas RUT, nombres ni datos personales. Usa el identificador del registro en el sistema fuente.';
  end if;
  return new;
end $$;
create trigger trg_val_med before insert or update on public.mediciones for each row execute function public.validar_texto_libre();
create trigger trg_val_ciclo before insert or update on public.ciclo_mensual for each row execute function public.validar_texto_libre();

-- new users
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles(id, email, nombre) values (new.id, new.email, coalesce(new.raw_user_meta_data->>'nombre', split_part(new.email,'@',1)));
  if not exists (select 1 from user_roles where role = 'admin') then
    insert into user_roles(user_id, role) values (new.id, 'admin');
  else
    insert into user_roles(user_id, role) values (new.id, 'steward');
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- seed dominios
insert into public.dominios(dominio, subdominio, prioritario, orden) values
 ('Participantes y Servicios','Participantes',true,1),
 ('Donantes e Involucrados','Donantes',true,2),
 ('Donantes e Involucrados','Recaudación',true,3),
 ('Donantes e Involucrados','Involucrados',false,4),
 ('Participantes y Servicios','Servicios',false,5),
 ('Habilitadores Misionales','Tecnología',false,6),
 ('Habilitadores Misionales','Finanzas',false,7),
 ('Habilitadores Misionales','Trabajadores',false,8);

-- seed indicadores
insert into public.indicadores(codigo,nombre,perspectiva,dimension,definicion,formula_texto,unidad,sentido,meta,umbral_amarillo,responsable,origen,sugerido,orden) values
('IM1','Incidencias abiertas que afectan a personas atendidas','impacto','Otro','Incidencias abiertas al cierre del mes con impacto en personas atendidas.','Conteo de incidencias abiertas con impacto "Personas atendidas"','n','menor_mejor',0,2,'Data Steward','calculado',true,1),
('IM2','Incidencias abiertas que afectan donaciones y recaudación','impacto','Otro','Incidencias abiertas al cierre del mes con impacto en donantes y recaudación.','Conteo de incidencias abiertas con impacto "Donantes y recaudación"','n','menor_mejor',0,2,'Data Steward','calculado',true,2),
('IM3','Incidencias abiertas que afectan reportes y decisiones','impacto','Otro','Incidencias abiertas al cierre del mes con impacto en reportes y decisiones.','Conteo de incidencias abiertas con impacto "Reportes y decisiones"','n','menor_mejor',0,3,'Data Steward','calculado',true,3),
('CA1','Completitud: % de fichas completas','calidad','Completitud','Porcentaje de fichas con todos los campos obligatorios completos.','Fichas completas / fichas totales × 100','%','mayor_mejor',95,90,'Data Steward','medicion',true,4),
('CA2','RUT inválidos nuevos del mes','calidad','Validez','Cantidad de RUT con dígito verificador inválido ingresados en el mes.','Conteo de RUT inválidos nuevos','n','menor_mejor',0,5,'Data Steward','medicion',true,5),
('CA3','Validez: % de registros que cumplen reglas','calidad','Validez','Porcentaje de registros que cumplen las reglas de validación definidas.','Registros válidos / registros evaluados × 100','%','mayor_mejor',98,95,'Data Steward','medicion',true,6),
('CA4','Unicidad: % de registros duplicados','calidad','Unicidad','Porcentaje de registros duplicados (meta: menos de 1%).','Registros duplicados / registros totales × 100','%','menor_mejor',1,2,'Data Steward','medicion',true,7),
('CA5','Consistencia: % de indicadores institucionales con una sola fuente oficial','calidad','Consistencia','Indicadores institucionales que se calculan desde una única fuente oficial.','Indicadores con fuente única / indicadores institucionales × 100','%','mayor_mejor',100,80,'Data Owner','medicion',true,8),
('CA6','Oportunidad: % de registros dentro de plazo','calidad','Oportunidad','Registros ingresados dentro del plazo definido.','Registros a tiempo / registros totales × 100','%','mayor_mejor',90,80,'Data Steward','medicion',true,9),
('CA7','Exactitud: % de datos críticos verificados','calidad','Exactitud','Datos críticos verificados contra fuente (meta definida por el Owner de cada dominio).','Datos verificados correctos / datos verificados × 100','%','mayor_mejor',95,90,'Data Owner','medicion',true,10),
('PR1','% de incidencias cerradas','incidencias','Otro','Cerradas en el mes sobre abiertas al inicio más nuevas del mes.','Cerradas en el mes / (abiertas al inicio + nuevas) × 100','%','mayor_mejor',70,50,'Data Steward','calculado',true,11),
('PR2','Incidencias críticas abiertas','incidencias','Otro','Incidencias de severidad Crítica abiertas al cierre del mes.','Conteo de críticas abiertas','n','menor_mejor',0,2,'Data Steward','calculado',true,12),
('PR3','Días promedio de cierre','incidencias','Otro','Promedio de días entre detección y cierre de las incidencias cerradas en el mes.','Promedio (fecha cierre − fecha detección)','días','menor_mejor',15,30,'Data Steward','calculado',true,13),
('PR4','Incidencias vencidas','incidencias','Otro','Incidencias abiertas con fecha de compromiso anterior al cierre del mes.','Conteo de abiertas con compromiso vencido','n','menor_mejor',0,3,'Data Steward','calculado',true,14),
('PR5','% de incidencias reincidentes','incidencias','Otro','Proporción de incidencias marcadas como reincidentes.','Reincidentes / total detectadas × 100','%','menor_mejor',10,20,'Data Steward','calculado',true,15),
('GO1','% de bases críticas con Data Owner y Data Steward','gobierno','Otro','Bases críticas que tienen Owner y Steward asignados.','Bases con ambos roles / bases críticas × 100','%','mayor_mejor',100,80,'Comité','medicion',true,16),
('GO2','% del ciclo mensual completado','gobierno','Otro','Pasos completados del ciclo Perfilar, Validar, Medir, Corregir y Reportar.','Pasos completados / 5 × 100','%','mayor_mejor',100,60,'Data Steward','ciclo',true,17),
('GO3','Escaladas sin decisión por más de 15 días','gobierno','Otro','Incidencias escaladas hace más de 15 días sin decisión del Comité.','Conteo de escaladas sin decisión > 15 días','n','menor_mejor',0,1,'Comité','calculado',true,18),
('GO4','% de datos críticos con regla de calidad definida y medida','gobierno','Otro','Datos críticos con regla de calidad definida y medida.','Datos con regla medida / datos críticos × 100','%','mayor_mejor',100,70,'Data Owner','medicion',true,19);

-- sample data
create or replace function public.quitar_datos_ejemplo() returns void language plpgsql security definer set search_path = public as $$
begin
  if not has_role(auth.uid(),'admin') then raise exception 'Solo un administrador puede gestionar los datos de ejemplo.'; end if;
  delete from mediciones where es_ejemplo; delete from ciclo_mensual where es_ejemplo; delete from incidencias where es_ejemplo;
end $$;

create or replace function public.cargar_datos_ejemplo() returns void language plpgsql security definer set search_path = public as $$
declare
  subs uuid[]; s int; m int; per text; q numeric; ind record; v numeric; off numeric; lo numeric; hi numeric;
  pasos text[] := array['Perfilar','Validar','Medir','Corregir','Reportar']; k int; i int;
  dims text[] := array['Completitud','Validez','Consistencia','Unicidad','Oportunidad','Exactitud','Integridad','Completitud'];
  sevs text[] := array['Baja','Media','Media','Alta','Crítica'];
  imps text[] := array['Personas atendidas','Donantes y recaudación','Reportes y decisiones','Operación interna','Cumplimiento y legal'];
  fdet date; fcomp date; fcie date; est text; sev text; incid text; sid uuid;
begin
  if not has_role(auth.uid(),'admin') then raise exception 'Solo un administrador puede gestionar los datos de ejemplo.'; end if;
  perform quitar_datos_ejemplo();
  select array_agg(id order by orden) into subs from dominios where subdominio in ('Participantes','Donantes','Recaudación');
  for s in 1..3 loop
    for m in 0..11 loop
      per := to_char(date_trunc('month', current_date) - make_interval(months => 11 - m), 'YYYY-MM');
      q := case s when 1 then 0.15 + m * 0.075 when 2 then 0.92 - m * 0.07 else 0.55 + 0.06 * sin(m) end;
      for ind in select * from indicadores where origen = 'medicion' loop
        off := ((ascii(substr(ind.codigo,3,1)) + s * 3) % 5 - 2) * 0.09;
        v := greatest(0, least(1, q + off));
        if ind.sentido = 'mayor_mejor' then
          lo := ind.umbral_amarillo - (ind.meta - ind.umbral_amarillo) * 1.2; hi := least(100, ind.meta + (ind.meta - ind.umbral_amarillo) * 0.4);
          v := round(lo + (hi - lo) * v, 1);
        else
          lo := ind.umbral_amarillo + (ind.umbral_amarillo - ind.meta) * 1.5; hi := greatest(0, ind.meta - (ind.umbral_amarillo - ind.meta) * 0.3);
          v := lo + (hi - lo) * v;
          v := case when ind.unidad = 'n' then round(v) else round(v, 1) end;
        end if;
        if ind.unidad = 'n' then
          insert into mediciones(periodo, subdominio_id, indicador_codigo, valor, es_ejemplo, comentario) values (per, subs[s], ind.codigo, v, true, 'Dato ficticio');
        else
          insert into mediciones(periodo, subdominio_id, indicador_codigo, numerador, denominador, valor, es_ejemplo, comentario)
          values (per, subs[s], ind.codigo, round(v * 10), 1000, round(v * 10) / 10, true, 'Dato ficticio');
        end if;
      end loop;
      k := case when m = 11 then 2 + s % 3 when s = 2 and m > 6 then 3 else 5 - ((m + s) % 4 = 0)::int end;
      for i in 1..5 loop
        insert into ciclo_mensual(periodo, subdominio_id, paso, completado, fecha, es_ejemplo)
        values (per, subs[s], pasos[i], i <= k, case when i <= k then (per || '-15')::date end, true);
      end loop;
    end loop;
  end loop;

  for i in 1..24 loop
    sid := subs[1 + (i % 3)];
    fdet := current_date - ((i * 13) % 330 + 5);
    sev := sevs[1 + (i * 7) % 5];
    fcomp := fdet + 20 + (i % 4) * 5;
    est := case when i % 6 = 0 then 'Escalada' when i % 5 = 0 then 'En validación' when i % 4 = 0 then 'En corrección' when i % 7 = 0 then 'En análisis' when i % 9 = 0 then 'Nueva' else 'Cerrada' end;
    fcie := case when est = 'Cerrada' then least(current_date, fdet + 4 + (i * 5) % 35) end;
    insert into incidencias(fecha_deteccion, subdominio_id, dato_elemento, descripcion, dimension, fuente_sistema, severidad, impacto,
      data_owner, data_steward, estado, accion_correctiva, responsable_accion, fecha_compromiso, fecha_cierre, causa_raiz, reincidente,
      escalada_at, decision_comite, es_ejemplo)
    values (fdet, sid, 'Campo ejemplo ' || i, 'Incidencia ficticia de ejemplo n.º ' || i || ' detectada en revisión mensual.',
      dims[1 + i % 8], case when i % 2 = 0 then 'CRM Donantes' else 'Sistema de Participantes' end, sev, imps[1 + i % 5],
      'Owner del dominio', 'Steward del dominio', est, 'Corrección en sistema fuente', 'Equipo de datos', fcomp, fcie,
      case when est = 'Cerrada' then 'Falta de validación en el ingreso' end, case when i % 8 = 0 then 'Sí' else 'No' end,
      case when est = 'Escalada' then now() - make_interval(days => 5 + i) end,
      case when est = 'Escalada' and i % 12 = 0 then 'Se aprueba ajuste del formulario de ingreso' end, true);
  end loop;

  -- caso guía: flujo completo de estados
  insert into incidencias(fecha_deteccion, subdominio_id, dato_elemento, descripcion, dimension, fuente_sistema, severidad, impacto,
    data_owner, data_steward, estado, responsable_accion, fecha_compromiso, es_ejemplo)
  values (current_date - 60, subs[1], 'ID-PART-004512 / ID-PART-009871',
    'Una persona aparece registrada dos veces en distintos programas sociales.', 'Unicidad', 'Sistema de Participantes',
    'Alta', 'Personas atendidas', 'Owner Participantes', 'Steward Participantes', 'Nueva', 'Equipo de datos Participantes', current_date - 20, true)
  returning id into incid;
  foreach est in array array['En análisis','En corrección','En validación','Escalada'] loop
    update incidencias set estado = est where id = incid;
  end loop;
  update incidencias set decision_comite = 'Unificar registros y definir regla de deduplicación por identificador del sistema fuente.',
    accion_correctiva = 'Fusión de registros y control de duplicados al ingreso', estado = 'Cerrada',
    fecha_cierre = current_date - 10, causa_raiz = 'Ingreso del mismo participante en dos programas sin búsqueda previa' where id = incid;
  update incidencia_eventos set fecha = now() - make_interval(days => (case estado when 'Nueva' then 60 when 'En análisis' then 55 when 'En corrección' then 45 when 'En validación' then 35 when 'Escalada' then 30 else 10 end))
    where incidencia_id = incid;
end $$;

grant execute on function public.cargar_datos_ejemplo() to authenticated;
grant execute on function public.quitar_datos_ejemplo() to authenticated;
