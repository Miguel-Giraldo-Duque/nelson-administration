/** Visible app state — plan-mvp.md §4 */

export type Sesion = "fuera" | "dentro";

export type Pantalla = "tablero" | "base" | "cartera" | "abonos" | "agenda";

export type Vista = "ficha" | "pagos";

export type Ventana =
  | ""
  | "nuevoProceso"
  | "nuevoAbono"
  | "recibo"
  | "anular"
  | "cuotas"
  | "cita"
  | "cierre";

export type Alcance = "activos" | "todos";

export type Periodo = "mes" | "anio";

export type AppState = {
  sesion: Sesion;
  pantalla: Pantalla;
  panel: string;
  vista: Vista;
  ventana: Ventana;
  alcance: Alcance;
  periodo: Periodo;
};

export const initialFuera: AppState = {
  sesion: "fuera",
  pantalla: "tablero",
  panel: "",
  vista: "ficha",
  ventana: "",
  alcance: "activos",
  periodo: "anio",
};

export const initialDentroTablero: AppState = {
  sesion: "dentro",
  pantalla: "tablero",
  panel: "",
  vista: "ficha",
  ventana: "",
  alcance: "activos",
  periodo: "anio",
};
