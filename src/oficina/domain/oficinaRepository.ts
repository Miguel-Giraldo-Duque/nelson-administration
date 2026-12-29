import type {
  CajaAbono,
  CarteraFila,
  Cita,
  ClienteOficina,
  OficinaStoreSnapshot,
  Papel,
  ProcesoOficina,
  ReciboEmitido,
} from "@/oficina/domain/models";
import type { Abono } from "@/oficina/domain/models";
import { filtrarCartera } from "@/oficina/domain/cartera";
import { calcularPagado, calcularSaldo } from "@/oficina/domain/saldo";

export const OFICINA_HOY = "2026-12-29";

export type RepositorioOficina = {
  getProceso(id: string): Promise<ProcesoOficina>;
  getProcesoByNumero(numero: string): Promise<ProcesoOficina>;
  listarProcesos(): Promise<ProcesoOficina[]>;
  listarClientes(): Promise<ClienteOficina[]>;
  listarCartera(): Promise<CarteraFila[]>;
  listarAgenda(): Promise<Cita[]>;
  buscarProcesos(termino: string): Promise<ProcesoOficina[]>;
  cerrarProceso(id: string, motivo: string): Promise<void>;
  reactivarProceso(id: string): Promise<void>;
  agregarAbono(procesoId: string, abono: Abono): Promise<void>;
  actualizarAbono(abono: Abono): Promise<void>;
  asignarNumeroRecibo(): Promise<string>;
  guardarProceso(
    proceso: ProcesoOficina,
    cliente?: ClienteOficina,
  ): Promise<void>;
  guardarCita(cita: Cita): Promise<void>;
  eliminarCita(id: string): Promise<void>;
  actualizarPapeles(procesoId: string, papeles: Papel[]): Promise<void>;
  actualizarCuotas(procesoId: string, cuotasPendientes: number): Promise<void>;
  snapshot(): OficinaStoreSnapshot;
  /** App Postgres path: número de recibo lo asigna oficina_registrar_abono. */
  registrarAbonoEnServidor?: (input: {
    procesoId: string;
    valor: number;
    reemplazaRecibo?: string | null;
  }) => Promise<{ abono: Abono; recibo: ReciboEmitido }>;
  anularAbonoEnServidor?: (input: {
    abonoId: string;
    motivo: string;
  }) => Promise<Abono>;
};

export type ResumenTablero = {
  caja: number;
  porCobrar: number;
  casosActivos: number;
  proximaFecha: string | null;
  cajaAnio2026: number;
  cajaMesActual: number;
  cajaMesAnterior: number;
};

function anioMes(iso?: string | null): { y: number; m: number } | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1 };
}

export function cajaEnPeriodo(
  abonos: CajaAbono[],
  anio: number,
  mes?: number,
): number {
  let total = 0;
  for (const a of abonos) {
    if (a.estado !== "valido") continue;
    const fm = anioMes(a.fecha);
    if (!fm) continue;
    if (fm.y !== anio) continue;
    if (mes != null && fm.m !== mes) continue;
    total += a.valor;
  }
  return total;
}

export async function resumenTablero(
  repo: RepositorioOficina,
  hoy: string = OFICINA_HOY,
): Promise<ResumenTablero> {
  const procesos = await repo.listarProcesos();
  const snap = repo.snapshot();
  const fuenteCaja: CajaAbono[] =
    snap.cajaAbonos ?? procesos.flatMap((p) => p.abonos);
  const cartera = filtrarCartera(procesos);
  const porCobrar = cartera.reduce(
    (s, p) => s + calcularSaldo(p.valor, p.abonos),
    0,
  );
  const d = new Date(hoy);
  const anio = d.getUTCFullYear();
  const mes = d.getUTCMonth() + 1;
  const mesAnterior = mes === 1 ? 12 : mes - 1;
  const anioMesAnt = mes === 1 ? anio - 1 : anio;
  const cajaMesActual = cajaEnPeriodo(fuenteCaja, anio, mes);
  const cajaAnio = cajaEnPeriodo(fuenteCaja, anio);
  const agenda = await repo.listarAgenda();
  const futuras = agenda
    .filter((c) => c.fecha >= hoy)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  return {
    caja: cajaAnio,
    porCobrar,
    casosActivos: procesos.filter((p) => p.estadoCaso === "ACTIVO").length,
    proximaFecha: futuras[0]?.fecha ?? null,
    cajaAnio2026: cajaEnPeriodo(fuenteCaja, 2026),
    cajaMesActual,
    cajaMesAnterior: cajaEnPeriodo(fuenteCaja, anioMesAnt, mesAnterior),
  };
}

export function saldoProceso(proceso: ProcesoOficina): number {
  return calcularSaldo(proceso.valor, proceso.abonos);
}

export function pagadoProceso(proceso: ProcesoOficina): number {
  return calcularPagado(proceso.abonos);
}
