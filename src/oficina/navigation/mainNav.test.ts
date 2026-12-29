// @vitest-environment node
/**
 * plan-mvp.md §5 Fase 0 — navegación MVP sin embudo de ventas.
 */
import { describe, expect, it } from "vitest";

import {
  mainNavItems,
  navExcluyeCrmVentas,
  pantallaDesdeRuta,
} from "@/oficina/navigation/mainNav";

describe("barra principal Oficina al día", () => {
  it("muestra Tablero, Base de datos, Cartera, Abonos, Agenda en orden", () => {
    expect(mainNavItems.map((i) => i.etiqueta)).toEqual([
      "Tablero",
      "Base de datos",
      "Cartera",
      "Abonos",
      "Agenda",
    ]);
  });

  it("no incluye deals, companies ni pipeline", () => {
    expect(navExcluyeCrmVentas()).toBe(true);
    const labels = mainNavItems.map((i) => i.etiqueta.toLowerCase()).join(" ");
    expect(labels).not.toMatch(/deal|negocio|company|empresa|pipeline|embudo/i);
  });

  it("cada pantalla tiene una ruta de React Router", () => {
    expect(pantallaDesdeRuta("/")).toBe("tablero");
    expect(pantallaDesdeRuta("/tablero")).toBe("tablero");
    expect(pantallaDesdeRuta("/base")).toBe("base");
    expect(pantallaDesdeRuta("/cartera")).toBe("cartera");
    expect(pantallaDesdeRuta("/abonos")).toBe("abonos");
    expect(pantallaDesdeRuta("/agenda")).toBe("agenda");
  });
});
