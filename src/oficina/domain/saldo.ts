import type { Abono, EstadoPago } from "@/oficina/test/types/domain";

export function calcularPagado(abonos: Abono[]): number {
  return abonos
    .filter((a) => a.estado === "valido")
    .reduce((suma, a) => suma + a.valor, 0);
}

export function calcularSaldo(valor: number, abonos: Abono[]): number {
  return valor - calcularPagado(abonos);
}

export function estadoPagoFromSaldo(saldo: number): EstadoPago {
  return saldo <= 0 ? "TERMINADO" : "PENDIENTE";
}
