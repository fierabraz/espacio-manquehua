-- Base de datos de Espacio Manquehua.
-- Pégalo completo en Supabase → SQL Editor → New query → Run.
-- Antes de correrlo, cambia el correo de la última línea por el de quien administra la web.

-- Quiénes pueden entrar al panel
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')));
$$;
grant execute on function public.es_admin() to anon, authenticated;

drop policy if exists "admins se ven a sí mismos" on public.admins;
create policy "admins se ven a sí mismos" on public.admins for select to authenticated using (public.es_admin());

-- Contenido editable de la web (una sola fila con todo en JSON)
create table if not exists public.contenido (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.contenido enable row level security;
drop policy if exists "lectura pública" on public.contenido;
create policy "lectura pública" on public.contenido for select using (true);
drop policy if exists "admin escribe" on public.contenido;
create policy "admin escribe" on public.contenido for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Inscripciones a cursos
create table if not exists public.inscripciones (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  curso_id text not null,
  curso_nombre text,
  lista_espera boolean not null default false,
  nombre text not null check (char_length(nombre) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200),
  telefono text not null check (char_length(telefono) between 6 and 40),
  comentario text check (char_length(comentario) <= 1000),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'cancelada'))
);
alter table public.inscripciones enable row level security;
drop policy if exists "cualquiera se inscribe" on public.inscripciones;
create policy "cualquiera se inscribe" on public.inscripciones for insert to anon, authenticated with check (estado = 'pendiente');
drop policy if exists "admin gestiona inscripciones" on public.inscripciones;
create policy "admin gestiona inscripciones" on public.inscripciones for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Reservas de salas
create table if not exists public.reservas (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  sala_id text not null,
  sala_nombre text,
  fecha date not null,
  bloque text not null,
  bloque_nombre text,
  nombre text not null check (char_length(nombre) between 2 and 120),
  email text not null check (char_length(email) between 5 and 200),
  telefono text not null check (char_length(telefono) between 6 and 40),
  personas int check (personas between 1 and 500),
  actividad text check (char_length(actividad) <= 60),
  comentario text check (char_length(comentario) <= 1000),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'confirmada', 'cancelada'))
);
-- Un mismo bloque no se puede pedir dos veces (salvo que la reserva anterior esté cancelada)
create unique index if not exists reservas_bloque_unico on public.reservas (sala_id, fecha, bloque) where estado <> 'cancelada';
alter table public.reservas enable row level security;
drop policy if exists "cualquiera reserva" on public.reservas;
create policy "cualquiera reserva" on public.reservas for insert to anon, authenticated with check (estado = 'pendiente' and fecha >= current_date);
drop policy if exists "admin gestiona reservas" on public.reservas;
create policy "admin gestiona reservas" on public.reservas for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Lo que la web pública puede saber sin ver datos personales
create or replace function public.bloques_tomados(desde date)
returns table (sala_id text, fecha date, bloque text)
language sql stable security definer set search_path = public as $$
  select sala_id, fecha, bloque from public.reservas where estado <> 'cancelada' and fecha >= desde;
$$;
grant execute on function public.bloques_tomados(date) to anon, authenticated;

create or replace function public.inscritos_por_curso()
returns table (curso_id text, total bigint)
language sql stable security definer set search_path = public as $$
  select curso_id, count(*) from public.inscripciones where estado <> 'cancelada' and not lista_espera group by curso_id;
$$;
grant execute on function public.inscritos_por_curso() to anon, authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.contenido to anon, authenticated;
grant insert, update, delete on public.contenido to authenticated;
grant insert on public.inscripciones, public.reservas to anon, authenticated;
grant select, update, delete on public.inscripciones, public.reservas to authenticated;
grant select on public.admins to authenticated;

-- CAMBIA ESTE CORREO por el tuyo (el mismo con que crearás el usuario en Authentication → Users)
insert into public.admins (email) values ('tu-correo@ejemplo.com') on conflict do nothing;
