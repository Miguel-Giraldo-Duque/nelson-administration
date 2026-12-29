export const politicaAsignacionRecibo = {
  permiteAsignacionEnCliente: false,
  origenPermitido: "servidor" as const,
};

export type PayloadAbonoRecibo = {
  valor: number;
  numeroRecibo?: string;
  origen: "cliente" | "servidor";
};

export function assertReciboAsignadoEnServidor(
  payload: PayloadAbonoRecibo,
): void {
  if (payload.origen === "cliente") {
    throw new Error("El número de recibo lo asigna el servidor, no el cliente");
  }
  if (payload.origen !== politicaAsignacionRecibo.origenPermitido) {
    throw new Error("Solo el servidor puede asignar el número de recibo");
  }
}
