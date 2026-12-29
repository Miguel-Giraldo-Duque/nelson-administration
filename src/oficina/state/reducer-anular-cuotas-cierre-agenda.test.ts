// @vitest-environment node
/**
 * plan-mvp.md §4 — Anular, cuotas, cierre y agenda
 */
import { describe, expect, it } from "vitest";

import { initialDentroTablero } from "@/oficina/test/types/appState";
import { reduceAppState } from "@/oficina/state/reducer";

const panelPagos = reduceAppState(
  reduceAppState(initialDentroTablero, {
    type: "ABRIR_PANEL",
    procesoId: "p1",
  }),
  { type: "SET_VISTA", vista: "pagos" },
);

describe("§4 anular, cuotas, cierre y agenda", () => {
  it("Anular abono → ventana anular (saldo aún no cambia en UI state)", () => {
    const next = reduceAppState(panelPagos, {
      type: "ABRIR_VENTANA",
      ventana: "anular",
    });
    expect(next.ventana).toBe("anular");
  });

  it("confirmar anulación → ventana vacía, vista pagos", () => {
    let s = reduceAppState(panelPagos, {
      type: "ABRIR_VENTANA",
      ventana: "anular",
    });
    s = reduceAppState(s, { type: "ANULACION_CONFIRMADA" });
    expect(s.ventana).toBe("");
    expect(s.vista).toBe("pagos");
  });

  it("Volver desde anular sin confirmar", () => {
    let s = reduceAppState(panelPagos, {
      type: "ABRIR_VENTANA",
      ventana: "anular",
    });
    s = reduceAppState(s, { type: "CERRAR_VENTANA" });
    expect(s.ventana).toBe("");
  });

  it("cambiar cuotas mantiene vista pagos", () => {
    const next = reduceAppState(panelPagos, {
      type: "CUOTAS_ACTUALIZADAS",
      cuotasPendientes: 4,
    });
    expect(next.vista).toBe("pagos");
    expect(next.ventana).toBe("");
  });

  it("cambiar cuotas no devuelve a pagos si ya se abrió la ficha", () => {
    const enFicha = reduceAppState(panelPagos, {
      type: "SET_VISTA",
      vista: "ficha",
    });
    const next = reduceAppState(enFicha, {
      type: "CUOTAS_ACTUALIZADAS",
      cuotasPendientes: 4,
    });
    expect(next.vista).toBe("ficha");
    expect(next.ventana).toBe("");
  });

  it("cerrar proceso confirmado → alcance todos, panel del caso", () => {
    const next = reduceAppState(
      reduceAppState(initialDentroTablero, {
        type: "ABRIR_PANEL",
        procesoId: "p1",
      }),
      { type: "PROCESO_CERRADO", motivo: "terminó" },
    );
    expect(next.alcance).toBe("todos");
    expect(next.panel).toBe("p1");
    expect(next.ventana).toBe("");
  });

  it("reactivar → ACTIVO en datos + alcance activos (state flag)", () => {
    const next = reduceAppState(
      reduceAppState(initialDentroTablero, {
        type: "PROCESO_CERRADO",
        motivo: "terminó",
        procesoId: "p1",
      }),
      { type: "PROCESO_REACTIVADO", procesoId: "p1" },
    );
    expect(next.alcance).toBe("activos");
  });

  it("agenda: hora vacía → ventana cita", () => {
    const enAgenda = reduceAppState(initialDentroTablero, {
      type: "NAV",
      pantalla: "agenda",
    });
    const next = reduceAppState(enAgenda, {
      type: "ABRIR_VENTANA",
      ventana: "cita",
      bloqueHora: "10:00",
    });
    expect(next.ventana).toBe("cita");
  });

  it("guardar cita → ventana vacía", () => {
    let s = reduceAppState(initialDentroTablero, {
      type: "NAV",
      pantalla: "agenda",
    });
    s = reduceAppState(s, { type: "ABRIR_VENTANA", ventana: "cita" });
    s = reduceAppState(s, { type: "CITA_GUARDADA" });
    expect(s.ventana).toBe("");
  });
});
