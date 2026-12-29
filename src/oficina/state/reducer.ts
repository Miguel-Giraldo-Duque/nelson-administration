import type {
  Alcance,
  AppState,
  Pantalla,
  Periodo,
  Ventana,
  Vista,
} from "@/oficina/test/types/appState";

export type AppEvent =
  | { type: "LOGIN"; claveValida: boolean }
  | { type: "LOGOUT" }
  | { type: "NAV"; pantalla: Pantalla }
  | { type: "SET_PERIODO"; periodo: Periodo }
  | {
      type: "ATAJO_TABLERO";
      destino: Extract<Pantalla, "base" | "cartera" | "agenda">;
    }
  | { type: "ABRIR_PANEL"; procesoId: string }
  | { type: "CERRAR_PANEL" }
  | { type: "SET_VISTA"; vista: Vista }
  | { type: "SET_ALCANCE"; alcance: Alcance }
  | { type: "BUSCAR"; termino: string }
  | {
      type: "ABRIR_VENTANA";
      ventana: Ventana;
      procesoId?: string;
      bloqueHora?: string;
    }
  | { type: "CERRAR_VENTANA" }
  | { type: "PROCESO_CREADO_CON_ABONO"; procesoId: string }
  | { type: "ABONO_CONFIRMADO"; procesoId?: string }
  | { type: "INTENTO_ABONO_INVALIDO"; motivo: string }
  | { type: "ANULACION_CONFIRMADA" }
  | { type: "CUOTAS_ACTUALIZADAS"; cuotasPendientes: number }
  | { type: "PROCESO_CERRADO"; motivo: string; procesoId?: string }
  | { type: "PROCESO_REACTIVADO"; procesoId: string }
  | { type: "CITA_GUARDADA" };

function pantallaConPanel(
  pantalla: AppState["pantalla"],
): AppState["pantalla"] {
  return pantalla === "tablero" || pantalla === "agenda" ? "base" : pantalla;
}

export function reduceAppState(state: AppState, event: AppEvent): AppState {
  switch (event.type) {
    case "LOGIN":
      if (!event.claveValida) return { ...state, sesion: "fuera" };
      return { ...state, sesion: "dentro", pantalla: "tablero" };
    case "LOGOUT":
      return { ...state, sesion: "fuera" };
    case "NAV":
      return {
        ...state,
        pantalla: event.pantalla,
        panel: "",
      };
    case "SET_PERIODO":
      return { ...state, periodo: event.periodo };
    case "ATAJO_TABLERO":
      return {
        ...state,
        pantalla: event.destino,
        panel: event.destino === "cartera" ? "" : state.panel,
        alcance: event.destino === "base" ? "activos" : state.alcance,
      };
    case "ABRIR_PANEL":
      return {
        ...state,
        panel: event.procesoId,
        vista: state.panel ? state.vista : "ficha",
      };
    case "CERRAR_PANEL":
      return { ...state, panel: "" };
    case "SET_VISTA":
      return { ...state, vista: event.vista };
    case "SET_ALCANCE":
      return { ...state, alcance: event.alcance };
    case "BUSCAR":
      return state;
    case "ABRIR_VENTANA":
      return { ...state, ventana: event.ventana };
    case "CERRAR_VENTANA": {
      const cerrandoRecibo = state.ventana === "recibo";
      return {
        ...state,
        ventana: "",
        vista: cerrandoRecibo ? "pagos" : state.vista,
        pantalla: cerrandoRecibo
          ? pantallaConPanel(state.pantalla)
          : state.pantalla,
      };
    }
    case "PROCESO_CREADO_CON_ABONO":
      return {
        ...state,
        pantalla: pantallaConPanel(state.pantalla),
        ventana: "recibo",
        panel: event.procesoId,
        vista: "pagos",
      };
    case "ABONO_CONFIRMADO":
      return {
        ...state,
        ventana: "recibo",
        panel: event.procesoId ?? state.panel,
        vista: "pagos",
      };
    case "INTENTO_ABONO_INVALIDO":
      return { ...state, ventana: "nuevoAbono" };
    case "ANULACION_CONFIRMADA":
      return { ...state, ventana: "", vista: "pagos" };
    case "CUOTAS_ACTUALIZADAS":
      return { ...state, ventana: "" };
    case "PROCESO_CERRADO":
      return {
        ...state,
        alcance: "todos",
        ventana: "",
        panel: event.procesoId ?? state.panel,
      };
    case "PROCESO_REACTIVADO":
      return { ...state, alcance: "activos", panel: event.procesoId };
    case "CITA_GUARDADA":
      return { ...state, ventana: "" };
    default:
      return state;
  }
}
