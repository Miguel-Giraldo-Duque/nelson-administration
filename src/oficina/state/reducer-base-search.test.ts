// @vitest-environment node
/**
 * plan-mvp.md §4 — Base, panel y búsqueda
 */
import { describe, expect, it } from "vitest";

import { initialDentroTablero } from "@/oficina/test/types/appState";
import { reduceAppState } from "@/oficina/state/reducer";

const enBase = reduceAppState(initialDentroTablero, {
  type: "NAV",
  pantalla: "base",
});

describe("§4 base, panel y búsqueda", () => {
  it("clic fila → panel proceso, vista ficha", () => {
    const next = reduceAppState(enBase, {
      type: "ABRIR_PANEL",
      procesoId: "p1",
    });
    expect(next.panel).toBe("p1");
    expect(next.vista).toBe("ficha");
  });

  it("cerrar panel con X", () => {
    const abierto = reduceAppState(enBase, {
      type: "ABRIR_PANEL",
      procesoId: "p1",
    });
    const next = reduceAppState(abierto, { type: "CERRAR_PANEL" });
    expect(next.panel).toBe("");
  });

  it("Pagos cambia vista sin cerrar panel", () => {
    const abierto = reduceAppState(enBase, {
      type: "ABRIR_PANEL",
      procesoId: "p1",
    });
    const next = reduceAppState(abierto, { type: "SET_VISTA", vista: "pagos" });
    expect(next.vista).toBe("pagos");
    expect(next.panel).toBe("p1");
  });

  it("Activos → Todos", () => {
    const next = reduceAppState(enBase, {
      type: "SET_ALCANCE",
      alcance: "todos",
    });
    expect(next.alcance).toBe("todos");
  });

  it("búsqueda no cambia pantalla (solo filtra en UI)", () => {
    const next = reduceAppState(enBase, {
      type: "BUSCAR",
      termino: "42118776",
    });
    expect(next.pantalla).toBe("base");
  });

  it("cambiar a otro proceso del mismo cliente conserva vista", () => {
    let s = reduceAppState(enBase, {
      type: "ABRIR_PANEL",
      procesoId: "p-marina-12",
    });
    s = reduceAppState(s, { type: "SET_VISTA", vista: "pagos" });
    s = reduceAppState(s, {
      type: "ABRIR_PANEL",
      procesoId: "p-marina-14",
    });
    expect(s.panel).toBe("p-marina-14");
    expect(s.vista).toBe("pagos");
  });
});
