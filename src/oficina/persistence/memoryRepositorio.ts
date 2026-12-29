import { buscarProcesosPorCliente } from "@/oficina/domain/busqueda";
import { filtrarCartera } from "@/oficina/domain/cartera";
import { estadoCasoDesdeCierre } from "@/oficina/domain/estadoCaso";
import type {
  CarteraFila,
  ClienteOficina,
  OficinaStoreSnapshot,
  Papel,
  ProcesoOficina,
} from "@/oficina/domain/models";
import type { RepositorioOficina } from "@/oficina/domain/oficinaRepository";
import { OFICINA_HOY, saldoProceso } from "@/oficina/domain/oficinaRepository";
import { emitirSiguienteRecibo } from "@/oficina/domain/recibos";
import { excelToSnapshot } from "@/oficina/persistence/excelToSnapshot";
import { buildSampleSnapshot } from "@/oficina/persistence/sampleSnapshot";
import {
  cloneSnapshot,
  persistOficinaStore,
} from "@/oficina/persistence/store";

export type CreateMemoryOpts = {
  persistKey?: string;
  modo?: "excel" | "sample";
  excelPath?: string;
  snapshot?: OficinaStoreSnapshot;
  onCommit?: (snap: OficinaStoreSnapshot) => void | Promise<void>;
};

const buckets = new Map<string, OficinaStoreSnapshot>();
let ephemeral = 0;

function clone<T>(v: T): T {
  return structuredClone(v);
}

async function save(
  key: string | undefined,
  snap: OficinaStoreSnapshot,
  onCommit?: (snap: OficinaStoreSnapshot) => void | Promise<void>,
): Promise<void> {
  if (key) {
    buckets.set(key, snap);
    if (typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(key, JSON.stringify(snap));
      } catch {
        /* ignore */
      }
    }
  }
  await onCommit?.(clone(snap));
}

function loadPersisted(key: string): OficinaStoreSnapshot | null {
  if (buckets.has(key)) return buckets.get(key)!;
  if (typeof localStorage !== "undefined") {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw) as OficinaStoreSnapshot;
        buckets.set(key, parsed);
        return parsed;
      }
    } catch {
      /* ignore */
    }
  }
  return null;
}

async function seed(opts: CreateMemoryOpts): Promise<OficinaStoreSnapshot> {
  if (opts.modo === "excel") {
    const { cargarExcel } = await import("@/oficina/domain/excelImport");
    const excelPath = `${opts.excelPath ?? "BASE DE DATOS 2026.xlsm"}`;
    const resolved =
      typeof process !== "undefined" && process.cwd
        ? `${process.cwd()}/${excelPath}`.replace(/\/+/g, "/")
        : excelPath;
    const carga = await cargarExcel(resolved);
    return excelToSnapshot(carga);
  }
  return buildSampleSnapshot();
}

function diasDesde(fecha: string | undefined, hoy: string): number | null {
  if (!fecha) return null;
  const a = Date.parse(fecha);
  const b = Date.parse(hoy);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.floor((b - a) / 86_400_000);
}

