// @vitest-environment node
/**
 * plan-mvp.md §2: el navegador no asigna el número de recibo.
 */
import { describe, expect, it } from "vitest";

import {
  assertReciboAsignadoEnServidor,
  politicaAsignacionRecibo,
} from "@/oficina/domain/receiptPolicy";

describe("política de asignación de recibos", () => {
  it("solo el servidor/Postgres puede asignar número", () => {
    expect(politicaAsignacionRecibo.permiteAsignacionEnCliente).toBe(false);
    expect(politicaAsignacionRecibo.origenPermitido).toBe("servidor");
  });

  it("rechaza payloads de abono que traen número de recibo del cliente", () => {
    expect(() =>
      assertReciboAsignadoEnServidor({
        valor: 500_000,
        numeroRecibo: "R-999",
        origen: "cliente",
      }),
    ).toThrow(/servidor|cliente|recibo/i);
  });

  it("acepta abono sin número hasta respuesta del servidor", () => {
    expect(() =>
      assertReciboAsignadoEnServidor({
        valor: 500_000,
        origen: "servidor",
      }),
    ).not.toThrow();
  });
});
