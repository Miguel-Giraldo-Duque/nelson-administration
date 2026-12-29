// @vitest-environment node
/**
 * plan-mvp.md §6 Fase 6: Cartera solo activos con saldo; cerrado con saldo fuera.
 */
import { describe, expect, it } from "vitest";

import { camilo, marina } from "@/oficina/test/fixtures/sampleDay";
import type { Proceso } from "@/oficina/test/types/domain";
import { filtrarCartera, incluyeEnCartera } from "@/oficina/domain/cartera";
import { calcularSaldo } from "@/oficina/domain/saldo";

function proceso(
  partial: Partial<Proceso> &
    Pick<Proceso, "id" | "numero" | "valor" | "estadoCaso">,
): Proceso {
  return {
    clienteId: "c1",
    abonos: [],
    ...partial,
  };
}

describe("Cartera", () => {
  const marinaProc = proceso({
    id: "m12",
    numero: marina.procesoPrincipal,
    valor: marina.valor,
    estadoCaso: "ACTIVO",
    abonos: [
      { id: "1", valor: 1_500_000, estado: "valido", numeroRecibo: "R-181" },
    ],
  });

  it("Marina con saldo aparece en Cartera", () => {
    expect(calcularSaldo(marinaProc.valor, marinaProc.abonos)).toBe(
      marina.saldo,
    );
    expect(incluyeEnCartera(marinaProc)).toBe(true);
  });

  it("proceso cerrado con saldo NO aparece en Cartera", () => {
    const cerradoConDeuda = proceso({
      id: "x",
      numero: "2026-099",
      valor: 1_000_000,
      estadoCaso: "CANCELADO",
      abonos: [],
    });
    expect(incluyeEnCartera(cerradoConDeuda)).toBe(false);
  });

  it("Camilo pagado y activo NO está en Cartera", () => {
    const camiloProc = proceso({
      id: "c8",
      numero: camilo.proceso,
      valor: 3_000_000,
      estadoCaso: "ACTIVO",
      abonos: [
        { id: "p", valor: 3_000_000, estado: "valido", numeroRecibo: "R-1" },
      ],
    });
    expect(incluyeEnCartera(camiloProc)).toBe(false);
  });

  it("filtrarCartera solo devuelve activos con saldo > 0", () => {
    const lista = filtrarCartera([
      marinaProc,
      proceso({
        id: "anul",
        numero: "2026-000",
        valor: 1,
        estadoCaso: "ANULADO",
      }),
    ]);
    expect(lista.map((p) => p.id)).toEqual(["m12"]);
  });
});
