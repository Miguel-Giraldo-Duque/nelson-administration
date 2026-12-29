import type { Papel } from "./models";

export const PAPELES_PREDIO_INICIAL: Papel[] = [
  { tipo: "poder", estado: "falta" },
  { tipo: "certificado", estado: "falta" },
  { tipo: "plano", estado: "falta" },
  { tipo: "pruebas", estado: "falta" },
];

export function esClasePredio(clase?: string | null): boolean {
  return (clase ?? "").toLowerCase().includes("predio");
}

export function papelesParaClase(clase?: string | null): Papel[] {
  if (!esClasePredio(clase)) return [];
  return PAPELES_PREDIO_INICIAL.map((p) => ({ ...p }));
}
