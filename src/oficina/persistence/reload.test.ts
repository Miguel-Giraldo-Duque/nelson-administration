// @vitest-environment node
/**
 * plan-mvp.md §5 Fase 1 / §6 persistencia tras recargar.
 */
import { describe, expect, it } from "vitest";

import { marina } from "@/oficina/test/fixtures/sampleDay";
import {
  hydrateOficinaStore,
  persistOficinaStore,
  type OficinaStoreSnapshot,
} from "@/oficina/persistence/store";

describe("persistencia al recargar", () => {
  it("snapshot conserva abonos, anulaciones, cuotas y citas", async () => {
    const snapshot: OficinaStoreSnapshot = await hydrateOficinaStore();
    expect(snapshot.procesos.length).toBeGreaterThan(0);
    const m = snapshot.procesos.find(
      (p) => p.numero === marina.procesoPrincipal,
    );
    expect(m).toBeDefined();
    expect(m!.abonos.some((a) => a.numeroRecibo === "R-204")).toBe(true);

    await persistOficinaStore(snapshot);
    const again = await hydrateOficinaStore();
    expect(again).toEqual(snapshot);
  });
});
