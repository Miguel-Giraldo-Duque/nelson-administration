import {
  clasificarReciboHistorico,
  type ExcelCarga,
} from "@/oficina/domain/excelClassify";
import { normalizarCedula } from "@/oficina/domain/busqueda";
import type {
  Abono,
  ClienteOficina,
  OficinaStoreSnapshot,
  ProcesoOficina,
} from "@/oficina/domain/models";
import { papelesParaClase } from "@/oficina/domain/papeles";
import { ultimoNumeroProceso } from "@/oficina/domain/consecutivos";
import { emitirSiguienteRecibo } from "@/oficina/domain/recibos";

function clave(numero: string, cedula: string, valor: number): string {
  return `${numero}|${normalizarCedula(cedula)}|${valor}`;
}

export function excelToSnapshot(carga: ExcelCarga): OficinaStoreSnapshot {
  const clientesByCed = new Map<string, ClienteOficina>();
  const procesos: ProcesoOficina[] = [];
  const recibos: string[] = [];

  carga.procesos.forEach((row, idx) => {
    const ced = normalizarCedula(row.cedula) || `x${idx}`;
    let cliente = clientesByCed.get(ced);
    if (!cliente) {
      cliente = {
        id: `c-${ced}`,
        nombre: [row.nombre, row.apellidos].filter(Boolean).join(" ").trim(),
        cedula: row.cedula,
        telefono: row.telefono ?? "",
        correo: row.correo ?? undefined,
        direccion: row.direccion ?? undefined,
        barrio: row.barrio ?? undefined,
        procesos: [],
      };
      clientesByCed.set(ced, cliente);
    }
    const id = `p-${idx + 1}`;
    cliente.procesos.push(id);
    const estado = (row.estadoCaso || "ACTIVO").toUpperCase();
    procesos.push({
      id,
      numero: row.numero,
      valor: row.valor,
      estadoCaso:
        estado === "ANULADO" || estado === "CANCELADO" ? estado : "ACTIVO",
      cerrado: estado !== "ACTIVO",
      clienteId: cliente.id,
      carpeta: row.carpeta,
      clase: row.clase ?? undefined,
      comision: row.comision,
      referido: row.comisionista,
      papeles: papelesParaClase(row.clase),
      abonos: [],
    });
  });

  const byKey = new Map<string, ProcesoOficina>();
  for (const p of procesos) {
    const c = [...clientesByCed.values()].find((x) => x.id === p.clienteId);
    byKey.set(clave(p.numero, c?.cedula ?? "", p.valor), p);
  }

  const seenRecibo = new Map<string, number>();
  for (const a of carga.abonos) {
    seenRecibo.set(a.numeroRecibo, (seenRecibo.get(a.numeroRecibo) ?? 0) + 1);
  }

  carga.abonos.forEach((row, idx) => {
    const p = byKey.get(clave(row.proceso, row.cedula, row.valorProceso));
    const duplicado = (seenRecibo.get(row.numeroRecibo) ?? 0) > 1;
    const marca = clasificarReciboHistorico({
      numero: row.numeroRecibo,
      duplicado,
    });
    const numero = row.numeroRecibo;
    recibos.push(numero);
    const abono: Abono = {
      id: `ax-${idx + 1}`,
      valor: row.valorAbono,
      estado: "valido",
      numeroRecibo: numero,
      fecha: row.fecha ?? undefined,
      procesoId: p?.id,
      requiereRevision: marca.requiereRevision,
    };
    if (p) p.abonos.push(abono);
  });

  const ultimo = emitirSiguienteRecibo("R-0", recibos.filter(Boolean));
  return {
    clientes: [...clientesByCed.values()],
    procesos,
    agenda: [],
    consecutivos: {
      carpeta: procesos.reduce((m, p) => Math.max(m, p.carpeta ?? 0), 0) + 1,
      ultimoProceso: ultimoNumeroProceso(procesos.map((p) => p.numero)),
      ultimoRecibo: ultimo,
    },
    cajaAbonos: carga.abonos.map((a) => ({
      fecha: a.fecha,
      valor: a.valorAbono,
      estado: "valido" as const,
    })),
  };
}
