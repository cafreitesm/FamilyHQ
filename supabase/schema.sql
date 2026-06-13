-- ============================================================
-- FamilyHQ — esquema Supabase (Postgres)
-- Ejecuta este archivo en el SQL Editor de tu proyecto Supabase.
-- Incluye seed con la familia y datos del diseño.
-- ============================================================

-- ---------- Tablas ----------
create table if not exists members (
  id        text primary key,
  name      text not null,
  initials  text not null,
  color     text not null,
  role      text not null check (role in ('adulto','nino','invitado')),
  age       int,
  sort      int not null default 100,
  created_at timestamptz not null default now()
);

create table if not exists tasks (
  id        text primary key,
  title     text not null,
  category  text not null,
  points    int  not null default 1,
  assignees text[] not null default '{}',
  done      boolean not null default false,
  date      date not null,
  time      text,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id        text primary key,
  title     text not null,
  category  text not null,
  date      date not null,
  time      text,
  all_day   boolean not null default false,
  assignees text[] not null default '{}',
  detail    text,
  created_at timestamptz not null default now()
);

create table if not exists rewards (
  id     text primary key,
  label  text not null,
  detail text not null,
  emoji  text not null,
  cost   int  not null
);

create table if not exists badges (
  id       text primary key,
  label    text not null,
  emoji    text not null,
  gradient text[] not null,
  earned   boolean not null default false,
  sort     int not null default 100
);

create table if not exists alerts (
  id     text primary key,
  title  text not null,
  detail text not null
);

create table if not exists integrations (
  id        text primary key,             -- p.ej. 'telegram'
  connected boolean not null default false,
  bot_token text not null default '',
  chat_id   text not null default '',
  notify    jsonb not null default '{}'::jsonb
);

-- ---------- RLS ----------
-- Un solo hogar con login: solo usuarios AUTENTICADOS pueden leer/escribir.
-- La clave anónima (anon) no tiene acceso → hay que iniciar sesión.
-- Crea los usuarios del hogar en Authentication → Users del panel de Supabase.
-- ⚠️ Para multi-hogar, añade una columna household_id y restringe por auth.uid().
do $$
declare t text;
begin
  foreach t in array array['members','tasks','events','rewards','badges','alerts','integrations']
  loop
    execute format('alter table %I enable row level security;', t);
    execute format('drop policy if exists "familyhq_all" on %I;', t);
    execute format(
      'create policy "familyhq_auth" on %I for all to authenticated using (true) with check (true);', t);
  end loop;
end $$;

-- ---------- Seed ----------
insert into members (id, name, initials, color, role, age, sort) values
  ('adolfo',     'Adolfo',     'Ad', '#4C8DFF', 'adulto', null, 1),
  ('karina',     'Karina',     'Ka', '#FF5C8A', 'adulto', null, 2),
  ('antonella',  'Antonella',  'An', '#B57BFF', 'nino',   9,    3),
  ('alessandro', 'Alessandro', 'Al', '#2DD4A7', 'nino',   7,    4)
on conflict (id) do nothing;

insert into tasks (id, title, category, points, assignees, done, date, time) values
  ('t1','Limpiar cocina','hogar',4,'{karina}',false,'2025-06-13','18:00'),
  ('t2','Poner la lavadora','hogar',2,'{adolfo}',false,'2025-06-13',null),
  ('t3','Hacer los deberes','colegio',2,'{antonella}',false,'2025-06-13','17:00'),
  ('t4','Ordenar habitación','hogar',1,'{alessandro}',false,'2025-06-13',null),
  ('t5','Sacar la basura','hogar',1,'{adolfo}',false,'2025-06-13','20:00'),
  ('t6','Preparar desayuno','hogar',3,'{karina}',true,'2025-06-13','08:00'),
  ('t7','Pasear al perro','hogar',2,'{alessandro}',true,'2025-06-13','09:00'),
  ('t8','Tender la ropa','hogar',2,'{adolfo}',true,'2025-06-13',null)
on conflict (id) do nothing;

insert into events (id, title, category, date, time, all_day, assignees, detail) values
  ('e1','Cole — entrada','colegio','2025-06-13','08:00',false,'{antonella,alessandro}','Colegio · School'),
  ('e2','Reunión de trabajo','actividad','2025-06-13','09:30',false,'{adolfo}','09:30–10:30'),
  ('e3','Comida en familia','hogar','2025-06-13','13:00',false,'{adolfo,karina,antonella,alessandro}','Hogar · Todos'),
  ('e4','Pediatra — Antonella','salud','2025-06-13','16:30',false,'{antonella,karina}','Salud · Centro médico'),
  ('e5','Fútbol — Alessandro','actividad','2025-06-13','18:00',false,'{alessandro}','Actividad · Polideportivo'),
  ('e6','Cumpleaños de la abuela','cumpleanos','2025-06-14','17:00',false,'{}','Cumpleaños'),
  ('e7','Dentista — Adolfo','salud','2025-06-16','09:00',false,'{adolfo}','Salud'),
  ('e8','Excursión del colegio','colegio','2025-06-18',null,true,'{antonella,alessandro}','Todo el día')
on conflict (id) do nothing;

insert into rewards (id, label, detail, emoji, cost) values
  ('r1','Noche de peli','Eliges la película del viernes','🎬',50),
  ('r2','Elegir la cena','Tú decides el menú','🍕',30)
on conflict (id) do nothing;

insert into badges (id, label, emoji, gradient, earned, sort) values
  ('b1','Racha 7 días','🔥','{#F4A23B,#FF5C8A}',true,1),
  ('b2','Madrugadora','⭐','{#2DD4A7,#4C8DFF}',true,2),
  ('b3','Deberes pro','📚','{#B57BFF,#7C5CFF}',true,3),
  ('b4','Chef junior','👨‍🍳','{#E1E3EB,#E1E3EB}',false,4),
  ('b5','100 puntos','💯','{#E1E3EB,#E1E3EB}',false,5),
  ('b6','Súper ayudante','🦸','{#E1E3EB,#E1E3EB}',false,6)
on conflict (id) do nothing;

insert into alerts (id, title, detail) values
  ('a1','Renovar pasaporte de Antonella','Aviso importante · vence en 5 días')
on conflict (id) do nothing;

insert into integrations (id, connected, bot_token, chat_id, notify) values
  ('telegram', false, '', '',
   '{"events":true,"tasks":true,"overdue":true,"dailySummary":true,"weeklySummary":false}'::jsonb)
on conflict (id) do nothing;
