/**
 * Sample day reference from plan-mvp.md §7 — 29 December 2026 (canvas / seed).
 * No full Excel PII; only documented demo figures.
 */

export const SAMPLE_DATE = new Date("2026-12-29T12:00:00-05:00");

export const marina = {
  nombre: "Marina Castaño",
  procesoPrincipal: "2026-012",
  procesoSecundario: "2026-014",
  carpeta: 108,
  valor: 4_000_000,
  pagadoValido: 1_500_000,
  saldo: 2_500_000,
  cuota: 500_000,
  recibosValidos: ["R-181", "R-204"] as const,
};

export const elena = {
  nombre: "Elena Vargas",
  cedulaConPuntos: "42.118.776",
  cedulaSoloDigitos: "42118776",
};

export const camilo = {
  nombre: "Camilo Restrepo",
  proceso: "2026-008",
  saldo: 0,
  estadoCaso: "ACTIVO" as const,
};

export const patricia = {
  nombre: "Patricia Gómez",
  estadoCaso: "CANCELADO" as const,
};

export const ricardo = {
  nombre: "Ricardo Mejía",
  estadoCaso: "ANULADO" as const,
};

/** After Excel load (plan-mvp.md phase 8 / §7). */
export const excelLoadExpectations = {
  casos: 110,
  abonos: 264,
  caja2026: 87_080_000,
  cajaDiciembre2026: 250_000,
  consecutivoProceso2027: "001",
} as const;
