/**
 * plan-mvp.md §6 seguir mañana; §9 punto 9.
 */
import { expect, test, type Page } from "@playwright/test";

import { SAMPLE } from "./constants";

import { loginOficina } from "./login";

async function login(page: Page) {
  await page.goto("/");
  await page
    .getByLabel(/clave|contraseña|password/i)
    .fill(process.env.OFICINA_E2E_PASSWORD ?? "nelson");
  await page.getByRole("button", { name: /entrar|sign in/i }).click();
}

test.describe("Oficina — persistencia tras recargar", () => {
  test("abono, anulación, cuotas, cita y cierre sobreviven reload", async ({
    page,
  }) => {
    await loginOficina(page);
    await page.getByRole("link", { name: "Base de datos" }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await page.getByRole("button", { name: "Abonar" }).click();
    await page.getByLabel(/valor|abono/i).fill("50000");
    await page.getByRole("button", { name: /confirmar/i }).click();
    await page.getByRole("button", { name: /cerrar/i }).click();

    await page.getByRole("button", { name: "Pagos" }).click();
    await page
      .getByRole("row", { name: SAMPLE.reciboAnular })
      .getByRole("button", { name: "Anular" })
      .click();
    await page.getByLabel(/motivo/i).fill("Corrección");
    await page.getByRole("button", { name: /confirmar/i }).click();
    await page.getByLabel(/cuotas pendientes/i).fill("4");
    await page
      .locator("aside")
      .getByRole("button", { name: "Guardar" })
      .click();

    await page.getByRole("button", { name: "Ficha" }).click();
    await page.getByRole("button", { name: "Acciones" }).click();
    await page.getByRole("menuitem", { name: /agendar/i }).click();
    await page.getByLabel(/título/i).fill("Cita persistente");
    await page
      .getByRole("dialog", { name: /cita/i })
      .getByRole("button", { name: "Guardar" })
      .click();
    await expect(page.getByRole("dialog", { name: /cita/i })).toHaveCount(0);

    await page.getByRole("button", { name: "Acciones" }).click();
    await page.getByRole("menuitem", { name: /cerrar proceso/i }).click();
    await page.getByRole("button", { name: /sí, cerrar/i }).click();
    await page.getByLabel(/motivo/i).fill("terminó");
    await page.getByRole("button", { name: /cerrar proceso/i }).click();

    await page.reload();
    const clave = page.getByLabel(/clave|contraseña|password/i);
    if (await clave.isVisible().catch(() => false)) {
      await login(page);
    }
    await page.getByRole("link", { name: "Base de datos" }).click();
    await page.getByRole("button", { name: /^Todos$/ }).click();
    await page
      .getByPlaceholder(/nombre|cédula|buscar/i)
      .fill(SAMPLE.marinaNombre);
    await page.getByRole("row", { name: SAMPLE.proceso }).click();
    await expect(
      page.locator("aside").getByText("Cita persistente"),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /reactivar/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Pagos" }).click();
    await expect(page.getByRole("cell", { name: "$50.000" })).toBeVisible();
    await expect(
      page
        .getByRole("row", { name: SAMPLE.reciboAnular })
        .getByText(/anulado/i),
    ).toBeVisible();
    await expect(page.getByLabel(/cuotas pendientes/i)).toHaveValue("4");

    await page.getByRole("link", { name: "Cartera" }).click();
    await expect(page.getByRole("row", { name: SAMPLE.proceso })).toHaveCount(
      0,
    );
  });
});
