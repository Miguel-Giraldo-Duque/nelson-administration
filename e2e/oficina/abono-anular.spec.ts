/**
 * plan-mvp.md §4 abono/recibo/anular; §5 Fases 4–5; §9 puntos 4–6.
 */
import { expect, test } from "@playwright/test";

import { SAMPLE } from "./constants";
import { loginOficina as login } from "./login";

test.describe("Oficina — abono y anulación", () => {
  test("registrar abono refleja saldo en ficha, Abonos, Cartera y tablero", async ({
    page,
  }) => {
    await login(page);
    await page.getByRole("link", { name: "Base de datos" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: "Abonar" }).click();
    await page.getByLabel(/valor|abono/i).fill("100000");
    await page.getByRole("button", { name: /confirmar/i }).click();
    await expect(page.getByRole("dialog", { name: /recibo/i })).toBeVisible();
    await page.getByRole("button", { name: /cerrar/i }).click();

    const saldoEsperado = "2.400.000";
    for (const destino of [
      "Base de datos",
      "Abonos",
      "Cartera",
      "Tablero",
    ] as const) {
      await page.getByRole("link", { name: destino }).click();
      await expect(page.getByText(saldoEsperado).first()).toBeVisible();
    }
  });

  test("anular R-204 sube saldo a 3.000.000 en las mismas pantallas", async ({
    page,
  }) => {
    await login(page);
    await page.getByRole("link", { name: "Base de datos" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: "Pagos" }).click();
    await page
      .getByRole("row", { name: SAMPLE.reciboAnular })
      .getByRole("button", { name: "Anular" })
      .click();
    await page.getByLabel(/motivo/i).fill("Corrección");
    await page.getByRole("button", { name: /confirmar|sí/i }).click();

    await expect(page.getByText("3.000.000").first()).toBeVisible();
    await page.getByRole("link", { name: "Cartera" }).click();
    await expect(page.getByText("3.000.000").first()).toBeVisible();

    await page.getByRole("link", { name: "Base de datos" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: "Abonar" }).click();
    await page.getByLabel(/valor|abono/i).fill("500000");
    await page.getByRole("button", { name: /confirmar/i }).click();
    const recibo = page.getByRole("dialog", { name: /recibo/i });
    await expect(recibo.getByText(/Reemplaza R-204/)).toBeVisible();
    await expect(recibo.getByText(/^R-/)).toBeVisible();
  });

  test("cambiar cuotas pendientes no abre recibo nuevo", async ({ page }) => {
    await login(page);
    await page.getByRole("link", { name: "Base de datos" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: "Pagos" }).click();
    await page.getByLabel(/cuotas pendientes|cuotas que faltan/i).fill("4");
    await expect(
      page.getByLabel(/cuotas pendientes|cuotas que faltan/i),
    ).toHaveValue("4");
    await page.getByRole("button", { name: /confirmar|guardar/i }).click();
    await expect(page.getByRole("dialog", { name: /recibo/i })).toHaveCount(0);
    await expect(page.getByText(/Cuota que resulta: \$625\.000/)).toBeVisible();
    await expect(
      page.locator("aside").getByText(SAMPLE.saldoTexto),
    ).toBeVisible();
    await expect(
      page.getByRole("row", { name: SAMPLE.reciboAnular }),
    ).toBeVisible();
  });
});
