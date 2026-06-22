-- ============================================================
-- FamilyHQ — esquema Supabase (Postgres) · multi-hogar seguro
-- Ejecuta este archivo en el SQL Editor de tu proyecto Supabase.
--
-- Modelo de seguridad: UN HOGAR POR CUENTA.
--   · Cada fila lleva household_id = auth.uid() (la cuenta dueña).
--   · RLS aísla: cada usuario solo ve/escribe SU hogar. Nadie ve otros.
--   · Al registrarse un usuario, un trigger siembra su hogar con datos demo.
--   · La clave anónima (anon) no tiene acceso → hay que iniciar sesión.
--
-- ⚠️ Reejecutar este archivo BORRA y recrea las tablas (drop ... cascade).
--    Hazlo solo en un proyecto de desarrollo / sin datos que conservar.
-- ============================================================

-- ---------- Reset ----------
drop table if exists members      cascade;
drop table if exists tasks        cascade;
drop table if exists events       cascade;
drop table if exists rewards      cascade;
drop table if exists badges       cascade;
drop table if exists alerts       cascade;
drop table if exists categories   cascade;
drop table if exists integrations cascade;
drop table if exists households    cascade;

-- ---------- Tablas ----------
-- household_id por defecto = auth.uid() (la cuenta autenticada que inserta).
-- PK compuesta (household_id, id): los ids ('t1', 'adolfo'…) son únicos POR hogar,
-- así dos hogares pueden tener el mismo id sin colisionar.

create table members (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id        text not null,
  name      text not null,
  initials  text not null,
  color     text not null,
  role      text not null check (role in ('adulto','nino','invitado')),
  age       int,
  sort      int not null default 100,
  created_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table tasks (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id        text not null,
  title     text not null,
  category  text not null,
  points    int  not null default 1,
  assignees text[] not null default '{}',
  done      boolean not null default false,
  date      date not null,
  time      text,
  created_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table events (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id        text not null,
  title     text not null,
  category  text not null,
  date      date not null,
  time      text,
  all_day   boolean not null default false,
  assignees text[] not null default '{}',
  detail    text,
  created_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table rewards (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id     text not null,
  label  text not null,
  detail text not null,
  emoji  text not null,
  cost   int  not null,
  primary key (household_id, id)
);

create table badges (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id        text not null,
  label     text not null,
  emoji     text not null,
  gradient  text[] not null,
  threshold int not null default 0,   -- puntos para desbloquearla (ponderación)
  sort      int not null default 100,
  primary key (household_id, id)
);

-- Categorías editables por hogar; cada una otorga 'points' a sus tareas.
create table categories (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id     text not null,
  label  text not null,
  color  text not null,
  points int not null default 1,
  sort   int not null default 100,
  primary key (household_id, id)
);

create table alerts (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id     text not null,
  title  text not null,
  detail text not null,
  primary key (household_id, id)
);

create table integrations (
  household_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id        text not null,             -- p.ej. 'telegram'
  connected boolean not null default false,
  bot_token text not null default '',
  chat_id   text not null default '',
  notify    jsonb not null default '{}'::jsonb,
  primary key (household_id, id)
);

-- Un hogar por cuenta: id = auth.uid() (la cuenta dueña). Guarda el nombre de la familia.
create table households (
  id    uuid primary key references auth.users(id) on delete cascade,
  name  text not null default 'Mi familia',
  created_at timestamptz not null default now()
);

alter table households enable row level security;
drop policy if exists "household_own" on households;
create policy "household_own" on households
  for all to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------- RLS ----------
-- Cada usuario autenticado solo accede a las filas de SU hogar (household_id = auth.uid()).
do $$
declare t text;
begin
  foreach t in array array['members','tasks','events','rewards','badges','categories','alerts','integrations']
  loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "familyhq_auth" on %I;', t);
    execute format('drop policy if exists "familyhq_all"  on %I;', t);
    execute format($f$
      create policy "familyhq_own" on %I
        for all to authenticated
        using (household_id = auth.uid())
        with check (household_id = auth.uid());
    $f$, t);
  end loop;
end $$;

-- ---------- Siembra por hogar ----------
-- Rellena un hogar (hid) con su nombre de familia, el perfil del dueño y datos demo.
-- Idempotente (on conflict do nothing).
create or replace function public.seed_household(hid uuid, owner_name text, fam_name text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  oname text := coalesce(nullif(trim(owner_name), ''), 'Yo');
begin
  insert into households (id, name)
    values (hid, coalesce(nullif(trim(fam_name), ''), 'Mi familia'))
  on conflict do nothing;

  -- Perfil del adulto que registró la cuenta (sort 0 → aparece primero).
  insert into members (household_id, id, name, initials, color, role, age, sort) values
    (hid, hid::text, oname, upper(left(oname, 2)), '#7C5CFF', 'adulto', null, 0)
  on conflict do nothing;

  insert into categories (household_id, id, label, color, points, sort) values
    (hid,'colegio',   'Colegio',    '#F4A23B', 2, 1),
    (hid,'salud',     'Salud',      '#FF5A5A', 2, 2),
    (hid,'hogar',     'Hogar',      '#2DD4A7', 2, 3),
    (hid,'cumpleanos','Cumpleaños', '#E879F9', 1, 4),
    (hid,'actividad', 'Actividad',  '#4C8DFF', 1, 5)
  on conflict do nothing;

  insert into rewards (household_id, id, label, detail, emoji, cost) values
    (hid,'r1','Noche de peli','Eliges la película del viernes','🎬',50),
    (hid,'r2','Elegir la cena','Tú decides el menú','🍕',30)
  on conflict do nothing;

  insert into badges (household_id, id, label, emoji, gradient, threshold, sort) values
    (hid,'b1','Primeros 10',   '🔥','{#F4A23B,#FF5C8A}', 10,  1),
    (hid,'b2','Racha 25',      '⭐','{#2DD4A7,#4C8DFF}', 25,  2),
    (hid,'b3','Medio centenar','📚','{#B57BFF,#7C5CFF}', 50,  3),
    (hid,'b4','100 puntos',    '💯','{#FF8A5C,#C44FD0}', 100, 4)
  on conflict do nothing;

  insert into integrations (household_id, id, connected, bot_token, chat_id, notify) values
    (hid,'telegram', false, '', '',
     '{"events":true,"tasks":true,"overdue":true,"dailySummary":true,"weeklySummary":false}'::jsonb)
  on conflict do nothing;
end $$;

-- Trigger: al crearse un usuario en auth.users, siembra su hogar.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.seed_household(
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'family_name', 'Mi familia')
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
