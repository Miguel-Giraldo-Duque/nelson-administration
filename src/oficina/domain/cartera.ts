import type { Proceso } from "@/oficina/test/types/domain";
import { calcularSaldo } from "@/oficina/domain/saldo";

export function incluyeEnCartera(proceso: Proceso): boolean {
  return (
    proceso.estadoCaso === "ACTIVO" &&
    calcularSaldo(proceso.valor, proceso.abonos) > 0
  );
}

export function filtrarCartera<T extends Proceso>(procesos: T[]): T[] {
  return procesos.filter(incluyeEnCartera);
}
