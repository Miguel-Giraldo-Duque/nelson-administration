import type { ReciboEmitido } from "@/oficina/domain/models";
import type { OficinaStoreSnapshot } from "@/oficina/domain/models";
import type { RepositorioOficina } from "@/oficina/domain/oficinaRepository";
import { createMemoryRepositorio } from "@/oficina/persistence/memoryRepositorio";
import { buildSampleSnapshot } from "@/oficina/persistence/sampleSnapshot";
import { persistOficinaStore } from "@/oficina/persistence/store";

const PERSIST_KEY = "oficina-app";

async function api<T>(
  path: string,
  init?: RequestInit,
): Promise<{ ok: boolean; status: number; data: T }> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json()) as T;
  return { ok: res.ok, status: res.status, data };
}

function replaceSnap(
  target: OficinaStoreSnapshot,
  source: OficinaStoreSnapshot,
) {
  target.clientes = source.clientes;
  target.procesos = source.procesos;
  target.agenda = source.agenda;
  target.consecutivos = source.consecutivos;
  target.cajaAbonos = source.cajaAbonos;
}

export async function createAppRepositorio(): Promise<RepositorioOficina> {
  let ls: OficinaStoreSnapshot | null = null;
  try {
    const raw = localStorage.getItem(PERSIST_KEY);
    if (raw) ls = JSON.parse(raw) as OficinaStoreSnapshot;
  } catch {
    ls = null;
  }

  try {
    const health = await api<{ ok: boolean }>("/oficina/api/health");
    if (!health.ok || !health.data.ok) throw new Error("pg down");

    let snap: OficinaStoreSnapshot;
    if (ls?.procesos?.length) {
      const db = await api<OficinaStoreSnapshot | null>(
        "/oficina/api/snapshot",
      );
      if (db.ok && db.data && db.data.procesos?.length) {
        snap = db.data;
      } else {
        snap = ls;
        await api("/oficina/api/snapshot", {
          method: "PUT",
          body: JSON.stringify(snap),
        });
      }
    } else {
      const db = await api<OficinaStoreSnapshot | null>(
        "/oficina/api/snapshot",
      );
      if (db.ok && db.data && db.data.procesos?.length) {
        snap = db.data;
      } else {
        snap = buildSampleSnapshot();
        await api("/oficina/api/snapshot", {
          method: "PUT",
          body: JSON.stringify(snap),
        });
      }
    }

    await persistOficinaStore(snap, PERSIST_KEY);
    const live = structuredClone(snap);
    const repo = await createMemoryRepositorio({
      persistKey: PERSIST_KEY,
      snapshot: live,
      onCommit: async (s) => {
        const saved = await api<{ ok?: boolean; error?: string }>(
          "/oficina/api/snapshot",
          {
            method: "PUT",
            body: JSON.stringify(s),
          },
        );
        if (!saved.ok) {
          throw new Error(saved.data.error || "No se pudo guardar la oficina");
        }
      },
    });

    repo.registrarAbonoEnServidor = async (input) => {
      const res = await api<{
        snapshot: OficinaStoreSnapshot;
        abono: OficinaStoreSnapshot["procesos"][0]["abonos"][0];
        recibo: ReciboEmitido;
        error?: string;
      }>("/oficina/api/registrar-abono", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        throw new Error(res.data.error || "No se pudo registrar el abono");
      }
      replaceSnap(live, res.data.snapshot);
      await persistOficinaStore(live, PERSIST_KEY);
      return { abono: res.data.abono, recibo: res.data.recibo };
    };

    repo.anularAbonoEnServidor = async (input) => {
      const res = await api<{
        snapshot: OficinaStoreSnapshot;
        abono: OficinaStoreSnapshot["procesos"][0]["abonos"][0];
        error?: string;
      }>("/oficina/api/anular-abono", {
        method: "POST",
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        throw new Error(res.data.error || "No se pudo anular el abono");
      }
      replaceSnap(live, res.data.snapshot);
      await persistOficinaStore(live, PERSIST_KEY);
      return res.data.abono;
    };

    return repo;
  } catch {
    return createMemoryRepositorio({ persistKey: PERSIST_KEY });
  }
}

export async function persistSnapshotEverywhere(
  snap: OficinaStoreSnapshot,
): Promise<void> {
  await persistOficinaStore(snap, PERSIST_KEY);
  try {
    await api("/oficina/api/snapshot", {
      method: "PUT",
      body: JSON.stringify(snap),
    });
  } catch {
    /* pg opcional */
  }
}
