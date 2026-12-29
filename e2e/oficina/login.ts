import type { Page } from "@playwright/test";

/** Fresh sample day: empty localStorage and Postgres seed, then login. */
export async function loginOficina(page: Page) {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.removeItem("oficina-app");
    localStorage.removeItem("oficina-auth");
  });
  await page.request.post("/oficina/api/seed-sample");
  await page.goto("/");
  await page
    .getByLabel(/clave|contraseña|password/i)
    .fill(process.env.OFICINA_E2E_PASSWORD ?? "nelson");
  await page.getByRole("button", { name: /entrar|sign in/i }).click();
  await page.getByRole("heading", { name: /hoy|tablero/i }).waitFor();
}
