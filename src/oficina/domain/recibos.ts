function numeroDeRecibo(texto: string): number {
  const m = String(texto).match(/(\d+)/);
  return m ? Number(m[1]) : 0;
}

export function puedeReusarNumeroRecibo(
  numero: string,
  historial: string[],
): boolean {
  return !historial.includes(numero);
}

export function numerosReciboNuncaReutilizados(numeros: string[]): boolean {
  return new Set(numeros).size === numeros.length;
}

export function reciboPendienteDeReemplazo(
  abonos: {
    estado?: string;
    numeroRecibo?: string;
    reemplazaRecibo?: string | null;
  }[],
): string | null {
  const reemplazados = new Set(
    abonos.map((a) => a.reemplazaRecibo).filter((n): n is string => Boolean(n)),
  );
  const pendientes = abonos.filter(
    (a) =>
      a.estado === "anulado" &&
      a.numeroRecibo &&
      !reemplazados.has(a.numeroRecibo),
  );
  return pendientes.at(-1)?.numeroRecibo ?? null;
}

export function emitirSiguienteRecibo(
  ultimo: string,
  historial: string[],
): string {
  const usados = new Set(historial);
  let n =
    Math.max(numeroDeRecibo(ultimo), ...historial.map(numeroDeRecibo), 0) + 1;
  let candidato = `R-${n}`;
  while (usados.has(candidato) || usados.has(String(n))) {
    n += 1;
    candidato = `R-${n}`;
  }
  return candidato;
}
