// @vitest-environment node
/**
 * plan-mvp.md §4 — Entrada y navegación
 */
import { describe, expect, it } from "vitest";

import {
  initialDentroTablero,
  initialFuera,
} from "@/oficina/test/types/appState";
import { reduceAppState, type AppEvent } from "@/oficina/state/reducer";

describe("§4 entrada y navegación", () => {
  it("clave correcta → sesión dentro, pantalla tablero", () => {
    const next = reduceAppState(initialFuera, {
      type: "LOGIN",
      claveValida: true,
    });
    expect(next.sesion).toBe("dentro");
    expect(next.pantalla).toBe("tablero");
  });

  it("clave vacía o mala → sigue fuera", () => {
    for (const claveValida of [false]) {
      const next = reduceAppState(initialFuera, { type: "LOGIN", claveValida });
      expect(next.sesion).toBe("fuera");
    }
  });

  it("desde tablero → Cartera", () => {
    const next = reduceAppState(initialDentroTablero, {
      type: "NAV",
      pantalla: "cartera",
    });
    expect(next.pantalla).toBe("cartera");
    expect(next.panel).toBe("");
  });

  it("Salir → sesión fuera", () => {
    const next = reduceAppState(initialDentroTablero, { type: "LOGOUT" });
    expect(next.sesion).toBe("fuera");
  });

  it("tablero periodo anio → Este mes → periodo mes", () => {
    let s = initialDentroTablero;
    s = reduceAppState(s, { type: "SET_PERIODO", periodo: "mes" });
    expect(s.periodo).toBe("mes");
  });

  it("atajos del tablero a base, cartera y agenda", () => {
    const eventos: AppEvent[] = [
      { type: "ATAJO_TABLERO", destino: "base" },
      { type: "ATAJO_TABLERO", destino: "cartera" },
      { type: "ATAJO_TABLERO", destino: "agenda" },
    ];
    const pantallas = eventos.map(
      (e) => reduceAppState(initialDentroTablero, e).pantalla,
    );
    expect(pantallas).toEqual(["base", "cartera", "agenda"]);
  });

  it("Casos activos abre base con alcance activos", () => {
    const next = reduceAppState(initialDentroTablero, {
      type: "ATAJO_TABLERO",
      destino: "base",
    });
    expect(next.alcance).toBe("activos");
  });
});
