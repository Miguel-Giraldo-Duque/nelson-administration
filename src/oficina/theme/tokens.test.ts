// @vitest-environment node
/**
 * plan-mvp.md §3 color — dorado decorativo, acciones negro/blanco.
 */
import { describe, expect, it } from "vitest";

import { oficinaTheme } from "@/oficina/theme/tokens";

describe("tokens de color Oficina al día", () => {
  it("dorado #EFBF04 solo en decoración", () => {
    expect(oficinaTheme.decoracion.dorado).toBe("#EFBF04");
    expect(oficinaTheme.accion.primario.fondo).not.toBe("#EFBF04");
    expect(oficinaTheme.accion.secundario.fondo).not.toBe("#EFBF04");
    expect(oficinaTheme.accion.peligro.fondo).not.toBe("#EFBF04");
  });

  it("acción principal negro sobre blanco", () => {
    expect(oficinaTheme.accion.primario.fondo.toLowerCase()).toMatch(
      /#111111|#000000|black/i,
    );
    expect(oficinaTheme.accion.primario.texto.toLowerCase()).toMatch(
      /#ffffff|white/i,
    );
    expect(oficinaTheme.fondo).toMatch(/#ffffff|white/i);
  });

  it("usos decorativos del dorado están listados y no incluyen botones", () => {
    const usos = oficinaTheme.decoracion.usosDorado.join(" ").toLowerCase();
    expect(usos).toMatch(/filete|pestaña|recibo|agenda/);
    expect(usos).not.toMatch(/botón|button/);
  });
});
