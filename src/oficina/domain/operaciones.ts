import type { Abono, ReciboEmitido } from "@/oficina/domain/models";
import type { RepositorioOficina } from "@/oficina/domain/oficinaRepository";
import { OFICINA_HOY, saldoProceso } from "@/oficina/domain/oficinaRepository";
import { assertReciboAsignadoEnServidor } from "@/oficina/domain/receiptPolicy";
import { calcularSaldo } from "@/oficina/domain/saldo";
import { formatCop } from "@/oficina/domain/money";

export type RegistrarAbonoInput = {
  procesoId: string;
  valor: number;
  reemplazaRecibo?: string | null;
};

export type AnularAbonoInput = {
  abonoId: string;
  motivo: string;
};

export function construirRecibo(recibo: ReciboEmitido): string {
  const lineas = [
    `Recibo ${recibo.numero}`,
    recibo.reemplaza ? `Reemplaza ${recibo.reemplaza}` : "",
    `Cliente: ${recibo.nombre}`,
    `Cédula: ${recibo.cedula}`,
    `Proceso: ${recibo.proceso}`,
    `Valor: $${formatCop(recibo.valor)}`,
    `Saldo: $${formatCop(recibo.saldo)}`,
    `Fecha: ${recibo.fecha}`,
  ];
  return lineas.filter(Boolean).join("\n");
}

export async function registrarAbono(
  repo: RepositorioOficina,
  input: RegistrarAbonoInput,
): Promise<{ abono: Abono; recibo: ReciboEmitido }> {
  assertReciboAsignadoEnServidor({ valor: input.valor, origen: "servidor" });
  const proceso = await repo.getProceso(input.procesoId);
  const saldoAntes = calcularSaldo(proceso.valor, proceso.abonos);
  if (input.valor > saldoAntes) {
    throw new Error("El abono supera el saldo");
  }
  if (repo.registrarAbonoEnServidor) {
    return repo.registrarAbonoEnServidor(input);
  }
  const numero = await repo.asignarNumeroRecibo();
  const abono: Abono = {
    id: `ab-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    valor: input.valor,
    estado: "valido",
    numeroRecibo: numero,
    reemplazaRecibo: input.reemplazaRecibo ?? null,
    fecha: OFICINA_HOY,
    procesoId: proceso.id,
  };
  await repo.agregarAbono(proceso.id, abono);
  const actualizado = await repo.getProceso(proceso.id);
  const clientes = await repo.listarClientes();
  const cliente = clientes.find((c) => c.id === actualizado.clienteId);
  const recibo: ReciboEmitido = {
    numero,
    reemplaza: input.reemplazaRecibo ?? null,
    nombre: cliente?.nombre ?? "",
    cedula: cliente?.cedula ?? "",
    proceso: actualizado.numero,
    valor: input.valor,
    saldo: saldoProceso(actualizado),
    fecha: OFICINA_HOY,
  };
  return { abono, recibo };
}

export async function anularAbono(
  repo: RepositorioOficina,
  input: AnularAbonoInput,
): Promise<Abono> {
  if (repo.anularAbonoEnServidor) {
    return repo.anularAbonoEnServidor(input);
  }
  const procesos = await repo.listarProcesos();
  for (const p of procesos) {
    const found = p.abonos.find((a) => a.id === input.abonoId);
    if (found) {
      const actualizado: Abono = {
        ...found,
        estado: "anulado",
        motivoAnulacion: input.motivo,
      };
      await repo.actualizarAbono(actualizado);
      return actualizado;
    }
  }
  throw new Error(`abono no encontrado: ${input.abonoId}`);
}
