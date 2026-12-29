/**
 * plan-mvp.md §3 — botones negros, dorado decorativo.
 */
import { expect, test } from "@playwright/test";

import { COLORS, NAV } from "./constants";
import { loginOficina } from "./login";

test.describe("Oficina — tema visual", () => {
  test("botón Entrar es negro/blanco; dorado no en acciones", async ({
    page,
  }) => {
    await page.goto("/");
    const entrar = page.getByRole("button", { name: /entrar|sign in/i });
    await expect(entrar).toBeVisible();
    const bg = await entrar.evaluate(
      (el) => getComputedStyle(el).backgroundColor,
    );
    expect(bg).toMatch(/rgb\(17, 17, 17\)|rgb\(0, 0, 0\)/);

    const doradoEnBotones = await page.evaluate((_hex) => {
      const buttons = [...document.querySelectorAll("button")];
      return buttons.some((b) => {
        const s = getComputedStyle(b);
        return (
          s.backgroundColor.includes("239") && s.backgroundColor.includes("191")
        );
      });
    }, COLORS.dorado);
    expect(doradoEnBotones).toBe(false);
  });

  test("filete dorado bajo Oficina al día", async ({ page }) => {
    await page.goto("/");
    const marca = page.getByRole("heading", { name: /oficina al día/i });
    await expect(marca).toBeVisible();
    const decor = page.locator('[data-decor="oficina-brand-rule"]');
    await expect(decor).toHaveCSS("background-color", /239|efbf04/i);
  });

  test("navegación activa puede usar dorado; no rellena filas de tabla", async ({
    page,
  }) => {
    await loginOficina(page);
    await page.getByRole("link", { name: NAV[0] }).click();
    const fila = page.locator("table tbody tr").first();
    if (await fila.count()) {
      const bg = await fila.evaluate(
        (el) => getComputedStyle(el).backgroundColor,
      );
      expect(bg).not.toMatch(/239, 191, 4/);
    }
  });
});
