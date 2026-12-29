/**
 * Postgres helpers for Oficina (vite middleware). Money writes go through
 * oficina_registrar_abono / oficina_anular_abono / oficina_siguiente_recibo.
 */
import pg from "pg";

const OFICINA_HOY = "2026-12-29";

type Abono = {
  id: string;
  valor: number;
  estado: "valido" | "anulado";
  numeroRecibo: string;
  reemplazaRecibo?: string | null;
  motivoAnulacion?: string;
  fecha?: string;
  procesoId?: string;
  requiereRevision?: boolean;
};

type OficinaStoreSnapshot = {
  clientes: Array<{
    id: string;
    nombre: string;
    cedula: string;
    telefono?: string;
    correo?: string;
    direccion?: string;
    barrio?: string;
    procesos: string[];
  }>;
  procesos: Array<{
    id: string;
    numero: string;
    valor: number;
    estadoCaso: string;
    cerrado?: boolean;
    clienteId: string;
    carpeta?: number | null;
    clase?: string;
    cuota?: number;
    cadencia?: string;
    cuotasPendientes?: number;
    motivoCierre?: string | null;
    radicado?: string | null;
    juzgado?: string | null;
    referido?: string | null;
    comision?: number;
    papeles?: Array<{ tipo: string; estado: string }>;
    abonos: Abono[];
  }>;
  agenda: Array<{
    id: string;
    procesoId: string;
    titulo: string;
    fecha: string;
    hora: string;
    duracionMin: number;
    lugar: string;
    avisoTresDias: boolean;
    avisado: boolean;
  }>;
  consecutivos: {
    carpeta: number;
    ultimoProceso: string;
    ultimoRecibo: string;
  };
  cajaAbonos?: Array<{
    fecha?: string | null;
    valor: number;
    estado: "valido" | "anulado";
  }>;
};

const connectionString =
  process.env.OFICINA_DATABASE_URL ??
  "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

let pool: pg.Pool | null = null;

function getPool(): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({
      connectionString,
      connectionTimeoutMillis: 1500,
      max: 4,
    });
  }
  return pool;
}

export async function oficinaPgHealth(): Promise<boolean> {
  try {
    await getPool().query("select 1 from public.oficina_consecutivos limit 1");
    return true;
  } catch {
    return false;
  }
}

