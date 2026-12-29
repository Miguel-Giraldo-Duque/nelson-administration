import type { OficinaStoreSnapshot } from "@/oficina/domain/models";
import { buildSampleSnapshot } from "@/oficina/persistence/sampleSnapshot";

export type { OficinaStoreSnapshot };

const MEMORY_KEY = "__oficina_hydrate__";
const buckets = new Map<string, OficinaStoreSnapshot>();

function clone<T>(value: T): T {
  return structuredClone(value);
}

function readLocal(key: string): OficinaStoreSnapshot | null {
  try {
    if (typeof localStorage === "undefined") return null;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as OficinaStoreSnapshot) : null;
  } catch {
    return null;
  }
}

function writeLocal(key: string, snapshot: OficinaStoreSnapshot): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(key, JSON.stringify(snapshot));
  } catch {
    /* private mode */
  }
}

export function cloneSnapshot(
  snapshot: OficinaStoreSnapshot,
): OficinaStoreSnapshot {
  return clone(snapshot);
}

export async function hydrateOficinaStore(
  persistKey: string = MEMORY_KEY,
): Promise<OficinaStoreSnapshot> {
  const fromMemory = buckets.get(persistKey);
  if (fromMemory) return clone(fromMemory);
  const fromLs = readLocal(persistKey);
  if (fromLs) {
    buckets.set(persistKey, fromLs);
    return clone(fromLs);
  }
  const seed = buildSampleSnapshot();
  buckets.set(persistKey, seed);
  writeLocal(persistKey, seed);
  return clone(seed);
}

export async function persistOficinaStore(
  snapshot: OficinaStoreSnapshot,
  persistKey: string = MEMORY_KEY,
): Promise<void> {
  const copy = clone(snapshot);
  buckets.set(persistKey, copy);
  writeLocal(persistKey, copy);
}

export function resetOficinaStore(persistKey: string = MEMORY_KEY): void {
  buckets.delete(persistKey);
  try {
    if (typeof localStorage !== "undefined")
      localStorage.removeItem(persistKey);
  } catch {
    /* ignore */
  }
}
