-- Recibos históricos en 0, vacíos o repetidos se conservan y se marcan para revisión.
alter table public.oficina_abonos
  add column if not exists requiere_revision boolean not null default false;
