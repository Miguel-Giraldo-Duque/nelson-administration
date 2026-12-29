// @vitest-environment node
/**
 * plan-mvp.md §6: proceso pagado y activo aparece como Pagado en Abonos.
 */
import { describe, expect, it } from "vitest";

import { camilo } from "@/oficina/test/fixtures/sampleDay";
import type { Proceso } from "@/oficina/test/types/domain";
import { etiquetaFilaAbonos } from "@/oficina/domain/abonosScreen";

describe("pantalla Abonos", () => {
  it("Camilo 2026-008 saldo 0 activo → etiqueta Pagado", () => {
    const p: Proceso = {
      id: "c8",
      numero: camilo.proceso,
      valor: 2_000_000,
      estadoCaso: "ACTIVO",
      clienteId: "c-camilo",
      abonos: [
        { id: "1", valor: 2_000_000, estado: "valido", numeroRecibo: "R-10" },
      ],
    };
    expect(etiquetaFilaAbonos(p)).toBe("Pagado");
  });

  it("proceso con saldo pendiente no es Pagado", () => {
    const p: Proceso = {
      id: "m",
      numero: "2026-012",
      valor: 4_000_000,
      estadoCaso: "ACTIVO",
      clienteId: "c",
      abonos: [
        { id: "1", valor: 1_500_000, estado: "valido", numeroRecibo: "R-181" },
      ],
    };
    expect(etiquetaFilaAbonos(p)).not.toBe("Pagado");
  });
});
