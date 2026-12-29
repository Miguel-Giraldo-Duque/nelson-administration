/**
 * plan-mvp.md §4 entrada/navegación; §5 Fase 0; §6 entrar y ver oficina.
 */
import { expect, test } from "@playwright/test";

import { CRM_NAV_FORBIDDEN, NAV } from "./constants";
import { loginOficina } from "./login";

test.describe("Oficina — login y navegación", () => {
  test("entrar con clave muestra tablero Hoy y barra de cinco pantallas", async ({
    page,
  }) => {
    await loginOficina(page);
    await expect(
      page.getByRole("heading", { name: /hoy|tablero/i }),
    ).toBeVisible();
    for (const item of NAV) {
      await expect(page.getByRole("link", { name: item })).toBeVisible();
    }
    await expect(page.getByText(CRM_NAV_FORBIDDEN)).toHaveCount(0);
  });

  test("clave vacía no entra al tablero", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /entrar|sign in/i }).click();
    await expect(
      page.getByRole("heading", { name: /hoy|tablero/i }),
    ).not.toBeVisible();
  });

  test("recorrer las cinco pantallas y salir (§9 revisión punto 1)", async ({
    page,
  }) => {
    await loginOficina(page);

    for (const item of NAV) {
      await page.getByRole("link", { name: item }).click();
      await expect(
        page.getByRole("heading", { name: new RegExp(item, "i") }),
      ).toBeVisible();
    }

    await page.getByRole("button", { name: /salir|sign out/i }).click();
    await expect(
      page.getByRole("heading", { name: /oficina al día/i }),
    ).toBeVisible();
  });
});
