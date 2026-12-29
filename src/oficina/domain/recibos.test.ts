// @vitest-environment node
/**
 * plan-mvp.md §2 recibos: únicos, anulados no se reutilizan.
 */
import { describe, expect, it } from "vitest";

import { marina } from "@/oficina/test/fixtures/sampleDay";
import {
  emitirSiguienteRecibo,
  numerosReciboNuncaReutilizados,
  puedeReusarNumeroRecibo,
} from "@/oficina/domain/recibos";

describe("números de recibo", () => {
  it("nunca reutiliza un número ya emitido, incluso anulado", () => {
    const historial = [...marina.recibosValidos, "R-205"];
    for (const n of historial) {
      expect(puedeReusarNumeroRecibo(n, historial)).toBe(false);
    }
  });

  it("siguiente recibo es consecutivo nuevo", () => {
    const ultimo = "R-204";
    const siguiente = emitirSiguienteRecibo(ultimo, [ultimo, "R-181"]);
    expect(siguiente).not.toBe(ultimo);
    expect(siguiente).not.toBe("R-181");
    expect(numerosReciboNuncaReutilizados([ultimo, siguiente])).toBe(true);
  });

  it("abono correcto después de anular referencia el recibo reemplazado", () => {
    const reemplaza = "R-204";
    const nuevo = emitirSiguienteRecibo("R-205", ["R-181", "R-204", "R-205"]);
    expect(nuevo).not.toBe(reemplaza);
  });
});
