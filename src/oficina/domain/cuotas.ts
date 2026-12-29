export function sumaCuotas(cuotas: number[]): number {
  return cuotas.reduce((a, b) => a + b, 0);
}

export function repartirCuotasPendientes(args: {
  saldoPendiente: number;
  cuotasPagadas: number[];
  cuotasPendientes: number;
}): number[] {
  const n = args.cuotasPendientes;
  if (n <= 0) return [];
  const base = Math.floor(args.saldoPendiente / n);
  const plan = Array.from({ length: n }, () => base);
  plan[n - 1] += args.saldoPendiente - base * n;
  return plan;
}
