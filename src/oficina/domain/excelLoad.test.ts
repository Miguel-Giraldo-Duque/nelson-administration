// @vitest-environment node
/**
 * plan-mvp.md §5 Fase 8, §7 caja y conteos.
 */
import { describe, expect, it } from "vitest";
import path from "node:path";

import { excelLoadExpectations } from "@/oficina/test/fixtures/sampleDay";
import { siguienteNumeroProceso } from "@/oficina/domain/consecutivos";
import {
  clasificarReciboHistorico,
  resumirCargaExcel,
} from "@/oficina/domain/excelImport";
import { createMemoryRepositorio } from "@/oficina/persistence/memoryRepositorio";

const excelPath = path.resolve(process.cwd(), "BASE DE DATOS 2026.xlsm");

describe("carga BASE DE DATOS 2026.xlsm", () => {
  it("110 casos, 264 abonos, caja 2026 y diciembre 2026", async () => {
    const resumen = await resumirCargaExcel(excelPath);
    expect(resumen.casos).toBe(excelLoadExpectations.casos);
    expect(resumen.abonos).toBe(excelLoadExpectations.abonos);
    expect(resumen.cajaAnio2026).toBe(excelLoadExpectations.caja2026);
    expect(resumen.cajaMesDiciembre2026).toBe(
      excelLoadExpectations.cajaDiciembre2026,
    );
    expect(resumen.siguienteProceso2027).toBe(
      excelLoadExpectations.consecutivoProceso2027,
    );
  });

  it("recibos 0, vacíos o repetidos se conservan y marcan para revisión", () => {
    const casos = [
      { numero: "0", marcaRevision: true },
      { numero: "", marcaRevision: true },
      { numero: "R-100", duplicado: true, marcaRevision: true },
      { numero: "R-200", duplicado: false, marcaRevision: false },
    ];
    for (const c of casos) {
      const r = clasificarReciboHistorico(c);
      expect(r.conservarEnHistorial).toBe(true);
      if (c.marcaRevision) {
        expect(r.requiereRevision).toBe(true);
      }
    }
  });

  it("predios traen papeles en falta y 2027-001 no choca con 2026", async () => {
    const repo = await createMemoryRepositorio({ modo: "excel" });
    const procesos = await repo.listarProcesos();
    const predio = procesos.filter((p) =>
      (p.clase ?? "").toLowerCase().includes("predio"),
    );
    expect(predio.length).toBeGreaterThan(0);
    expect(predio[0]?.papeles).toEqual(
      expect.arrayContaining([
        { tipo: "poder", estado: "falta" },
        { tipo: "certificado", estado: "falta" },
        { tipo: "plano", estado: "falta" },
        { tipo: "pruebas", estado: "falta" },
      ]),
    );
    const abonos = procesos.flatMap((p) => p.abonos);
    expect(abonos.some((a) => a.requiereRevision)).toBe(true);
    expect(
      abonos
        .filter((a) => {
          const n = String(a.numeroRecibo ?? "").trim();
          return n === "" || n === "0";
        })
        .every((a) => a.requiereRevision),
    ).toBe(true);
    const numeros = procesos.map((p) => p.numero);
    const n2027 = siguienteNumeroProceso({
      anio: 2027,
      numerosExistentes: numeros,
    });
    expect(n2027.startsWith("2027-")).toBe(true);
    expect(numeros).not.toContain(n2027);
    const n2026 = siguienteNumeroProceso({
      anio: 2026,
      numerosExistentes: numeros,
    });
    expect(n2026.startsWith("2026-")).toBe(true);
    expect(numeros).not.toContain(n2026);
  });

  it("recibos nuevos tras la carga no repiten número (política import)", async () => {
    const resumen = await resumirCargaExcel(excelPath);
    expect(resumen.politicaRecibosNuevos.reutilizarNumeros).toBe(false);
  });
});
