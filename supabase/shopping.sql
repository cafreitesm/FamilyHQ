-- ============================================================
-- FamilyHQ — Lista de la compra (migración incremental, no borra nada)
-- Ejecuta en el SQL Editor de Supabase sobre un proyecto ya creado con schema.sql.
--
-- Cada producto es una fila que se reutiliza: tacharlo lo marca done=true
-- (sale de la lista) y volver a añadirlo lo reactiva y suma times.
-- "Habituales" = los productos tachados con más times.
-- ============================================================

create table if not exists shopping_items (
  household_id uuid not null default public.current_household() references auth.users(id) on delete cascade,
  id         text not null,
  name       text not null,
  done       boolean not null default false,
  times      int not null default 1,
  updated_at timestamptz not null default now(),
  primary key (household_id, id)
);

alter table shopping_items enable row level security;
drop policy if exists "familyhq_household" on shopping_items;
create policy "familyhq_household" on shopping_items
  for all to authenticated
  using (household_id = public.current_household())
  with check (household_id = public.current_household());