function num(v: unknown): number {
  if (v == null) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

function isoDate(v: unknown): string | undefined {
  if (v == null) return undefined;
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  const s = String(v);
  return s.slice(0, 10);
}

function horaText(v: unknown): string {
  if (v == null) return "09:00";
  if (v instanceof Date) {
    const h = String(v.getUTCHours()).padStart(2, "0");
    const m = String(v.getUTCMinutes()).padStart(2, "0");
    return `${h}:${m}`;
  }
  const s = String(v);
  return s.slice(0, 5);
}

export async function readOficinaSnapshot(): Promise<OficinaStoreSnapshot | null> {
  const db = getPool();
  const clientesRes = await db.query(`select * from public.oficina_clientes`);
  if (clientesRes.rowCount === 0) return null;

  const [procesosRes, abonosRes, papelesRes, agendaRes, consRes, cajaRes] =
    await Promise.all([
      db.query(`select * from public.oficina_procesos`),
      db.query(`select * from public.oficina_abonos`),
      db.query(`select * from public.oficina_papeles`),
      db.query(`select * from public.oficina_agenda`),
      db.query(`select * from public.oficina_consecutivos where id = 1`),
      db.query(
        `select * from public.oficina_caja_abonos order by fecha nulls last`,
      ),
    ]);

  const abonosByProc = new Map<string, typeof abonosRes.rows>();
  for (const a of abonosRes.rows) {
    const list = abonosByProc.get(a.proceso_id) ?? [];
    list.push(a);
    abonosByProc.set(a.proceso_id, list);
  }
  const papelesByProc = new Map<string, typeof papelesRes.rows>();
  for (const p of papelesRes.rows) {
    const list = papelesByProc.get(p.proceso_id) ?? [];
    list.push(p);
    papelesByProc.set(p.proceso_id, list);
  }

  const clientes = clientesRes.rows.map((c) => ({
    id: String(c.id),
    nombre: c.nombre,
    cedula: c.cedula,
    telefono: c.telefono ?? "",
    correo: c.correo ?? undefined,
    direccion: c.direccion ?? undefined,
    barrio: c.barrio ?? undefined,
    procesos: procesosRes.rows
      .filter((p) => p.cliente_id === c.id)
      .map((p) => String(p.id)),
  }));

  const procesos = procesosRes.rows.map((p) => ({
    id: String(p.id),
    numero: p.numero,
    valor: num(p.valor),
    estadoCaso: p.estado_caso,
    cerrado: p.estado_caso !== "ACTIVO",
    clienteId: String(p.cliente_id),
    carpeta: p.carpeta == null ? null : Number(p.carpeta),
    clase: p.clase ?? undefined,
    cuota: p.cuota == null ? undefined : num(p.cuota),
    cadencia: p.cadencia ?? undefined,
    cuotasPendientes:
      p.cuotas_pendientes == null ? undefined : Number(p.cuotas_pendientes),
    motivoCierre: p.motivo_cierre ?? null,
    radicado: p.radicado ?? null,
    juzgado: p.juzgado ?? null,
    referido: p.referido ?? null,
    comision: num(p.comision),
    papeles: (papelesByProc.get(p.id) ?? []).map((x) => ({
      tipo: x.tipo,
      estado: x.estado,
    })),
    abonos: (abonosByProc.get(p.id) ?? []).map((a) => ({
      id: String(a.id),
      valor: num(a.valor),
      estado: a.estado,
      numeroRecibo: a.numero_recibo,
      reemplazaRecibo: a.reemplaza_recibo ?? null,
      motivoAnulacion: a.motivo_anulacion ?? undefined,
      fecha: isoDate(a.fecha),
      procesoId: String(a.proceso_id),
      requiereRevision: Boolean(a.requiere_revision),
    })),
  }));

  const cons = consRes.rows[0];
  const cajaAbonos = cajaRes.rows.map((a) => ({
    fecha: isoDate(a.fecha) ?? null,
    valor: num(a.valor),
    estado: a.estado,
  }));

  return {
    clientes,
    procesos,
    agenda: agendaRes.rows.map((c) => ({
      id: String(c.id),
      procesoId: String(c.proceso_id),
      titulo: c.titulo,
      fecha: isoDate(c.fecha) ?? "",
      hora: horaText(c.hora),
      duracionMin: Number(c.duracion_min) || 60,
      lugar: c.lugar ?? "",
      avisoTresDias: Boolean(c.aviso_tres_dias),
      avisado: Boolean(c.avisado),
    })),
    consecutivos: {
      carpeta: cons ? Number(cons.carpeta) : 1,
      ultimoProceso: cons?.ultimo_proceso ?? "2026-000",
      ultimoRecibo: cons?.ultimo_recibo ?? "R-0",
    },
    cajaAbonos: cajaAbonos.length ? cajaAbonos : undefined,
  };
}

export async function writeOficinaSnapshot(
  snap: OficinaStoreSnapshot,
): Promise<void> {
  const db = getPool();
  const client = await db.connect();
  try {
    await client.query("begin");
    await client.query(`
      truncate table
        public.oficina_recibos,
        public.oficina_abonos,
        public.oficina_papeles,
        public.oficina_agenda,
        public.oficina_caja_abonos,
        public.oficina_procesos,
        public.oficina_clientes
      restart identity cascade
    `);

    for (const c of snap.clientes) {
      await client.query(
        `insert into public.oficina_clientes
          (id, nombre, cedula, telefono, correo, direccion, barrio)
         values ($1,$2,$3,$4,$5,$6,$7)`,
        [
          c.id,
          c.nombre,
          c.cedula,
          c.telefono ?? null,
          c.correo ?? null,
          c.direccion ?? null,
          c.barrio ?? null,
        ],
      );
    }

    for (const p of snap.procesos) {
      await client.query(
        `insert into public.oficina_procesos
          (id, cliente_id, carpeta, numero, clase, valor, estado_caso,
           motivo_cierre, radicado, juzgado, referido, comision, cuota,
           cadencia, cuotas_pendientes)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        [
          p.id,
          p.clienteId,
          p.carpeta ?? null,
          p.numero,
          p.clase ?? null,
          p.valor,
          p.estadoCaso,
          p.motivoCierre ?? null,
          p.radicado ?? null,
          p.juzgado ?? null,
          p.referido ?? null,
          p.comision ?? 0,
          p.cuota ?? null,
          p.cadencia ?? null,
          p.cuotasPendientes ?? null,
        ],
      );
      for (const a of p.abonos) {
        await client.query(
          `insert into public.oficina_abonos
            (id, proceso_id, fecha, valor, numero_recibo, estado,
             motivo_anulacion, reemplaza_recibo, requiere_revision)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            a.id,
            p.id,
            a.fecha ?? OFICINA_HOY,
            a.valor,
            a.numeroRecibo,
            a.estado,
            a.motivoAnulacion ?? null,
            a.reemplazaRecibo ?? null,
            Boolean(a.requiereRevision),
          ],
        );
        if (a.numeroRecibo) {
          await client.query(
            `insert into public.oficina_recibos (id, abono_id, numero)
             values ($1,$2,$3)`,
            [`rec-${a.id}`, a.id, a.numeroRecibo],
          );
        }
      }
      for (const papel of p.papeles ?? []) {
        await client.query(
          `insert into public.oficina_papeles (id, proceso_id, tipo, estado)
           values ($1,$2,$3,$4)
           on conflict (proceso_id, tipo) do update set estado = excluded.estado`,
          [`${p.id}-${papel.tipo}`, p.id, papel.tipo, papel.estado],
        );
      }
    }

    for (const c of snap.agenda) {
      await client.query(
        `insert into public.oficina_agenda
          (id, proceso_id, titulo, fecha, hora, duracion_min, lugar,
           aviso_tres_dias, avisado)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          c.id,
          c.procesoId,
          c.titulo,
          c.fecha,
          c.hora,
          c.duracionMin,
          c.lugar,
          c.avisoTresDias,
          c.avisado,
        ],
      );
    }

    if (snap.cajaAbonos) {
      let i = 0;
      for (const a of snap.cajaAbonos) {
        i += 1;
        await client.query(
          `insert into public.oficina_caja_abonos (id, fecha, valor, estado)
           values ($1,$2,$3,$4)`,
          [`caja-${i}`, a.fecha ?? null, a.valor, a.estado],
        );
      }
    }

    await client.query(
      `insert into public.oficina_consecutivos (id, carpeta, ultimo_proceso, ultimo_recibo)
       values (1, $1, $2, $3)
       on conflict (id) do update set
         carpeta = excluded.carpeta,
         ultimo_proceso = excluded.ultimo_proceso,
         ultimo_recibo = excluded.ultimo_recibo`,
      [
        snap.consecutivos.carpeta,
        snap.consecutivos.ultimoProceso,
        snap.consecutivos.ultimoRecibo,
      ],
    );

    await client.query("commit");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
  }
}

export async function registrarAbonoPg(input: {
  procesoId: string;
  valor: number;
  reemplazaRecibo?: string | null;
}): Promise<{
  abonoId: string;
  numero: string;
  snapshot: OficinaStoreSnapshot;
}> {
  const db = getPool();
  const r = await db.query(
    `select public.oficina_registrar_abono($1, $2, $3, $4) as j`,
    [input.procesoId, input.valor, input.reemplazaRecibo ?? null, OFICINA_HOY],
  );
  const j = r.rows[0].j as { abono_id: string; numero: string };
  const cajaCount = await db.query(
    `select count(*)::int as n from public.oficina_caja_abonos`,
  );
  if ((cajaCount.rows[0]?.n ?? 0) > 0) {
    await db.query(
      `insert into public.oficina_caja_abonos (id, fecha, valor, estado)
       values ($1,$2,$3,'valido')`,
      [`caja-${j.abono_id}`, OFICINA_HOY, input.valor],
    );
  }
  const snapshot = await readOficinaSnapshot();
  if (!snapshot) throw new Error("snapshot vacío tras registrar abono");
  return { abonoId: String(j.abono_id), numero: j.numero, snapshot };
}

export async function anularAbonoPg(input: {
  abonoId: string;
  motivo: string;
}): Promise<OficinaStoreSnapshot> {
  const db = getPool();
  await db.query(`select public.oficina_anular_abono($1, $2)`, [
    input.abonoId,
    input.motivo,
  ]);
  const snapshot = await readOficinaSnapshot();
  if (!snapshot) throw new Error("snapshot vacío tras anular");
  return snapshot;
}
