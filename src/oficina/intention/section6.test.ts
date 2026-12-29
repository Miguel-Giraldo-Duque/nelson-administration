// @vitest-environment node
/**
 * plan-mvp.md §6 — Pruebas de intención (dominio + contratos de lectura).
 * E2E en e2e/oficina/intentions.spec.ts cubre lo visual.
 */
import { describe, expect, it } from "vitest";

import {
  marina,
  excelLoadExpectations,
} from "@/oficina/test/fixtures/sampleDay";
import { calcularSaldo } from "@/oficina/domain/saldo";
import { filtrarCartera } from "@/oficina/domain/cartera";
import { repartirCuotasPendientes } from "@/oficina/domain/cuotas";
import {
  construirRecibo,
  registrarAbono,
  anularAbono,
} from "@/oficina/domain/operaciones";
import {
  resumenTablero,
  type RepositorioOficina,
} from "@/oficina/domain/oficinaRepository";
import { createMemoryRepositorio } from "@/oficina/persistence/memoryRepositorio";

describe("§6 quiere ver la oficina al entrar", () => {
  it("caja y por cobrar son cifras distintas en el tablero", async () => {
    const repo = await createMemoryRepositorio();
    const r = await resumenTablero(repo);
    expect(r.caja).toBeDefined();
    expect(r.porCobrar).toBeDefined();
    expect(r.caja).not.toBe(r.porCobrar);
  });
});

describe("§6 quiere encontrar a la persona sin filtrar de más", () => {
  it("misma búsqueda en cartera encuentra procesos con saldo", async () => {
    const repo = await createMemoryRepositorio();
    const hits = await repo.buscarProcesos("42118776");
    expect(hits.length).toBeGreaterThanOrEqual(1);
  });
});

describe("§6 quiere cobrar y entregar el recibo", () => {
  it("abono válido baja saldo y emite recibo con número nuevo", async () => {
    const repo = await createMemoryRepositorio();
    const proceso = await repo.getProcesoByNumero(marina.procesoPrincipal);
    const antes = calcularSaldo(proceso.valor, proceso.abonos);
    const { abono, recibo } = await registrarAbono(repo, {
      procesoId: proceso.id,
      valor: 500_000,
    });
    const despues = calcularSaldo(proceso.valor, [...proceso.abonos, abono]);
    expect(despues).toBe(antes - 500_000);
    expect(recibo.numero).toMatch(/^R-/);
    const texto = construirRecibo(recibo);
    expect(texto).toMatch(/Marina|Castaño/i);
    expect(texto).toMatch(/500\.?000|500,000/);
  });
});

describe("§6 quiere corregir un abono mal cargado", () => {
  it("anular deja recibo visible y sube saldo; nuevo recibo indica reemplazo", async () => {
    const repo = await createMemoryRepositorio();
    const proceso = await repo.getProcesoByNumero(marina.procesoPrincipal);
    const r204 = proceso.abonos.find((a) => a.numeroRecibo === "R-204");
    expect(r204).toBeDefined();
    const saldoAntes = calcularSaldo(proceso.valor, proceso.abonos);
    await anularAbono(repo, { abonoId: r204!.id, motivo: "error de carga" });
    const actualizado = await repo.getProceso(proceso.id);
    expect(calcularSaldo(actualizado.valor, actualizado.abonos)).toBe(
      saldoAntes + r204!.valor,
    );
    const { recibo: nuevo } = await registrarAbono(repo, {
      procesoId: proceso.id,
      valor: r204!.valor,
      reemplazaRecibo: "R-204",
    });
    expect(nuevo.reemplaza).toBe("R-204");
  });
});

describe("§6 quiere cambiar el plan de cuotas", () => {
  it("saldo igual, cuotas pagadas intactas, nuevas suman saldo", () => {
    const pagadas = [500_000, 500_000];
    const saldo = marina.saldo;
    const nuevas = repartirCuotasPendientes({
      saldoPendiente: saldo,
      cuotasPagadas: pagadas,
      cuotasPendientes: 5,
    });
    expect(nuevas.reduce((a, b) => a + b, 0)).toBe(saldo);
    expect(pagadas).toEqual([500_000, 500_000]);
  });
});

describe("§6 quiere llamar a quien debe", () => {
  it("cartera expone teléfono y saldo", async () => {
    const repo = await createMemoryRepositorio();
    const filas = await repo.listarCartera();
    expect(filas.length).toBeGreaterThan(0);
    expect(filas[0]).toMatchObject({
      telefono: expect.any(String),
      saldo: expect.any(Number),
    });
  });
});

describe("§6 quiere pausar un caso sin perder la historia", () => {
  it("cerrar saca de cartera filtrada; recibos siguen en ficha", async () => {
    const repo = await createMemoryRepositorio();
    const p = await repo.getProcesoByNumero(marina.procesoPrincipal);
    await repo.cerrarProceso(p.id, "terminó");
    const cartera = filtrarCartera(await repo.listarProcesos());
    expect(cartera.find((x) => x.id === p.id)).toBeUndefined();
    const ficha = await repo.getProceso(p.id);
    expect(ficha.abonos.length).toBeGreaterThan(0);
  });
});

describe("§6 quiere seguir mañana donde quedó", () => {
  it("repositorio persiste entre instancias (misma fuente de datos)", async () => {
    const repo1 = await createMemoryRepositorio({ persistKey: "intention" });
    const p = await repo1.getProcesoByNumero(marina.procesoPrincipal);
    await registrarAbono(repo1, { procesoId: p.id, valor: 100_000 });
    const repo2: RepositorioOficina = await createMemoryRepositorio({
      persistKey: "intention",
    });
    const p2 = await repo2.getProceso(p.id);
    const totalAbonos = p2.abonos.filter((a) => a.estado === "valido").length;
    const originales = p.abonos.filter((a) => a.estado === "valido").length;
    expect(totalAbonos).toBe(originales + 1);
  });
});

describe("§6 referencia Excel (fase 8)", () => {
  it("caja cargada coincide con expectativas documentadas", async () => {
    const repo = await createMemoryRepositorio({ modo: "excel" });
    const r = await resumenTablero(repo);
    expect(r.cajaAnio2026).toBe(excelLoadExpectations.caja2026);
    expect(r.cajaMesActual).toBe(excelLoadExpectations.cajaDiciembre2026);
  });
});
