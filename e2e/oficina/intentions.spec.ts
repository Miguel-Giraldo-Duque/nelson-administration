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
    await page.getByRole("button", { name: "Nuevo abono" }).click();
    await expect(
      page.getByRole("button", {
        name: /Marina Castaño · 2026-012 · último 2026-09-20/,
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "×" }).click();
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

  test("nuevo proceso con abono inicial abre el recibo", async ({ page }) => {
    await login(page);
    await page.getByRole("button", { name: "Nuevo proceso" }).click();
    const alta = page.getByRole("dialog", { name: /nuevo proceso/i });
    await alta.locator("input").nth(0).fill("Cliente Nuevo");
    await alta.locator("input").nth(1).fill("1099887766");
    await alta.locator("input").nth(2).fill("3000000000");
    await alta.locator("input").nth(5).fill("Laureles");
    await alta.getByRole("button", { name: "Siguiente" }).click();
    await alta.locator("input").nth(0).fill("DIVORCIO");
    await alta.locator("input").nth(1).fill("1000000");
    await alta.locator("input").nth(2).fill("250000");
    await alta.locator("input").nth(3).fill("100000");
    await alta.getByRole("button", { name: "Siguiente" }).click();
    await expect(alta.getByText("Proceso 2026-015")).toBeVisible();
    await alta.locator("input").fill("Pérez");
    await alta.getByRole("button", { name: "Guardar" }).click();
    const recibo = page.getByRole("dialog", { name: /recibo/i });
    await expect(recibo).toBeVisible();
    await expect(recibo.getByText(/^R-/)).toBeVisible();
    await expect(recibo.getByText(/Cliente Nuevo/)).toBeVisible();
    await recibo.getByRole("button", { name: "Cerrar" }).click();
    await expect(
      page.getByRole("heading", { name: "Base de datos" }),
    ).toBeVisible();
    await expect(
      page.locator("aside").getByText("Cliente Nuevo"),
    ).toBeVisible();
    await expect(
      page.locator("aside").getByText(/Saldo \$900\.000/),
    ).toBeVisible();
    await expect(
      page.locator("aside").getByText(/Siguiente cuota/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Ficha" }).click();
    await expect(
      page.locator("aside").getByText("Comisionista Pérez"),
    ).toBeVisible();
    await expect(
      page.locator("aside").getByText("Barrio Laureles"),
    ).toBeVisible();
    await expect(
      page.locator("aside").getByText("Proceso 2026-015"),
    ).toBeVisible();
  });
});
