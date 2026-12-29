// @vitest-environment node
/**
 * plan-mvp.md §2 cuotas; §5 Fase 5: cambiar pendientes no mueve saldo ni recibos pagados.
 */
import { describe, expect, it } from "vitest";

import { marina } from "@/oficina/test/fixtures/sampleDay";
import { repartirCuotasPendientes, sumaCuotas } from "@/oficina/domain/cuotas";

describe("plan de cuotas", () => {
  const saldo = marina.saldo;
  const cuotasPagadas = [500_000, 500_000];

  it("suma de cuotas nuevas igual al saldo pendiente", () => {
    const plan = repartirCuotasPendientes({
      saldoPendiente: saldo,
      cuotasPagadas,
      cuotasPendientes: 5,
    });
    expect(sumaCuotas(plan)).toBe(saldo);
  });

  it("última cuota absorbe residuo cuando no divide exacto", () => {
    const plan = repartirCuotasPendientes({
      saldoPendiente: 2_500_000,
      cuotasPagadas,
      cuotasPendientes: 3,
    });
    expect(plan).toHaveLength(3);
    expect(sumaCuotas(plan)).toBe(2_500_000);
    const sinUltima = plan.slice(0, -1);
    expect(plan[plan.length - 1]).toBeGreaterThanOrEqual(
      Math.min(...sinUltima),
    );
  });

  it("cambiar número de cuotas pendientes no altera cuotas ya pagadas", () => {
    const antes = [...cuotasPagadas];
    repartirCuotasPendientes({
      saldoPendiente: saldo,
      cuotasPagadas,
      cuotasPendientes: 4,
    });
    expect(cuotasPagadas).toEqual(antes);
  });
});
