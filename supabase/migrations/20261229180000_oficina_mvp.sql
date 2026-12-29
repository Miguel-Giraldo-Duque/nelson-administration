-- Oficina al día MVP: tablas, vistas de saldo y funciones de recibo.
-- Escrituras de plata: oficina_registrar_abono / oficina_anular_abono.
-- El cliente no asigna números de recibo.

create table if not exists public.oficina_clientes (
    id uuid primary key default gen_random_uuid(),
    nombre text not null,
    cedula text not null,
    telefono text,
    correo text,
    direccion text,
    barrio text,
    created_at timestamptz not null default now()
);

create table if not exists public.oficina_procesos (
    id uuid primary key default gen_random_uuid(),
    cliente_id uuid not null references public.oficina_clientes(id),
    carpeta integer,
    numero text not null,
    clase text,
    valor numeric not null default 0,
    estado_caso text not null default 'ACTIVO'
        check (estado_caso in ('ACTIVO', 'CANCELADO', 'ANULADO')),
    motivo_cierre text,
    radicado text,
    juzgado text,
    referido text,
    comision numeric not null default 0,
    cuota numeric,
    cadencia text,
    proximo_abono date,
    dias_aviso integer,
    cuotas_pendientes integer,
    created_at timestamptz not null default now()
);

create table if not exists public.oficina_abonos (
    id uuid primary key default gen_random_uuid(),
    proceso_id uuid not null references public.oficina_procesos(id),
    fecha date not null default current_date,
    valor numeric not null,
    numero_recibo text not null,
    estado text not null default 'valido' check (estado in ('valido', 'anulado')),
    motivo_anulacion text,
    reemplaza_recibo text,
    created_at timestamptz not null default now()
);

create table if not exists public.oficina_recibos (
    id uuid primary key default gen_random_uuid(),
    abono_id uuid not null references public.oficina_abonos(id),
    numero text not null unique,
    texto text,
    fecha timestamptz not null default now()
);

create table if not exists public.oficina_agenda (
    id uuid primary key default gen_random_uuid(),
    proceso_id uuid not null references public.oficina_procesos(id),
    titulo text not null,
    fecha date not null,
    hora time not null,
    duracion_min integer not null default 60,
    lugar text,
    aviso_tres_dias boolean not null default true,
    avisado boolean not null default false
);

create table if not exists public.oficina_papeles (
    id uuid primary key default gen_random_uuid(),
    proceso_id uuid not null references public.oficina_procesos(id),
    tipo text not null check (tipo in ('poder', 'certificado', 'plano', 'pruebas')),
    estado text not null default 'falta' check (estado in ('falta', 'recibido', 'archivo')),
    unique (proceso_id, tipo)
);

create table if not exists public.oficina_consecutivos (
    id integer primary key default 1 check (id = 1),
    carpeta integer not null default 1,
    ultimo_proceso text not null default '2026-000',
    ultimo_recibo text not null default 'R-0'
);

insert into public.oficina_consecutivos (id, carpeta, ultimo_proceso, ultimo_recibo)
values (1, 112, '2026-014', 'R-204')
on conflict (id) do nothing;

create or replace view public.oficina_saldos
    with (security_invoker = on) as
select
    p.id as proceso_id,
    p.numero,
    p.valor,
    coalesce(sum(a.valor) filter (where a.estado = 'valido'), 0) as pagado,
    p.valor - coalesce(sum(a.valor) filter (where a.estado = 'valido'), 0) as saldo,
    p.estado_caso
from public.oficina_procesos p
left join public.oficina_abonos a on a.proceso_id = p.id
group by p.id;

create or replace function public.oficina_siguiente_recibo()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
    n integer;
    candidato text;
begin
    select coalesce(max((regexp_match(numero, '(\d+)'))[1]::int), 0)
      into n
      from public.oficina_recibos;
    n := n + 1;
    candidato := 'R-' || n;
    while exists (select 1 from public.oficina_recibos where numero = candidato)
       or exists (select 1 from public.oficina_abonos where numero_recibo = candidato)
    loop
        n := n + 1;
        candidato := 'R-' || n;
    end loop;
    update public.oficina_consecutivos set ultimo_recibo = candidato where id = 1;
    return candidato;
end;
$$;

