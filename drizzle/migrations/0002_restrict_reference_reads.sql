CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id) $$;

DROP POLICY IF EXISTS "config lectura" ON public.configuracion;
CREATE POLICY "config lectura" ON public.configuracion FOR SELECT TO authenticated USING (public.has_any_role(auth.uid()));

DROP POLICY IF EXISTS "ind lectura" ON public.indicadores;
CREATE POLICY "ind lectura" ON public.indicadores FOR SELECT TO authenticated USING (public.has_any_role(auth.uid()));

DROP POLICY IF EXISTS "dominios lectura" ON public.dominios;
CREATE POLICY "dominios lectura" ON public.dominios FOR SELECT TO authenticated USING (public.has_any_role(auth.uid()));

DROP POLICY IF EXISTS "perfiles lectura" ON public.profiles;
CREATE POLICY "perfiles lectura" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'::app_role));