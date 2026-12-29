import { OFICINA_HOY } from "@/oficina/domain/oficinaRepository";

export function anioDeOficina(hoy: string = OFICINA_HOY): number {
  return Number(hoy.slice(0, 4));
}

export function parseNumeroProceso(
  numero: string,
): { anio: number; seq: number } | null {
  const m = String(numero)
    .trim()
    .match(/^(\d{4})-(\d+)$/);
  if (!m) return null;
  return { anio: Number(m[1]), seq: Number(m[2]) };
}

/** Siguiente número del año: max existente + 1, o 001 si el año está vacío. */
export function siguienteNumeroProceso(args: {
  anio: number;
  numerosExistentes: string[];
}): string {
  let max = 0;
  const prefix = `${args.anio}-`;
  for (const n of args.numerosExistentes) {
    if (!n.startsWith(prefix)) continue;
    const parsed = parseNumeroProceso(n);
    if (parsed && parsed.seq > max) max = parsed.seq;
  }
  return `${args.anio}-${String(max + 1).padStart(3, "0")}`;
}

export function ultimoNumeroProceso(numeros: string[]): string {
  let bestAnio = 0;
  let bestSeq = 0;
  for (const n of numeros) {
    const parsed = parseNumeroProceso(n);
    if (!parsed) continue;
    if (
      parsed.anio > bestAnio ||
      (parsed.anio === bestAnio && parsed.seq > bestSeq)
    ) {
      bestAnio = parsed.anio;
      bestSeq = parsed.seq;
    }
  }
  if (!bestAnio) return `${anioDeOficina()}-000`;
  return `${bestAnio}-${String(bestSeq).padStart(3, "0")}`;
}

export function siguienteNumeroProcesoAnual(args: {
  anio: number;
  ultimoDelAnioAnterior: string;
}): string {
  void args.ultimoDelAnioAnterior;
  return siguienteNumeroProceso({ anio: args.anio, numerosExistentes: [] });
}
