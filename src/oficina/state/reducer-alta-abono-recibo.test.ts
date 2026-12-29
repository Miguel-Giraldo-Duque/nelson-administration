// @vitest-environment node
/**
 * plan-mvp.md §4 — Alta, abono y recibo
 */
import { describe, expect, it } from "vitest";

import { initialDentroTablero } from "@/oficina/test/types/appState";
import { reduceAppState } from "@/oficina/state/reducer";

describe("§4 alta, abono y recibo", () => {
  it("Nuevo proceso → ventana nuevoProceso paso 1", () => {
    const next = reduceAppState(initialDentroTablero, {
      type: "ABRIR_VENTANA",
      ventana: "nuevoProceso",
    });
    expect(next.ventana).toBe("nuevoProceso");
  });

  it("cancelar alta → ventana vacía", () => {
    let s = reduceAppState(initialDentroTablero, {
      type: "ABRIR_VENTANA",
      ventana: "nuevoProceso",
    });
    s = reduceAppState(s, { type: "CERRAR_VENTANA" });
    expect(s.ventana).toBe("");
  });

  it("guardar proceso con abono > 0 → recibo + panel nuevo + vista pagos", () => {
    const next = reduceAppState(initialDentroTablero, {
      type: "PROCESO_CREADO_CON_ABONO",
      procesoId: "nuevo",
    });
    expect(next.ventana).toBe("recibo");
    expect(next.panel).toBe("nuevo");
    expect(next.vista).toBe("pagos");
    expect(next.pantalla).toBe("base");
  });

  it("Abonar abre nuevoAbono con proceso elegido", () => {
    const next = reduceAppState(
      reduceAppState(initialDentroTablero, {
        type: "ABRIR_PANEL",
        procesoId: "p1",
      }),
      { type: "ABRIR_VENTANA", ventana: "nuevoAbono", procesoId: "p1" },
    );
    expect(next.ventana).toBe("nuevoAbono");
  });

  it("confirmar abono válido → ventana recibo", () => {
    let s = reduceAppState(initialDentroTablero, {
      type: "ABRIR_VENTANA",
      ventana: "nuevoAbono",
      procesoId: "p1",
    });
    s = reduceAppState(s, { type: "ABONO_CONFIRMADO", procesoId: "p1" });
    expect(s.ventana).toBe("recibo");
    expect(s.panel).toBe("p1");
  });

  it("abono mayor que saldo no confirma (permanece en nuevoAbono)", () => {
    const next = reduceAppState(initialDentroTablero, {
      type: "INTENTO_ABONO_INVALIDO",
      motivo: "supera_saldo",
    });
    expect(next.ventana).toBe("nuevoAbono");
  });

  it("cerrar recibo → ventana vacía, vista pagos", () => {
    let s = reduceAppState(initialDentroTablero, {
      type: "ABONO_CONFIRMADO",
      procesoId: "p1",
    });
    s = reduceAppState(s, { type: "CERRAR_VENTANA" });
    expect(s.ventana).toBe("");
    expect(s.vista).toBe("pagos");
    expect(s.pantalla).toBe("base");
    expect(s.panel).toBe("p1");
  });
});
