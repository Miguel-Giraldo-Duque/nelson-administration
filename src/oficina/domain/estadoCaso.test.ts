// @vitest-environment node
/**
 * plan-mvp.md §2 estado del caso; §7 Camilo, Patricia, Ricardo.
 */
import { describe, expect, it } from "vitest";

import { camilo, patricia, ricardo } from "@/oficina/test/fixtures/sampleDay";
import type { EstadoCaso } from "@/oficina/test/types/domain";
import {
  estadoCasoDesdeCierre,
  esProcesoEnMesa,
} from "@/oficina/domain/estadoCaso";

describe("estado del caso ACTIVO / CANCELADO / ANULADO", () => {
  it("TERMINADO en pago no cierra el caso (Camilo activo con saldo 0)", () => {
    expect(camilo.estadoCaso).toBe("ACTIVO");
    expect(esProcesoEnMesa(camilo.estadoCaso)).toBe(true);
  });

  it("Patricia CANCELADO fuera de mesa activa por defecto", () => {
    expect(patricia.estadoCaso).toBe("CANCELADO");
    expect(esProcesoEnMesa(patricia.estadoCaso)).toBe(false);
  });

  it("Ricardo ANULADO fuera de mesa activa", () => {
    expect(ricardo.estadoCaso).toBe("ANULADO");
    expect(esProcesoEnMesa(ricardo.estadoCaso)).toBe(false);
  });

  it("motivos de cierre mapean a CANCELADO o ANULADO (plan §2)", () => {
    const casos: Array<{ motivo: string; esperado: EstadoCaso }> = [
      { motivo: "no arrancó", esperado: "ANULADO" },
      { motivo: "terminó", esperado: "CANCELADO" },
      { motivo: "dejó de pagar", esperado: "CANCELADO" },
    ];
    for (const { motivo, esperado } of casos) {
      expect(estadoCasoDesdeCierre(motivo)).toBe(esperado);
    }
  });
});
