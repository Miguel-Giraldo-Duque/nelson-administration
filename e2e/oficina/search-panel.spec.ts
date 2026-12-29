/**
 * plan-mvp.md §4 búsqueda y panel; §3 Fase 3; §9 puntos 2–3.
 */
import { expect, test } from "@playwright/test";

import { SAMPLE } from "./constants";
import { loginOficina as login } from "./login";

test.describe("Oficina — búsqueda y panel", () => {
  test.beforeEach(async ({ page }) => {
    await login(page);
    await page.getByRole("link", { name: "Base de datos" }).click();
  });

  test("búsqueda 42118776 deja solo Elena Vargas", async ({ page }) => {
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.elenaCedula);
    await expect(
      page.getByRole("row", { name: new RegExp(SAMPLE.elenaNombre) }),
    ).toBeVisible();
    await expect(
      page.getByRole("row", { name: /Marina Castaño/i }),
    ).toHaveCount(0);
  });

  test("abrir Marina muestra procesos 2026-012 y 2026-014", async ({
    page,
  }) => {
    await page.getByPlaceholder(/nombre|cédula|buscar/i).fill("Marina");
    await page
      .getByRole("row", { name: /Marina Castaño/i })
      .first()
      .click();
    await expect(page.getByRole("button", { name: "2026-012" })).toBeVisible();
    await expect(page.getByRole("button", { name: "2026-014" })).toBeVisible();
    await expect(
      page.locator("aside").getByText("Barrio Laureles"),
    ).toBeVisible();
    await expect(page.locator("aside").getByText(/Sin aviso/)).toBeVisible();
    await page.getByRole("button", { name: "2026-014" }).click();
    await expect(page.locator("aside").getByText("Sin fecha")).toBeVisible();
    await expect(
      page.locator("aside").getByRole("button", { name: "Agendar" }),
    ).toBeVisible();
  });

  test("Ficha ↔ Pagos y salto al otro proceso del cliente", async ({
    page,
  }) => {
    await page.getByPlaceholder(/nombre|cédula|buscar/i).fill("Marina");
    await page
      .getByRole("row", { name: /Marina Castaño/i })
      .first()
      .click();
    await page.getByRole("button", { name: "Pagos" }).click();
    await expect(
      page
        .getByRole("row", { name: SAMPLE.proceso })
        .getByText(SAMPLE.saldoTexto),
    ).toBeVisible();
    await expect(
      page.locator("aside").getByText(SAMPLE.saldoTexto),
    ).toBeVisible();
    await page.getByRole("button", { name: "2026-014" }).click();
    await expect(page.getByRole("button", { name: "Pagos" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });
});
