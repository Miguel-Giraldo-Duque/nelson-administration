/** Browser stub — real parser lives in excelImport.ts (Node). */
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

export async function cargarExcel(_excelPath: string): Promise<never> {
  throw new Error("La carga Excel corre en Node, no en el navegador");
}

export async function resumirCargaExcel(_excelPath: string): Promise<never> {
  throw new Error("La carga Excel corre en Node, no en el navegador");
}
