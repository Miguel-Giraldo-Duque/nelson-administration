/** Miles con punto, sin símbolo. 2500000 → "2.500.000" */
export function formatCop(n: number): string {
  const neg = n < 0;
  const entero = Math.round(Math.abs(n));
  const cuerpo = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return neg ? `-${cuerpo}` : cuerpo;
}

/** Pesos con signo delante del símbolo. -1600000 → "-$1.600.000" */
export function formatPesos(n: number): string {
  const cuerpo = formatCop(n);
  return cuerpo.startsWith("-") ? `-$${cuerpo.slice(1)}` : `$${cuerpo}`;
}
