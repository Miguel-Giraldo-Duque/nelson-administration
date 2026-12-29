import { copyFile, mkdir } from "node:fs/promises";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import {
  anularAbonoPg,
  oficinaPgHealth,
  readOficinaSnapshot,
  registrarAbonoPg,
  writeOficinaSnapshot,
} from "./oficina-pg.ts";
import { buildSampleSnapshot } from "../src/oficina/persistence/sampleSnapshot.ts";

const OFICINA_HOY = "2026-12-29";

type Snapshot = Awaited<ReturnType<typeof readOficinaSnapshot>>;

function saldoProceso(p: {
  valor: number;
  abonos: Array<{ valor: number; estado: string }>;
}): number {
  return (
    p.valor -
    p.abonos
      .filter((a) => a.estado === "valido")
      .reduce((s, a) => s + a.valor, 0)
  );
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (c) => chunks.push(c as Buffer));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
    req.on("error", reject);
  });
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(body));
}

export function oficinaApiMiddleware() {
  return async (
    req: IncomingMessage,
    res: ServerResponse,
    next: () => void,
  ) => {
    const url = req.url?.split("?")[0] ?? "";
    if (!url.startsWith("/oficina/api/")) return next();

    try {
      if (req.method === "GET" && url === "/oficina/api/health") {
        const ok = await oficinaPgHealth();
        return send(res, ok ? 200 : 503, { ok });
      }

      if (req.method === "GET" && url === "/oficina/api/snapshot") {
        const snap = await readOficinaSnapshot();
        return send(res, 200, snap);
      }

      if (req.method === "PUT" && url === "/oficina/api/snapshot") {
        const snap = JSON.parse(await readBody(req)) as NonNullable<Snapshot>;
        await writeOficinaSnapshot(snap);
        return send(res, 200, { ok: true });
      }

      if (req.method === "POST" && url === "/oficina/api/seed-sample") {
        const snap = buildSampleSnapshot();
        await writeOficinaSnapshot(snap);
        return send(res, 200, snap);
      }

      if (req.method === "POST" && url === "/oficina/api/respaldar-excel") {
        const origen = path.resolve(process.cwd(), "BASE DE DATOS 2026.xlsm");
        const dir = path.resolve(process.cwd(), "respaldos");
        await mkdir(dir, { recursive: true });
        const destino = path.join(
          dir,
          `BASE DE DATOS 2026-${OFICINA_HOY}.xlsm`,
        );
        await copyFile(origen, destino);
        return send(res, 200, { ok: true, respaldo: destino });
      }

      if (req.method === "POST" && url === "/oficina/api/registrar-abono") {
        const input = JSON.parse(await readBody(req)) as {
          procesoId: string;
          valor: number;
          reemplazaRecibo?: string | null;
        };
        const out = await registrarAbonoPg(input);
        const proceso = out.snapshot.procesos.find((p) =>
          p.abonos.some((a) => a.id === out.abonoId),
        );
        const abono = proceso?.abonos.find((a) => a.id === out.abonoId);
        const cliente = out.snapshot.clientes.find(
          (c) => c.id === proceso?.clienteId,
        );
        if (!proceso || !abono) {
          return send(res, 500, { error: "abono no quedó en el snapshot" });
        }
        return send(res, 200, {
          snapshot: out.snapshot,
          abono,
          recibo: {
            numero: out.numero,
            reemplaza: input.reemplazaRecibo ?? null,
            nombre: cliente?.nombre ?? "",
            cedula: cliente?.cedula ?? "",
            proceso: proceso.numero,
            valor: input.valor,
            saldo: saldoProceso(proceso),
            fecha: OFICINA_HOY,
          },
        });
      }

      if (req.method === "POST" && url === "/oficina/api/anular-abono") {
        const input = JSON.parse(await readBody(req)) as {
          abonoId: string;
          motivo: string;
        };
        const snapshot = await anularAbonoPg(input);
        let abono = null;
        for (const p of snapshot.procesos) {
          const found = p.abonos.find((a) => a.id === input.abonoId);
          if (found) {
            abono = found;
            break;
          }
        }
        return send(res, 200, { snapshot, abono });
      }

      return next();
    } catch (e) {
      return send(res, 500, {
        error: e instanceof Error ? e.message : String(e),
      });
    }
  };
}