create or replace function public.oficina_registrar_abono(
    p_proceso_id uuid,
    p_valor numeric,
    p_reemplaza text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_saldo numeric;
    v_numero text;
    v_abono_id uuid;
begin
    if p_valor is null or p_valor <= 0 then
        raise exception 'valor de abono inválido';
    end if;
    select saldo into v_saldo from public.oficina_saldos where proceso_id = p_proceso_id;
    if v_saldo is null then
        raise exception 'proceso no encontrado';
    end if;
    if p_valor > v_saldo then
        raise exception 'el abono supera el saldo';
    end if;
    v_numero := public.oficina_siguiente_recibo();
    insert into public.oficina_abonos (proceso_id, valor, numero_recibo, reemplaza_recibo)
    values (p_proceso_id, p_valor, v_numero, p_reemplaza)
    returning id into v_abono_id;
    insert into public.oficina_recibos (abono_id, numero)
    values (v_abono_id, v_numero);
    return jsonb_build_object('abono_id', v_abono_id, 'numero', v_numero);
end;
$$;

create or replace function public.oficina_anular_abono(
    p_abono_id uuid,
    p_motivo text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    update public.oficina_abonos
       set estado = 'anulado', motivo_anulacion = p_motivo
     where id = p_abono_id and estado = 'valido';
    if not found then
        raise exception 'abono no encontrado o ya anulado';
    end if;
end;
$$;

alter table public.oficina_clientes enable row level security;
alter table public.oficina_procesos enable row level security;
alter table public.oficina_abonos enable row level security;
alter table public.oficina_recibos enable row level security;
alter table public.oficina_agenda enable row level security;
alter table public.oficina_papeles enable row level security;
alter table public.oficina_consecutivos enable row level security;

drop policy if exists oficina_clientes_select on public.oficina_clientes;
create policy oficina_clientes_select on public.oficina_clientes
    for select to authenticated using (true);
drop policy if exists oficina_clientes_write on public.oficina_clientes;
create policy oficina_clientes_write on public.oficina_clientes
    for all to authenticated
    using (true)
    with check (true);

drop policy if exists oficina_procesos_select on public.oficina_procesos;
create policy oficina_procesos_select on public.oficina_procesos
    for select to authenticated using (true);
drop policy if exists oficina_procesos_write on public.oficina_procesos;
create policy oficina_procesos_write on public.oficina_procesos
    for all to authenticated
    using (true)
    with check (true);

drop policy if exists oficina_abonos_select on public.oficina_abonos;
create policy oficina_abonos_select on public.oficina_abonos
    for select to authenticated using (true);

drop policy if exists oficina_recibos_select on public.oficina_recibos;
create policy oficina_recibos_select on public.oficina_recibos
    for select to authenticated using (true);

drop policy if exists oficina_agenda_all on public.oficina_agenda;
create policy oficina_agenda_all on public.oficina_agenda
    for all to authenticated
    using (true)
    with check (true);

drop policy if exists oficina_papeles_all on public.oficina_papeles;
create policy oficina_papeles_all on public.oficina_papeles
    for all to authenticated
    using (true)
    with check (true);

drop policy if exists oficina_consecutivos_select on public.oficina_consecutivos;
create policy oficina_consecutivos_select on public.oficina_consecutivos
    for select to authenticated using (true);

grant all on table public.oficina_clientes to authenticated, service_role;
grant all on table public.oficina_procesos to authenticated, service_role;
grant select on table public.oficina_abonos to authenticated;
grant all on table public.oficina_abonos to service_role;
grant select on table public.oficina_recibos to authenticated;
grant all on table public.oficina_recibos to service_role;
grant all on table public.oficina_agenda to authenticated, service_role;
grant all on table public.oficina_papeles to authenticated, service_role;
grant select on table public.oficina_consecutivos to authenticated;
grant all on table public.oficina_consecutivos to service_role;
grant select on table public.oficina_saldos to authenticated, service_role;

grant execute on function public.oficina_siguiente_recibo() to authenticated, service_role;
grant execute on function public.oficina_registrar_abono(uuid, numeric, text) to authenticated, service_role;
grant execute on function public.oficina_anular_abono(uuid, text) to authenticated, service_role;

revoke insert, update, delete on table public.oficina_abonos from authenticated;
revoke insert, update, delete on table public.oficina_recibos from authenticated;
revoke execute on function public.oficina_siguiente_recibo() from public, anon;
revoke execute on function public.oficina_registrar_abono(uuid, numeric, text) from public, anon;
revoke execute on function public.oficina_anular_abono(uuid, text) from public, anon;
