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
  id       text not null,
  label    text not null,
  emoji    text not null,
  gradient text[] not null,
  earned   boolean not null default false,
  sort     int not null default 100,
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
  foreach t in array array['members','tasks','events','rewards','badges','alerts','integrations']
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

  insert into members (household_id, id, name, initials, color, role, age, sort) values
    (hid,'adolfo',     'Adolfo',     'Ad', '#4C8DFF', 'adulto', null, 1),
    (hid,'karina',     'Karina',     'Ka', '#FF5C8A', 'adulto', null, 2),
    (hid,'antonella',  'Antonella',  'An', '#B57BFF', 'nino',   9,    3),
    (hid,'alessandro', 'Alessandro', 'Al', '#2DD4A7', 'nino',   7,    4)
  on conflict do nothing;

  insert into tasks (household_id, id, title, category, points, assignees, done, date, time) values
    (hid,'t1','Limpiar cocina','hogar',4,'{karina}',false,'2025-06-13','18:00'),
    (hid,'t2','Poner la lavadora','hogar',2,'{adolfo}',false,'2025-06-13',null),
    (hid,'t3','Hacer los deberes','colegio',2,'{antonella}',false,'2025-06-13','17:00'),
    (hid,'t4','Ordenar habitación','hogar',1,'{alessandro}',false,'2025-06-13',null),
    (hid,'t5','Sacar la basura','hogar',1,'{adolfo}',false,'2025-06-13','20:00'),
    (hid,'t6','Preparar desayuno','hogar',3,'{karina}',true,'2025-06-13','08:00'),
    (hid,'t7','Pasear al perro','hogar',2,'{alessandro}',true,'2025-06-13','09:00'),
    (hid,'t8','Tender la ropa','hogar',2,'{adolfo}',true,'2025-06-13',null)
  on conflict do nothing;

  insert into events (household_id, id, title, category, date, time, all_day, assignees, detail) values
    (hid,'e1','Cole — entrada','colegio','2025-06-13','08:00',false,'{antonella,alessandro}','Colegio · School'),
    (hid,'e2','Reunión de trabajo','actividad','2025-06-13','09:30',false,'{adolfo}','09:30–10:30'),
    (hid,'e3','Comida en familia','hogar','2025-06-13','13:00',false,'{adolfo,karina,antonella,alessandro}','Hogar · Todos'),
    (hid,'e4','Pediatra — Antonella','salud','2025-06-13','16:30',false,'{antonella,karina}','Salud · Centro médico'),
    (hid,'e5','Fútbol — Alessandro','actividad','2025-06-13','18:00',false,'{alessandro}','Actividad · Polideportivo'),
    (hid,'e6','Cumpleaños de la abuela','cumpleanos','2025-06-14','17:00',false,'{}','Cumpleaños'),
    (hid,'e7','Dentista — Adolfo','salud','2025-06-16','09:00',false,'{adolfo}','Salud'),
    (hid,'e8','Excursión del colegio','colegio','2025-06-18',null,true,'{antonella,alessandro}','Todo el día')
  on conflict do nothing;

  insert into rewards (household_id, id, label, detail, emoji, cost) values
    (hid,'r1','Noche de peli','Eliges la película del viernes','🎬',50),
    (hid,'r2','Elegir la cena','Tú decides el menú','🍕',30)
  on conflict do nothing;

  insert into badges (household_id, id, label, emoji, gradient, earned, sort) values
    (hid,'b1','Racha 7 días','🔥','{#F4A23B,#FF5C8A}',true,1),
    (hid,'b2','Madrugadora','⭐','{#2DD4A7,#4C8DFF}',true,2),
    (hid,'b3','Deberes pro','📚','{#B57BFF,#7C5CFF}',true,3),
    (hid,'b4','Chef junior','👨‍🍳','{#E1E3EB,#E1E3EB}',false,4),
    (hid,'b5','100 puntos','💯','{#E1E3EB,#E1E3EB}',false,5),
    (hid,'b6','Súper ayudante','🦸','{#E1E3EB,#E1E3EB}',false,6)
  on conflict do nothing;

  insert into alerts (household_id, id, title, detail) values
    (hid,'a1','Renovar pasaporte de Antonella','Aviso importante · vence en 5 días')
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
