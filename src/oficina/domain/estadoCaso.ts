import type { EstadoCaso } from "@/oficina/test/types/domain";

export function esProcesoEnMesa(estado: EstadoCaso): boolean {
  return estado === "ACTIVO";
}

export function estadoCasoDesdeCierre(motivo: string): EstadoCaso {
  const m = motivo.trim().toLowerCase();
  if (m.includes("no arranc")) return "ANULADO";
  return "CANCELADO";
}
