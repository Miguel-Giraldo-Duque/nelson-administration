/**
 * plan-mvp.md §6 cartera/abonos; §4 agenda y cierre; §9 puntos 7–8.
 */
import { expect, test } from "@playwright/test";

import { SAMPLE } from "./constants";
import { loginOficina as login } from "./login";

test.describe("Oficina — cartera, agenda y cierre", () => {
  test("proceso cerrado con saldo no aparece en Cartera; pagado activo en Abonos", async ({
    page,
  }) => {
    await login(page);
    await page.getByRole("link", { name: "Cartera" }).click();
    await expect(page.getByText(/Patricia Gómez/i)).toHaveCount(0);

    await page.getByRole("link", { name: "Abonos" }).click();
    await expect(
      page.getByRole("row", { name: /Camilo Restrepo.*Pagado/i }),
    ).toBeVisible();
  });

  test("agenda: crear cita y copiar aviso", async ({ page }) => {
    await login(page);
    await page.getByRole("link", { name: "Agenda" }).click();
    await page.locator('[data-hora="10:00"]').click();
    await page.getByLabel(/título/i).fill("Audiencia prueba");
    await page.getByLabel(/proceso/i).selectOption({ index: 1 });
    await page.getByRole("button", { name: /guardar/i }).click();
    await expect(page.getByRole("dialog", { name: /cita/i })).toHaveCount(0);
    await page.getByRole("button", { name: "Audiencia prueba" }).click();
    await page.getByRole("button", { name: /aviso/i }).click();
    await expect(
      page.getByText(/Puede copiar este texto a WhatsApp/i),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Copiar" })).toBeVisible();
    await page.getByRole("button", { name: "Ver ficha" }).click();
    await expect(page.locator("aside").getByText(/Avisado/)).toBeVisible();
  });

  test("cerrar proceso lo saca de Cartera; reactivar lo devuelve", async ({
    page,
  }) => {
    await login(page);
    await page.getByRole("link", { name: "Base de datos" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: "Acciones" }).click();
    await page.getByRole("menuitem", { name: /cerrar proceso/i }).click();
    await page.getByRole("button", { name: /sí, cerrar/i }).click();
    await page.getByLabel(/motivo/i).fill("terminó");
    await page.getByRole("button", { name: /cerrar proceso/i }).click();

    await page.getByRole("link", { name: "Cartera" }).click();
    await expect(page.getByRole("row", { name: SAMPLE.proceso })).toHaveCount(
      0,
    );

    await page.getByRole("link", { name: "Base de datos" }).click();
    await page.getByRole("button", { name: /todos/i }).click();
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: /reactivar/i }).click();
    await page.getByRole("link", { name: "Cartera" }).click();
    await expect(page.getByRole("row", { name: SAMPLE.proceso })).toBeVisible();
  });
});
