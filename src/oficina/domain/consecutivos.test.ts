// @vitest-environment node
/**
 * plan-mvp.md §2: número de proceso 2027 reinicia en 001.
 */
import { describe, expect, it } from "vitest";

import { excelLoadExpectations } from "@/oficina/test/fixtures/sampleDay";
import {
  siguienteNumeroProceso,
  siguienteNumeroProcesoAnual,
} from "@/oficina/domain/consecutivos";

describe("consecutivos de proceso", () => {
  it("después de cargar Excel, 2027 empieza en 001", () => {
    expect(
      siguienteNumeroProcesoAnual({
        anio: 2027,
        ultimoDelAnioAnterior: "2026-110",
      }),
    ).toBe(`2027-${excelLoadExpectations.consecutivoProceso2027}`);
  });

  it("usa el máximo del año, no el conteo, y no choca con huecos", () => {
    expect(
      siguienteNumeroProceso({
        anio: 2026,
        numerosExistentes: ["2026-003", "2026-012", "2026-014", "2025-099"],
      }),
    ).toBe("2026-015");
  });
});
