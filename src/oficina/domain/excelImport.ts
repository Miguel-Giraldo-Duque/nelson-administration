import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import {
  type ExcelAbonoFila,
  type ExcelCarga,
  type ResumenCargaExcel,
} from "@/oficina/domain/excelClassify";

export {
  clasificarReciboHistorico,
  type ReciboHistoricoInput,
  type ClasificacionReciboHistorico,
  type PoliticaRecibosNuevos,
  type ResumenCargaExcel,
  type ExcelAbonoFila,
  type ExcelProcesoFila,
  type ExcelCarga,
} from "@/oficina/domain/excelClassify";

const execFileAsync = promisify(execFile);

function scriptPath(): string {
  const here = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(here, "../../../scripts/cargar-excel-oficina.py");
}

export async function cargarExcel(excelPath: string): Promise<ExcelCarga> {
  const { stdout } = await execFileAsync("python3", [scriptPath(), excelPath], {
    maxBuffer: 32 * 1024 * 1024,
  });
  return JSON.parse(stdout) as ExcelCarga;
}

function sumaAbonos(
  abonos: ExcelAbonoFila[],
  anio: number,
  mes?: number,
): number {
  let total = 0;
  for (const a of abonos) {
    if (!a.fecha) continue;
    const d = new Date(a.fecha);
    if (d.getUTCFullYear() !== anio) continue;
    if (mes != null && d.getUTCMonth() + 1 !== mes) continue;
    total += a.valorAbono;
  }
  return total;
}

export async function resumirCargaExcel(
  excelPath: string,
): Promise<ResumenCargaExcel> {
  const carga = await cargarExcel(excelPath);
  return {
    casos: carga.procesos.length,
    abonos: carga.abonos.length,
    cajaAnio2026: sumaAbonos(carga.abonos, 2026),
    cajaMesDiciembre2026: sumaAbonos(carga.abonos, 2026, 12),
    siguienteProceso2027: "001",
    politicaRecibosNuevos: { reutilizarNumeros: false },
  };
}
