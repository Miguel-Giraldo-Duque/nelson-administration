import type {
  Abono as AbonoBase,
  Cliente as ClienteBase,
  EstadoCaso,
  Proceso as ProcesoBase,
} from "../test/types/domain";

export type { EstadoCaso };

export type Abono = AbonoBase & {
  fecha?: string;
  motivoAnulacion?: string;
  procesoId?: string;
  requiereRevision?: boolean;
};

export type Cliente = ClienteBase;

export type PapelTipo = "poder" | "certificado" | "plano" | "pruebas";
export type PapelEstado = "falta" | "recibido" | "archivo";

export type Papel = {
  tipo: PapelTipo;
  estado: PapelEstado;
};

export type Cita = {
  id: string;
  procesoId: string;
  titulo: string;
  fecha: string;
  hora: string;
  duracionMin: number;
  lugar: string;
  avisoTresDias: boolean;
  avisado: boolean;
};

export type Proceso = Omit<ProcesoBase, "abonos"> & {
  abonos: Abono[];
  carpeta?: number | null;
  clase?: string;
  cuota?: number;
  cadencia?: string;
  proximoAbono?: string | null;
  diasAviso?: number;
  cuotasPendientes?: number;
  motivoCierre?: string | null;
  radicado?: string | null;
  juzgado?: string | null;
  referido?: string | null;
  comision?: number;
  papeles?: Papel[];
};

export type ProcesoOficina = Proceso;

export type ClienteOficina = Cliente & {
  telefono?: string;
  correo?: string;
  direccion?: string;
  barrio?: string;
};

export type CarteraFila = {
  procesoId: string;
  numero: string;
  nombre: string;
  telefono: string;
  saldo: number;
  ultimoAbono: string | null;
  dias: number | null;
};

export type ReciboEmitido = {
  numero: string;
  reemplaza?: string | null;
  nombre: string;
  cedula: string;
  proceso: string;
  valor: number;
  saldo: number;
  fecha: string;
};

export type CajaAbono = {
  fecha?: string | null;
  valor: number;
  estado: "valido" | "anulado";
};

export type OficinaStoreSnapshot = {
  clientes: ClienteOficina[];
  procesos: ProcesoOficina[];
  agenda: Cita[];
  consecutivos: {
    carpeta: number;
    ultimoProceso: string;
    ultimoRecibo: string;
  };
  /** Libro de abonos (Excel). Caja usa esta lista si existe. */
  cajaAbonos?: CajaAbono[];
};
