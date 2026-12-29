/**
 * plan-mvp.md §6 — humo E2E por intención (complementa src/oficina/intention).
 */
import { expect, test } from "@playwright/test";

import { SAMPLE } from "./constants";
import { loginOficina as login } from "./login";

test.describe("Oficina — intenciones §6", () => {
  test("caja y por cobrar se leen como dos cifras en Hoy", async ({ page }) => {
    await login(page);
    const caja = page.getByTestId("tablero-caja");
    const cobrar = page.getByTestId("tablero-por-cobrar");
    await expect(caja).toBeVisible();
    await expect(cobrar).toBeVisible();
    const cajaText = await caja.innerText();
    const cobrarText = await cobrar.innerText();
    expect(cajaText).not.toBe(cobrarText);
  });

  test("recibo tras abonar incluye número y saldo; descargar/copiar disponibles", async ({
    page,
  }) => {
    await login(page);
    await page.getByRole("link", { name: "Cartera" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page
      .getByRole("row", { name: SAMPLE.proceso })
      .getByRole("button", { name: /abonar/i })
      .click();
    await page.getByLabel(/valor|abono/i).fill("100000");
    await page.getByRole("button", { name: /confirmar/i }).click();
    const dialog = page.getByRole("dialog", { name: /recibo/i });
    await expect(dialog.getByText(/^R-/)).toBeVisible();
    await expect(dialog.getByText(/saldo/i)).toBeVisible();
    await expect(
      dialog.getByRole("button", { name: /descargar|copiar/i }),
    ).toBeVisible();
  });
});
