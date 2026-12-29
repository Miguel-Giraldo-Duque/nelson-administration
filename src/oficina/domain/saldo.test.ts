// @vitest-environment node
/**
 * plan-mvp.md §2 (saldo / pago), §7 Marina caso, phase 1 exit.
 */
import { describe, expect, it } from "vitest";

import { marina } from "@/oficina/test/fixtures/sampleDay";
import type { Abono } from "@/oficina/test/types/domain";
import {
  calcularPagado,
  calcularSaldo,
  estadoPagoFromSaldo,
} from "@/oficina/domain/saldo";

const marinaAbonos: Abono[] = [
  { id: "a1", valor: 1_000_000, estado: "valido", numeroRecibo: "R-181" },
  { id: "a2", valor: 500_000, estado: "valido", numeroRecibo: "R-204" },
];

describe("saldo = valor − sum(abonos válidos)", () => {
  it("Marina 2026-012: $4M valor, $1.5M pagado, $2.5M saldo", () => {
    expect(calcularPagado(marinaAbonos)).toBe(marina.pagadoValido);
    expect(calcularSaldo(marina.valor, marinaAbonos)).toBe(marina.saldo);
  });

  it("abono anulado no suma al pagado ni baja el saldo", () => {
    const conAnulado: Abono[] = [
      ...marinaAbonos,
      {
        id: "a3",
        valor: 500_000,
        estado: "anulado",
        numeroRecibo: "R-204",
      },
    ];
    expect(calcularPagado(conAnulado)).toBe(marina.pagadoValido);
    expect(calcularSaldo(marina.valor, conAnulado)).toBe(marina.saldo);
  });

  it("anular R-204 sube saldo de $2.500.000 a $3.000.000 (plan §5 Fase 5)", () => {
    const sinR204 = marinaAbonos.map((a) =>
      a.numeroRecibo === "R-204" ? { ...a, estado: "anulado" as const } : a,
    );
    expect(calcularSaldo(marina.valor, sinR204)).toBe(3_000_000);
  });
});

describe("estado de pago", () => {
  it("TERMINADO cuando saldo es 0", () => {
    expect(estadoPagoFromSaldo(0)).toBe("TERMINADO");
  });

  it("PENDIENTE cuando queda saldo", () => {
    expect(estadoPagoFromSaldo(marina.saldo)).toBe("PENDIENTE");
  });
});