function makeRepo(
  snap: OficinaStoreSnapshot,
  persistKey?: string,
  onCommit?: (snap: OficinaStoreSnapshot) => void | Promise<void>,
): RepositorioOficina {
  const commit = () => save(persistKey, snap, onCommit);

  const clienteDe = (proceso: ProcesoOficina): ClienteOficina | undefined =>
    snap.clientes.find((c) => c.id === proceso.clienteId);

  const liveProceso = (id: string): ProcesoOficina => {
    const p = snap.procesos.find((x) => x.id === id);
    if (!p) throw new Error(`proceso no encontrado: ${id}`);
    return p;
  };

  const repo: RepositorioOficina = {
    async getProceso(id) {
      return clone(liveProceso(id));
    },
    async getProcesoByNumero(numero) {
      const p = snap.procesos.find((x) => x.numero === numero);
      if (!p) throw new Error(`proceso no encontrado: ${numero}`);
      return clone(p);
    },
    async listarProcesos() {
      return clone(snap.procesos);
    },
    async listarClientes() {
      return clone(snap.clientes);
    },
    async listarAgenda() {
      return clone(snap.agenda);
    },
    async listarCartera() {
      const filas: CarteraFila[] = [];
      for (const p of filtrarCartera(snap.procesos)) {
        const c = clienteDe(p);
        const validos = p.abonos.filter(
          (a) => a.estado === "valido" && a.fecha,
        );
        validos.sort((a, b) => (a.fecha ?? "").localeCompare(b.fecha ?? ""));
        const ultimo = validos[validos.length - 1];
        filas.push({
          procesoId: p.id,
          numero: p.numero,
          nombre: c?.nombre ?? "",
          telefono: c?.telefono ?? "",
          saldo: saldoProceso(p),
          ultimoAbono: ultimo?.fecha ?? null,
          dias: diasDesde(ultimo?.fecha, OFICINA_HOY),
        });
      }
      return filas;
    },
    async buscarProcesos(termino) {
      return clone(
        buscarProcesosPorCliente(termino, snap.clientes, snap.procesos),
      );
    },
    async cerrarProceso(id, motivo) {
      const p = liveProceso(id);
      p.estadoCaso = estadoCasoDesdeCierre(motivo);
      p.cerrado = true;
      p.motivoCierre = motivo;
      await commit();
    },
    async reactivarProceso(id) {
      const p = liveProceso(id);
      p.estadoCaso = "ACTIVO";
      p.cerrado = false;
      p.motivoCierre = null;
      await commit();
    },
    async agregarAbono(procesoId, abono) {
      const p = liveProceso(procesoId);
      p.abonos.push(abono);
      snap.consecutivos.ultimoRecibo = abono.numeroRecibo;
      if (snap.cajaAbonos) {
        snap.cajaAbonos.push({
          fecha: abono.fecha ?? OFICINA_HOY,
          valor: abono.valor,
          estado: abono.estado,
        });
      }
      await commit();
    },
    async actualizarAbono(abono) {
      for (const p of snap.procesos) {
        const i = p.abonos.findIndex((a) => a.id === abono.id);
        if (i >= 0) {
          p.abonos[i] = abono;
          await commit();
          return;
        }
      }
      throw new Error(`abono no encontrado: ${abono.id}`);
    },
    async asignarNumeroRecibo() {
      const historial = snap.procesos.flatMap((p) =>
        p.abonos.map((a) => a.numeroRecibo),
      );
      const numero = emitirSiguienteRecibo(
        snap.consecutivos.ultimoRecibo,
        historial,
      );
      snap.consecutivos.ultimoRecibo = numero;
      await commit();
      return numero;
    },
    async guardarProceso(proceso, cliente) {
      if (cliente && !snap.clientes.find((c) => c.id === cliente.id)) {
        snap.clientes.push(cliente);
      }
      const existing = snap.procesos.findIndex((p) => p.id === proceso.id);
      if (existing >= 0) snap.procesos[existing] = proceso;
      else snap.procesos.push(proceso);
      const c = snap.clientes.find((x) => x.id === proceso.clienteId);
      if (c && !c.procesos.includes(proceso.id)) c.procesos.push(proceso.id);
      snap.consecutivos.ultimoProceso = proceso.numero;
      snap.consecutivos.carpeta = Math.max(
        snap.consecutivos.carpeta,
        (proceso.carpeta ?? 0) + 1,
      );
      await commit();
    },
    async guardarCita(cita) {
      const i = snap.agenda.findIndex((x) => x.id === cita.id);
      if (i >= 0) snap.agenda[i] = cita;
      else snap.agenda.push(cita);
      await commit();
    },
    async eliminarCita(id) {
      snap.agenda = snap.agenda.filter((c) => c.id !== id);
      await commit();
    },
    async actualizarPapeles(procesoId, papeles: Papel[]) {
      liveProceso(procesoId).papeles = papeles;
      await commit();
    },
    async actualizarCuotas(procesoId, cuotasPendientes) {
      liveProceso(procesoId).cuotasPendientes = cuotasPendientes;
      await commit();
    },
    snapshot() {
      return cloneSnapshot(snap);
    },
  };

  return repo;
}

export async function createMemoryRepositorio(
  opts: CreateMemoryOpts = {},
): Promise<RepositorioOficina> {
  const persistKey = opts.persistKey;
  const onCommit = opts.onCommit;
  if (opts.snapshot) {
    const snap = opts.snapshot;
    if (persistKey) await save(persistKey, snap);
    return makeRepo(snap, persistKey, onCommit);
  }
  if (persistKey && !opts.modo) {
    const existing = loadPersisted(persistKey);
    if (existing) return makeRepo(existing, persistKey, onCommit);
  }
  const snap = clone(await seed(opts));
  if (persistKey) await save(persistKey, snap, onCommit);
  return makeRepo(snap, persistKey ?? `__ephemeral_${ephemeral++}`, onCommit);
}

/** Keep persistOficinaStore reachable for tests that share the module. */
void persistOficinaStore;
