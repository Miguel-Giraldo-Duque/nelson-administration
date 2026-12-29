export type ReciboHistoricoInput = {
  numero: string;
  duplicado?: boolean;
  marcaRevision?: boolean;
};

export type ClasificacionReciboHistorico = {
  conservarEnHistorial: true;
  requiereRevision: boolean;
};

export function clasificarReciboHistorico(
  recibo: ReciboHistoricoInput,
): ClasificacionReciboHistorico {
  const numero = String(recibo.numero ?? "").trim();
  const vacioOCero = numero === "" || numero === "0";
  return {
    conservarEnHistorial: true,
    requiereRevision:
      vacioOCero || !!recibo.duplicado || !!recibo.marcaRevision,
  };
}

export type PoliticaRecibosNuevos = {
  reutilizarNumeros: false;
};

export type ResumenCargaExcel = {
  casos: number;
  abonos: number;
  cajaAnio2026: number;
  cajaMesDiciembre2026: number;
  siguienteProceso2027: string;
  politicaRecibosNuevos: PoliticaRecibosNuevos;
};

export type ExcelAbonoFila = {
  proceso: string;
  cedula: string;
  valorProceso: number;
  fecha: string | null;
  numeroRecibo: string;
  valorAbono: number;
  nombre: string;
};

export type ExcelProcesoFila = {
  carpeta: number | null;
  numero: string;
  nombre: string;
  apellidos: string;
  cedula: string;
  correo: string | null;
  telefono: string | null;
  direccion: string | null;
  barrio: string | null;
  clase: string | null;
  valor: number;
  estadoCaso: string;
  comisionista: string | null;
  comision: number;
};

export type ExcelCarga = {
  procesos: ExcelProcesoFila[];
  abonos: ExcelAbonoFila[];
};
