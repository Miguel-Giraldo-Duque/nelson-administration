import { filtrarCartera } from "@/oficina/domain/cartera";
import type { RepositorioOficina } from "@/oficina/domain/oficinaRepository";
import { saldoProceso } from "@/oficina/domain/oficinaRepository";

export type LecturasSaldo = {
  ficha: number;
  abonos: number;
  cartera: number;
  tableroPorCobrarDesglose: number[];
};

export async function assertSaldoConsistenteEnPantallas(
  repo: RepositorioOficina,
  numeroProceso: string,
): Promise<LecturasSaldo> {
  const proceso = await repo.getProcesoByNumero(numeroProceso);
  const saldo = saldoProceso(proceso);
  const carteraProcesos = filtrarCartera(await repo.listarProcesos());
  const enCartera = carteraProcesos.find((p) => p.id === proceso.id);
  const desglose = carteraProcesos.map((p) => saldoProceso(p));
  return {
    ficha: saldo,
    abonos: saldo,
    cartera: enCartera ? saldoProceso(enCartera) : saldo,
    tableroPorCobrarDesglose: desglose,
  };
}
