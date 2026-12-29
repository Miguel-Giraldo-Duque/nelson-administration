// @vitest-environment node
/**
 * plan-mvp.md §4 búsqueda; §7 Elena Vargas cédula.
 */
import { describe, expect, it } from "vitest";

import { elena, marina } from "@/oficina/test/fixtures/sampleDay";
import type { Cliente, Proceso } from "@/oficina/test/types/domain";
import {
  buscarProcesosPorCliente,
  normalizarCedula,
} from "@/oficina/domain/busqueda";

const clientes: Cliente[] = [
  {
    id: "c-elena",
    nombre: elena.nombre,
    cedula: elena.cedulaConPuntos,
    procesos: ["p1"],
  },
  {
    id: "c-marina",
    nombre: marina.nombre,
    cedula: "1.234.567",
    procesos: ["p-marina-12", "p-marina-14"],
  },
];

const procesos: Proceso[] = [
  {
    id: "p-marina-12",
    numero: marina.procesoPrincipal,
    valor: marina.valor,
    estadoCaso: "ACTIVO",
    clienteId: "c-marina",
    abonos: [],
  },
  {
    id: "p-marina-14",
    numero: marina.procesoSecundario,
    valor: 2_000_000,
    estadoCaso: "ACTIVO",
    clienteId: "c-marina",
    abonos: [],
  },
  {
    id: "p1",
    numero: "2026-001",
    valor: 1_000_000,
    estadoCaso: "ACTIVO",
    clienteId: "c-elena",
    abonos: [],
  },
];

describe("búsqueda por nombre o cédula", () => {
  it("normaliza cédula con o sin puntos al mismo valor", () => {
    expect(normalizarCedula(elena.cedulaConPuntos)).toBe(
      normalizarCedula(elena.cedulaSoloDigitos),
    );
  });

  it("42118776 deja solo a Elena Vargas (plan §3 Fase 3)", () => {
    const hits = buscarProcesosPorCliente(
      elena.cedulaSoloDigitos,
      clientes,
      procesos,
    );
    expect(hits).toHaveLength(1);
    expect(hits[0].clienteId).toBe("c-elena");
  });

  it("busca también por carpeta y por número de proceso", () => {
    const conCarpeta = procesos.map((p) =>
      p.id === "p-marina-12" ? { ...p, carpeta: 108 } : p,
    );
    expect(
      buscarProcesosPorCliente("108", clientes, conCarpeta).map(
        (p) => p.numero,
      ),
    ).toEqual([marina.procesoPrincipal]);
    expect(
      buscarProcesosPorCliente("2026-001", clientes, procesos).map(
        (p) => p.clienteId,
      ),
    ).toEqual(["c-elena"]);
  });

  it("cliente con dos procesos devuelve ambos (Marina)", () => {
    const hits = buscarProcesosPorCliente("Marina", clientes, procesos);
    expect(hits).toHaveLength(2);
    expect(hits.map((p) => p.numero).sort()).toEqual([
      marina.procesoPrincipal,
      marina.procesoSecundario,
    ]);
  });
});
