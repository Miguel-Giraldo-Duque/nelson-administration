import type { Proceso } from "@/oficina/test/types/domain";
import { calcularSaldo } from "@/oficina/domain/saldo";

export function etiquetaFilaAbonos(proceso: Proceso): string {
  const saldo = calcularSaldo(proceso.valor, proceso.abonos);
  if (proceso.estadoCaso === "ACTIVO" && saldo <= 0) return "Pagado";
  return "Pendiente";
}
