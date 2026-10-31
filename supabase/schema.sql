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
drop table if exists shopping_items cascade;
drop table if exists household_users cascade;
drop table if exists households    cascade;

-- ---------- Hogares y membresía ----------
-- Un hogar (familia) puede tener varios usuarios. id del hogar = uid del dueño.
create table households (
  id    uuid primary key references auth.users(id) on delete cascade,
  name  text not null default 'Mi familia',
  created_at timestamptz not null default now()
);

-- Membresía: un usuario pertenece a una familia (PK user_id → una sola).
create table household_users (
  household_id uuid not null references households(id) on delete cascade,
  user_id      uuid not null references auth.users(id) on delete cascade,
  joined_at    timestamptz not null default now(),
  primary key (user_id)
);

-- Familia del usuario actual. security definer: lee household_users saltándose
-- RLS para que las políticas que la usan no entren en recursión.
create or replace function public.current_household() returns uuid
language sql stable security definer set search_path = public as $$
  select household_id from public.household_users where user_id = auth.uid()
$$;
grant execute on function public.current_household() to authenticated;

-- ---------- Tablas ----------
-- household_id por defecto = familia del usuario (current_household()).
-- PK compuesta (household_id, id): los ids ('t1', 'adolfo'…) son únicos POR hogar.

create table members (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id        text not null,
  name      text not null,
  initials  text not null,
  color     text not null,
  role      text not null check (role in ('adulto','nino','invitado')),
  age       int,
  photo     text,
  sort      int not null default 100,
  created_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table tasks (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id        text not null,
  title     text not null,
  category  text not null,
  points    int  not null default 1,
  assignees text[] not null default '{}',
  done      boolean not null default false,
  date      date not null,
  time      text,
  repeat      text,                       -- 'daily' = recurrente diaria
  repeat_days int[] not null default '{}', -- días de la semana que aplica (0=Dom…6=Sáb); vacío = todos
  done_dates  date[] not null default '{}', -- días completados (tareas diarias)
  created_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table events (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id        text not null,
  title     text not null,
  category  text not null,
  date      date not null,
  time      text,
  all_day   boolean not null default false,
  assignees text[] not null default '{}',
  detail    text,
  repeat_days int[] not null default '{}', -- días de la semana recurrentes (0=Dom…6=Sáb)
  created_at timestamptz not null default now(),
  primary key (household_id, id)
);

create table rewards (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id     text not null,
  label  text not null,
  detail text not null,
  emoji  text not null,
  cost   int  not null,
  scope  text not null default 'familia' check (scope in ('familia','miembro')),
  primary key (household_id, id)
);

create table badges (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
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
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id     text not null,
  label  text not null,
  color  text not null,
  points int not null default 1,
  sort   int not null default 100,
  primary key (household_id, id)
);

create table alerts (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id     text not null,
  title  text not null,
  detail text not null,
  primary key (household_id, id)
);

create table integrations (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id        text not null,             -- p.ej. 'telegram'
  connected boolean not null default false,
  bot_token text not null default '',
  chat_id   text not null default '',
  notify    jsonb not null default '{}'::jsonb,
  primary key (household_id, id)
);

create table shopping_items (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id         text not null,
  name       text not null,
  done       boolean not null default false,  -- tachado = fuera de la lista
  times      int not null default 1,          -- veces pedido (para "habituales")
  updated_at timestamptz not null default now(),
  primary key (household_id, id)
);

-- ---------- RLS ----------
-- Cada usuario accede solo a las filas de SU familia (household_id = current_household()).
do $$
declare t text;
begin
  foreach t in array array['members','tasks','events','rewards','badges','categories','alerts','integrations','shopping_items']
  loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "familyhq_auth" on %I;', t);
    execute format('drop policy if exists "familyhq_all"  on %I;', t);
    execute format('drop policy if exists "familyhq_own"  on %I;', t);
    execute format($f$
      create policy "familyhq_household" on %I
        for all to authenticated
        using (household_id = public.current_household())
        with check (household_id = public.current_household());
    $f$, t);
  end loop;
end $$;

-- households: los miembros pueden leer su familia; solo el dueño la edita.
alter table households enable row level security;
drop policy if exists "household_own"  on households;
drop policy if exists "household_read"  on households;
drop policy if exists "household_write" on households;
create policy "household_read"  on households for select to authenticated
  using (id = public.current_household());
create policy "household_write" on households for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- household_users: cada uno ve su membresía; el dueño ve y expulsa a los suyos.
alter table household_users enable row level security;
drop policy if exists "hu_read"   on household_users;
drop policy if exists "hu_delete" on household_users;
create policy "hu_read"   on household_users for select to authenticated
  using (user_id = auth.uid() or household_id = auth.uid());
create policy "hu_delete" on household_users for delete to authenticated
  using (household_id = auth.uid());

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

  -- El dueño es el primer miembro de su propia familia.
  insert into household_users (household_id, user_id) values (hid, hid)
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

  insert into rewards (household_id, id, label, detail, emoji, cost, scope) values
    (hid,'r1','Noche de peli','Eliges la película del viernes','🎬',50,'familia'),
    (hid,'r2','Elegir la cena','Tú decides el menú','🍕',30,'miembro')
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
declare
  fam   uuid;
  uname text := coalesce(nullif(new.raw_user_meta_data->>'full_name', ''), split_part(new.email, '@', 1));
begin
  begin
    fam := nullif(new.raw_user_meta_data->>'family_id', '')::uuid;
  exception when others then
    fam := null;
  end;

  -- Solo se permite el alta con un ID de familia válido (no se crean familias en el registro).
  if fam is null or not exists (select 1 from public.households where id = fam) then
    raise exception 'Necesitas un ID de familia válido para registrarte';
  end if;

  -- UNIRSE a la familia existente: membresía + perfil de miembro (sin datos demo).
  insert into public.household_users (household_id, user_id) values (fam, new.id)
  on conflict do nothing;
  insert into public.members (household_id, id, name, initials, color, role, sort)
    values (fam, new.id::text, uname, upper(left(uname, 2)), '#4C8DFF', 'adulto', 50)
  on conflict do nothing;

  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
