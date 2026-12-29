import type { Papel } from "./models";

export const PAPELES_PREDIO_INICIAL: Papel[] = [
  { tipo: "poder", estado: "falta" },
  { tipo: "certificado", estado: "falta" },
  { tipo: "plano", estado: "falta" },
  { tipo: "pruebas", estado: "falta" },
];

export function etiquetaPapel(tipo: Papel["tipo"]): string {
  if (tipo === "certificado") return "certificado de tradición";
  if (tipo === "pruebas") return "pruebas de posesión";
  return tipo;
}

export function etiquetaEstadoPapel(estado: Papel["estado"]): string {
  if (estado === "archivo") return "archivo de muestra";
  return estado;
}

export function esClasePredio(clase?: string | null): boolean {
  return (clase ?? "").toLowerCase().includes("predio");
}

export function papelesParaClase(clase?: string | null): Papel[] {
  if (!esClasePredio(clase)) return [];
  return PAPELES_PREDIO_INICIAL.map((p) => ({ ...p }));
}
