/** Selectores y textos del MVP — plan-mock.md / plan-mvp.md */

export const NAV = [
  "Tablero",
  "Base de datos",
  "Cartera",
  "Abonos",
  "Agenda",
] as const;

export const CRM_NAV_FORBIDDEN =
  /deal|negocio|company|empresa|pipeline|embudo/i;

export const SAMPLE = {
  marinaNombre: "Marina Castaño",
  proceso: "2026-012",
  saldoTexto: "2.500.000",
  elenaCedula: "42118776",
  elenaNombre: "Elena Vargas",
  reciboAnular: "R-204",
} as const;

export const COLORS = {
  dorado: "#EFBF04",
  accionFondo: "#111111",
} as const;
