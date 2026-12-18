-- Permisos de tabla (los proyectos nuevos de Supabase no los dan por defecto).
-- Pégalo en Supabase → SQL Editor → Run. Se puede correr más de una vez.
grant usage on schema public to anon, authenticated;
grant select on public.contenido to anon, authenticated;
grant insert, update, delete on public.contenido to authenticated;
grant insert on public.inscripciones, public.reservas to anon, authenticated;
grant select, update, delete on public.inscripciones, public.reservas to authenticated;
grant select on public.admins to authenticated;
