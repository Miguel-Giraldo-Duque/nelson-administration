-- Text ids (sample/excel keys), caja sheet, and money functions with fecha.
-- Recibos históricos pueden repetir número; los nuevos no reutilizan.

drop view if exists public.oficina_saldos;

alter table if exists public.oficina_recibos drop constraint if exists oficina_recibos_numero_key;

do $$
declare
  tbl text;
  col text;
begin
  -- Drop FKs so we can change uuid → text.
  perform 1;
end $$;

alter table public.oficina_abonos drop constraint if exists oficina_abonos_proceso_id_fkey;
alter table public.oficina_recibos drop constraint if exists oficina_recibos_abono_id_fkey;
alter table public.oficina_agenda drop constraint if exists oficina_agenda_proceso_id_fkey;
alter table public.oficina_papeles drop constraint if exists oficina_papeles_proceso_id_fkey;
alter table public.oficina_procesos drop constraint if exists oficina_procesos_cliente_id_fkey;

alter table public.oficina_clientes alter column id type text using id::text;
alter table public.oficina_procesos alter column id type text using id::text;
alter table public.oficina_procesos alter column cliente_id type text using cliente_id::text;
alter table public.oficina_abonos alter column id type text using id::text;
alter table public.oficina_abonos alter column proceso_id type text using proceso_id::text;
alter table public.oficina_recibos alter column id type text using id::text;
alter table public.oficina_recibos alter column abono_id type text using abono_id::text;
alter table public.oficina_agenda alter column id type text using id::text;
alter table public.oficina_agenda alter column proceso_id type text using proceso_id::text;
alter table public.oficina_papeles alter column id type text using id::text;
alter table public.oficina_papeles alter column proceso_id type text using proceso_id::text;

alter table public.oficina_procesos
  add constraint oficina_procesos_cliente_id_fkey
  foreign key (cliente_id) references public.oficina_clientes(id);
alter table public.oficina_abonos
  add constraint oficina_abonos_proceso_id_fkey
  foreign key (proceso_id) references public.oficina_procesos(id);
alter table public.oficina_recibos
  add constraint oficina_recibos_abono_id_fkey
  foreign key (abono_id) references public.oficina_abonos(id);
alter table public.oficina_agenda
  add constraint oficina_agenda_proceso_id_fkey
  foreign key (proceso_id) references public.oficina_procesos(id);
alter table public.oficina_papeles
  add constraint oficina_papeles_proceso_id_fkey
  foreign key (proceso_id) references public.oficina_procesos(id);

alter table public.oficina_clientes alter column id drop default;
alter table public.oficina_procesos alter column id drop default;
alter table public.oficina_abonos alter column id drop default;
alter table public.oficina_recibos alter column id drop default;
alter table public.oficina_agenda alter column id drop default;
alter table public.oficina_papeles alter column id drop default;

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

create table if not exists public.oficina_caja_abonos (
    id text primary key,
    fecha date,
    valor numeric not null,
    estado text not null default 'valido' check (estado in ('valido', 'anulado'))
);

grant all on table public.oficina_caja_abonos to authenticated, service_role;
alter table public.oficina_caja_abonos enable row level security;
drop policy if exists oficina_caja_abonos_all on public.oficina_caja_abonos;
create policy oficina_caja_abonos_all on public.oficina_caja_abonos
    for all to authenticated using (true) with check (true);

drop function if exists public.oficina_registrar_abono(uuid, numeric, text);
drop function if exists public.oficina_anular_abono(uuid, text);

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
    p_proceso_id text,
    p_valor numeric,
    p_reemplaza text default null,
    p_fecha date default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_saldo numeric;
    v_numero text;
    v_abono_id text;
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
    v_abono_id := 'ab-' || replace(gen_random_uuid()::text, '-', '');
    insert into public.oficina_abonos (
        id, proceso_id, fecha, valor, numero_recibo, reemplaza_recibo
    ) values (
        v_abono_id, p_proceso_id, coalesce(p_fecha, current_date), p_valor, v_numero, p_reemplaza
    );
    insert into public.oficina_recibos (id, abono_id, numero)
    values ('rec-' || v_abono_id, v_abono_id, v_numero);
    return jsonb_build_object('abono_id', v_abono_id, 'numero', v_numero);
end;
$$;

create or replace function public.oficina_anular_abono(
    p_abono_id text,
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
    update public.oficina_caja_abonos
       set estado = 'anulado'
     where id = 'caja-' || p_abono_id;
end;
$$;

grant execute on function public.oficina_siguiente_recibo() to authenticated, service_role;
grant execute on function public.oficina_registrar_abono(text, numeric, text, date) to authenticated, service_role;
grant execute on function public.oficina_anular_abono(text, text) to authenticated, service_role;
revoke execute on function public.oficina_registrar_abono(text, numeric, text, date) from public, anon;
revoke execute on function public.oficina_anular_abono(text, text) from public, anon;
