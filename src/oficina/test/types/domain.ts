/** Minimal shapes for domain tests — implementation may extend these. */

export type EstadoAbono = "valido" | "anulado";

export type EstadoCaso = "ACTIVO" | "CANCELADO" | "ANULADO";

export type EstadoPago = "PENDIENTE" | "TERMINADO";

export type Abono = {
  id: string;
  valor: number;
  estado: EstadoAbono;
  numeroRecibo: string;
  reemplazaRecibo?: string | null;
};

export type Proceso = {
  id: string;
  numero: string;
  valor: number;
  estadoCaso: EstadoCaso;
  cerrado?: boolean;
  clienteId: string;
  abonos: Abono[];
};

export type Cliente = {
  id: string;
  nombre: string;
  cedula: string;
  procesos: string[];
};
