// @vitest-environment node
/**
 * plan-mvp.md §7: misma cifra en ficha, Abonos, Cartera y tablero.
 */
import { describe, expect, it } from "vitest";

import { marina } from "@/oficina/test/fixtures/sampleDay";
import { assertSaldoConsistenteEnPantallas } from "@/oficina/domain/consistencia";
import { createMemoryRepositorio } from "@/oficina/persistence/memoryRepositorio";

describe("consistencia de saldo entre pantallas", () => {
  it("Marina 2026-012: un solo saldo en todas las lecturas", async () => {
    const repo = await createMemoryRepositorio();
    const lecturas = await assertSaldoConsistenteEnPantallas(
      repo,
      marina.procesoPrincipal,
    );
    expect(lecturas.ficha).toBe(marina.saldo);
    expect(lecturas.abonos).toBe(marina.saldo);
    expect(lecturas.cartera).toBe(marina.saldo);
    expect(lecturas.tableroPorCobrarDesglose).toContain(marina.saldo);
  });
});
