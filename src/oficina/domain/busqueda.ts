import type { Cliente, Proceso } from "@/oficina/test/types/domain";

export function normalizarCedula(cedula: string): string {
  return String(cedula ?? "").replace(/\D/g, "");
}

function coincide(termino: string, cliente: Cliente): boolean {
  const t = termino.trim().toLowerCase();
  if (!t) return true;
  const nombre = cliente.nombre.toLowerCase();
  if (nombre.includes(t)) return true;
  const q = normalizarCedula(termino);
  if (q && normalizarCedula(cliente.cedula).includes(q)) return true;
  return false;
}

function coincideProceso(
  termino: string,
  proceso: { numero?: string; carpeta?: number | null },
): boolean {
  const t = termino.trim().toLowerCase();
  if (!t) return false;
  if (proceso.numero?.toLowerCase().includes(t)) return true;
  if (proceso.carpeta != null && String(proceso.carpeta).includes(t)) {
    return true;
  }
  return false;
}

export function buscarProcesosPorCliente<
  C extends Cliente,
  P extends Proceso & { carpeta?: number | null },
>(termino: string, clientes: C[], procesos: P[]): P[] {
  const ids = new Set(
    clientes.filter((c) => coincide(termino, c)).map((c) => c.id),
  );
  return procesos.filter(
    (p) => ids.has(p.clienteId) || coincideProceso(termino, p),
  );
}
