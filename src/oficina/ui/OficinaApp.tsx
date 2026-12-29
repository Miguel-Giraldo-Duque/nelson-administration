import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import { etiquetaFilaAbonos } from "@/oficina/domain/abonosScreen";
import { buscarProcesosPorCliente } from "@/oficina/domain/busqueda";
import { filtrarCartera } from "@/oficina/domain/cartera";
import { repartirCuotasPendientes } from "@/oficina/domain/cuotas";
import { formatPesos } from "@/oficina/domain/money";
import type {
  Cita,
  ClienteOficina,
  Papel,
  PapelEstado,
  ProcesoOficina,
  ReciboEmitido,
} from "@/oficina/domain/models";
import {
  cajaEnPeriodo,
  OFICINA_HOY,
  pagadoProceso,
  resumenTablero,
  saldoProceso,
  type RepositorioOficina,
  type ResumenTablero,
} from "@/oficina/domain/oficinaRepository";
import {
  anularAbono,
  construirRecibo,
  registrarAbono,
} from "@/oficina/domain/operaciones";
import { reciboPendienteDeReemplazo } from "@/oficina/domain/recibos";
import { estadoPagoFromSaldo } from "@/oficina/domain/saldo";
import { mainNavItems, pantallaDesdeRuta } from "@/oficina/navigation/mainNav";
import type { ExcelCarga } from "@/oficina/domain/excelClassify";
import { excelToSnapshot } from "@/oficina/persistence/excelToSnapshot";
import {
  anioDeOficina,
  siguienteNumeroProceso,
} from "@/oficina/domain/consecutivos";
import {
  esClasePredio,
  etiquetaEstadoPapel,
  etiquetaPapel,
  papelesParaClase,
} from "@/oficina/domain/papeles";
import {
  createAppRepositorio,
  persistSnapshotEverywhere,
} from "@/oficina/persistence/createAppRepositorio";
import {
  oficinaEntrar,
  oficinaSalir,
  oficinaSesionActiva,
} from "@/oficina/auth/session";
import { reduceAppState, type AppEvent } from "@/oficina/state/reducer";
import { oficinaTheme } from "@/oficina/theme/tokens";
import {
  initialFuera,
  type Alcance,
  type AppState,
  type Pantalla,
  type Periodo,
} from "@/oficina/test/types/appState";

const ORO = oficinaTheme.decoracion.dorado;
const NEGRO = oficinaTheme.accion.primario.fondo;
const BLANCO = oficinaTheme.fondo;
const MESES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

const HORAS = [
  "08:00",
  "09:00",
  "10:00",
  "11:00",
  "12:00",
  "13:00",
  "14:00",
  "15:00",
  "16:00",
  "17:00",
];
const DIAS = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
const SIN_PROCESOS: ProcesoOficina[] = [];
const SIN_CLIENTES: ClienteOficina[] = [];
const SIN_CITAS: Cita[] = [];

function dispatchState(s: AppState, e: AppEvent): AppState {
  return reduceAppState(s, e);
}

function Btn({
  children,
  title,
  onClick,
  disabled,
  kind = "primary",
  type = "button",
  pressed,
}: {
  children: React.ReactNode;
  title: string;
  onClick?: () => void;
  disabled?: boolean;
  kind?: "primary" | "secondary" | "danger";
  type?: "button" | "submit";
  pressed?: boolean;
}) {
  const primary = kind === "primary";
  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className="inline-flex items-center justify-center rounded-md px-3 py-1.5 text-sm font-medium disabled:opacity-40"
      style={{
        background: primary ? NEGRO : BLANCO,
        color: primary ? BLANCO : NEGRO,
        border: `1px solid ${NEGRO}`,
      }}
    >
      {children}
    </button>
  );
}

function Modal({
  title,
  children,
  onClose,
  filete,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  filete?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-neutral-950/20 p-4 pt-16 sm:pt-24">
      <div
        role="dialog"
        aria-label={title}
        className="pointer-events-auto max-h-[calc(100vh-5rem)] w-[min(560px,calc(100%-0.5rem))] overflow-y-auto rounded-lg bg-white p-5 shadow-xl"
        style={{
          border: `1px solid ${NEGRO}`,
          borderLeft: filete ? `4px solid ${ORO}` : `1px solid ${NEGRO}`,
        }}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" title="Cerrar ventana" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function sundayOf(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - x.getDay());
  return x;
}

function ymd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function clienteNombre(
  snapClientes: ClienteOficina[],
  proceso: ProcesoOficina,
): string {
  return snapClientes.find((c) => c.id === proceso.clienteId)?.nombre ?? "";
}

function nextPapel(estado: PapelEstado): PapelEstado {
  if (estado === "falta") return "recibido";
  if (estado === "recibido") return "archivo";
  return "falta";
}

export function OficinaApp() {
  const [state, setState] = useState<AppState>(initialFuera);
  const [repo, setRepo] = useState<RepositorioOficina | null>(null);
  const [tick, setTick] = useState(0);
  const [clave, setClave] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAbono, setBusquedaAbono] = useState("");
  const [filtro, setFiltro] = useState<
    "todos" | "deben" | "fecha" | "clase" | ""
  >("");
  const [claseFiltro, setClaseFiltro] = useState("");
  const [resumen, setResumen] = useState<ResumenTablero | null>(null);
  const [recibo, setRecibo] = useState<ReciboEmitido | null>(null);
  const [abonoValor, setAbonoValor] = useState("0");
  const [abonoProcesoId, setAbonoProcesoId] = useState("");
  const [anularId, setAnularId] = useState("");
  const [motivo, setMotivo] = useState("");
  const [cuotasN, setCuotasN] = useState("");
  const [cierrePaso, setCierrePaso] = useState<1 | 2>(1);
  const [citaDraft, setCitaDraft] = useState({
    titulo: "",
    fecha: "",
    hora: "10:00",
    lugar: "Oficina",
    procesoId: "",
  });
  const [citaSeleccion, setCitaSeleccion] = useState<Cita | null>(null);
  const [aviso, setAviso] = useState("");
  const [altaPaso, setAltaPaso] = useState(1);
  const [alta, setAlta] = useState({
    nombre: "",
    cedula: "",
    telefono: "",
    correo: "",
    direccion: "",
    barrio: "",
    clase: "LEGALIZACIÓN PREDIOS",
    valor: "0",
    cuota: "0",
    abono: "0",
    comisionista: "",
  });
  const [semana, setSemana] = useState(() =>
    sundayOf(new Date(`${OFICINA_HOY}T00:00:00`)),
  );
  const [errorClave, setErrorClave] = useState(false);
  const [excelMsg, setExcelMsg] = useState<string | null>(null);
  const [cargandoExcel, setCargandoExcel] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const refresh = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    let cancelled = false;
    createAppRepositorio().then((r) => {
      if (!cancelled) setRepo(r);
    });
    oficinaSesionActiva().then((ok) => {
      if (!cancelled && ok) {
        setState((s) => dispatchState(s, { type: "LOGIN", claveValida: true }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const snap = repo?.snapshot();
  const procesos = snap?.procesos ?? SIN_PROCESOS;
  const clientes = snap?.clientes ?? SIN_CLIENTES;
  const agenda = snap?.agenda ?? SIN_CITAS;

  useEffect(() => {
    if (!repo) return;
    resumenTablero(repo).then(setResumen);
  }, [repo, tick, state.periodo]);

  const d = (e: AppEvent) => setState((s) => dispatchState(s, e));

  useEffect(() => {
    if (state.sesion !== "dentro") return;
    const destino = pantallaDesdeRuta(location.pathname);
    if (!destino) {
      navigate("/tablero", { replace: true });
      return;
    }
    if (location.pathname === "/" || location.pathname === "") {
      navigate("/tablero", { replace: true });
    }
    if (destino !== state.pantalla) {
      setState((s) => ({ ...s, pantalla: destino }));
    }
  }, [location.pathname, state.sesion, state.pantalla, navigate]);

  const procesoAbierto = procesos.find((p) => p.id === state.panel);
  const clienteAbierto = procesoAbierto
    ? clientes.find((c) => c.id === procesoAbierto.clienteId)
    : undefined;

  const procesoAbiertoId = procesoAbierto?.id;
  const cuotasPendientesAbiertas = procesoAbierto?.cuotasPendientes;
  useEffect(() => {
    if (!procesoAbiertoId) return;
    setCuotasN(
      cuotasPendientesAbiertas ? String(cuotasPendientesAbiertas) : "",
    );
  }, [procesoAbiertoId, cuotasPendientesAbiertas]);

  const filtrados = useMemo(() => {
    let lista = procesos;
    if (busqueda.trim()) {
      lista = buscarProcesosPorCliente(busqueda, clientes, procesos);
    }
    if (state.alcance === "activos" && state.pantalla === "base") {
      lista = lista.filter((p) => p.estadoCaso === "ACTIVO");
    }
    if (filtro === "deben") lista = lista.filter((p) => saldoProceso(p) > 0);
    if (filtro === "fecha") {
      const ids = new Set(agenda.map((c) => c.procesoId));
      lista = lista.filter((p) => ids.has(p.id));
    }
    if (claseFiltro) lista = lista.filter((p) => p.clase === claseFiltro);
    return lista;
  }, [
    procesos,
    clientes,
    busqueda,
    state.alcance,
    state.pantalla,
    filtro,
    claseFiltro,
    agenda,
  ]);

  const cartera = filtrarCartera(procesos).filter((p) => {
    if (!busqueda.trim()) return true;
    return buscarProcesosPorCliente(busqueda, clientes, [p]).length > 0;
  });

  const abonosFilas = procesos
    .filter((p) => p.estadoCaso === "ACTIVO")
    .filter((p) => {
      if (!busqueda.trim()) return true;
      return buscarProcesosPorCliente(busqueda, clientes, [p]).length > 0;
    });

  const saldoAbonoProc = procesos.find((p) => p.id === abonoProcesoId);
  const saldoActual = saldoAbonoProc ? saldoProceso(saldoAbonoProc) : 0;
  const valorAbonoNum = Number(abonoValor.replace(/\D/g, "")) || 0;
  const supera = valorAbonoNum > saldoActual;

  async function confirmarAbono() {
    if (!repo || !abonoProcesoId || supera || valorAbonoNum <= 0) {
      d({ type: "INTENTO_ABONO_INVALIDO", motivo: "supera_saldo" });
      return;
    }
    const proceso = procesos.find((p) => p.id === abonoProcesoId);
    const { recibo: r } = await registrarAbono(repo, {
      procesoId: abonoProcesoId,
      valor: valorAbonoNum,
      reemplazaRecibo: proceso
        ? reciboPendienteDeReemplazo(proceso.abonos)
        : null,
    });
    setRecibo(r);
    d({ type: "ABONO_CONFIRMADO", procesoId: abonoProcesoId });
    if (state.pantalla === "tablero" || state.pantalla === "agenda") {
      navigate("/base");
    }
    refresh();
  }

  function cerrarRecibo() {
    const desde = state.pantalla;
    d({ type: "CERRAR_VENTANA" });
    if (desde === "tablero" || desde === "agenda") {
      navigate("/base");
    }
  }

  async function confirmarAnular() {
    if (!repo || !anularId || !motivo.trim()) return;
    await anularAbono(repo, { abonoId: anularId, motivo: motivo.trim() });
    d({ type: "ANULACION_CONFIRMADA" });
    setMotivo("");
    setAnularId("");
    refresh();
  }

  function ir(pantalla: Pantalla) {
    d({ type: "NAV", pantalla });
    const href =
      mainNavItems.find((item) => item.id === pantalla)?.href ?? "/tablero";
    navigate(href);
  }

  async function cargarLibroExcel() {
    setCargandoExcel(true);
    setExcelMsg(null);
    try {
      const respaldo = await fetch("/oficina/api/respaldar-excel", {
        method: "POST",
      });
      if (!respaldo.ok) {
        throw new Error("No se pudo respaldar el Excel.");
      }
      const res = await fetch("/oficina/excel.json");
      if (!res.ok) throw new Error(await res.text());
      const carga = (await res.json()) as ExcelCarga;
      const excelSnap = excelToSnapshot(carga);
      await persistSnapshotEverywhere(excelSnap);
      window.location.reload();
    } catch (e) {
      setExcelMsg(e instanceof Error ? e.message : "No se pudo leer el Excel.");
      setCargandoExcel(false);
    }
  }

  if (!repo || !snap) {
    return (
      <div className="p-8 text-sm text-neutral-500">Cargando oficina…</div>
    );
  }

  if (state.sesion === "fuera") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <form
          className="w-[min(420px,calc(100%-2rem))] space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            void oficinaEntrar(clave).then((ok) => {
              setErrorClave(!ok);
              d({ type: "LOGIN", claveValida: ok });
              if (ok) navigate("/tablero");
            });
          }}
        >
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">
              Oficina al día
            </h1>
            <div
              data-decor="oficina-brand-rule"
              className="mt-2 h-1 w-24"
              style={{ backgroundColor: ORO }}
            />
            <p className="mt-3 text-sm text-neutral-500">
              Un usuario. Escriba la clave.
            </p>
          </div>
          <div className="space-y-2">
            <label htmlFor="clave" className="text-sm font-medium">
              Clave
            </label>
            <input
              id="clave"
              type="password"
              autoComplete="current-password"
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              className="h-10 w-full rounded-md border px-3"
              style={{ borderColor: NEGRO }}
            />
            {errorClave && (
              <p className="text-sm text-neutral-600">Clave incorrecta.</p>
            )}
          </div>
          <Btn type="submit" title="Entrar a la oficina con la clave">
            Entrar
          </Btn>
          <Btn
            type="button"
            kind="secondary"
            title="Reemplaza la muestra por el libro 2026. Conserve una copia del Excel."
            disabled={cargandoExcel}
            onClick={() => void cargarLibroExcel()}
          >
            {cargandoExcel ? "Cargando Excel…" : "Cargar Excel"}
          </Btn>
          {excelMsg && <p className="text-sm text-neutral-600">{excelMsg}</p>}
        </form>
      </div>
    );
  }

  const cajaMostrada =
    state.periodo === "mes"
      ? (resumen?.cajaMesActual ?? 0)
      : (resumen?.caja ?? 0);
  const porCobrar = resumen?.porCobrar ?? 0;
  const llamar = filtrarCartera(procesos).slice(0, 5);
  const fechasCercanas = [...agenda]
    .filter((c) => c.fecha >= OFICINA_HOY)
    .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora))
    .slice(0, 5);
  const fuenteCaja = snap.cajaAbonos ?? procesos.flatMap((p) => p.abonos);
  const cajaMeses = MESES.map((_, i) => cajaEnPeriodo(fuenteCaja, 2026, i + 1));
  const cajaMesMax = Math.max(0, ...cajaMeses);

  const titulos: Record<Pantalla, string> = {
    tablero: "Tablero",
    base: "Base de datos",
    cartera: "Cartera",
    abonos: "Abonos",
    agenda: "Agenda",
  };

  const clases = [
    ...new Set(procesos.map((p) => p.clase).filter(Boolean)),
  ] as string[];

  return (
    <div className="min-h-screen bg-white text-neutral-950">
      <header className="sticky top-0 z-50 border-b bg-white">
        <div className="flex flex-wrap items-center gap-4 px-4 py-3">
          <div>
            <p className="text-lg font-semibold leading-none">Oficina al día</p>
            <div
              data-decor="oficina-brand-rule"
              className="mt-1 h-0.5 w-full"
              style={{ backgroundColor: ORO }}
            />
          </div>
          <nav aria-label="Principal" className="flex flex-wrap gap-1">
            {mainNavItems.map((item) => {
              const activa = state.pantalla === item.id;
              return (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => ir(item.id)}
                  className="relative px-3 py-1.5 text-sm"
                  style={{ color: NEGRO }}
                >
                  {item.etiqueta}
                  {activa && (
                    <span
                      className="absolute inset-x-2 -bottom-0.5 h-0.5"
                      style={{ backgroundColor: ORO }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <Btn
              kind="secondary"
              title="Registrar un cobro sobre un proceso"
              onClick={() => {
                setAbonoValor("0");
                setAbonoProcesoId("");
                setBusquedaAbono("");
                d({ type: "ABRIR_VENTANA", ventana: "nuevoAbono" });
              }}
            >
              Nuevo abono
            </Btn>
            <Btn
              title="Dar de alta un proceso nuevo"
              onClick={() => {
                setAltaPaso(1);
                setAlta({
                  nombre: "",
                  cedula: "",
                  telefono: "",
                  correo: "",
                  direccion: "",
                  barrio: "",
                  clase: "LEGALIZACIÓN PREDIOS",
                  valor: "0",
                  cuota: "0",
                  abono: "0",
                  comisionista: "",
                });
                d({ type: "ABRIR_VENTANA", ventana: "nuevoProceso" });
              }}
            >
              Nuevo proceso
            </Btn>
            <Btn
              kind="secondary"
              title="Cerrar sesión. Los datos quedan guardados."
              onClick={() => {
                setClave("");
                void oficinaSalir().then(() => {
                  d({ type: "LOGOUT" });
                  navigate("/");
                });
              }}
            >
              Salir
            </Btn>
          </div>
        </div>
      </header>

      <main className="px-4 py-5">
        <h1 className="mb-4 text-2xl font-semibold">
          {titulos[state.pantalla]}
        </h1>
        {state.pantalla === "tablero" && (
          <p className="mb-4 text-neutral-600">Hoy</p>
        )}

        {state.pantalla === "tablero" && resumen && (
          <section className="space-y-6">
            <p className="text-sm text-neutral-600">Buenos días, Nelson.</p>
            {(snap.cajaAbonos?.length ?? 0) > 20 && (
              <p className="text-sm text-neutral-500">
                Libro 2026 en esta máquina. Hay un respaldo del Excel en
                respaldos/.
              </p>
            )}
            <div className="flex gap-2">
              <Btn
                kind={state.periodo === "mes" ? "primary" : "secondary"}
                title="Ver la caja de este mes"
                onClick={() =>
                  d({ type: "SET_PERIODO", periodo: "mes" as Periodo })
                }
              >
                Este mes
              </Btn>
              <Btn
                kind={state.periodo === "anio" ? "primary" : "secondary"}
                title="Ver la caja de este año"
                onClick={() => d({ type: "SET_PERIODO", periodo: "anio" })}
              >
                Este año
              </Btn>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border p-4">
                <p className="text-sm text-neutral-500">Caja</p>
                <p
                  data-testid="tablero-caja"
                  className="text-2xl font-semibold"
                >
                  {formatPesos(cajaMostrada)}
                </p>
                <p className="text-xs text-neutral-500">
                  vs mes anterior {formatPesos(resumen.cajaMesAnterior)}
                </p>
              </div>
              <button
                type="button"
                title="Abrir la base con los casos activos"
                className="rounded-lg border p-4 text-left"
                onClick={() => {
                  d({ type: "ATAJO_TABLERO", destino: "base" });
                  navigate("/base");
                }}
              >
                <p className="text-sm text-neutral-500">Casos activos</p>
                <p className="text-2xl font-semibold">{resumen.casosActivos}</p>
              </button>
              <button
                type="button"
                title="Abrir Cartera: quien todavía debe"
                className="rounded-lg border p-4 text-left"
                onClick={() => {
                  d({ type: "ATAJO_TABLERO", destino: "cartera" });
                  navigate("/cartera");
                }}
              >
                <p className="text-sm text-neutral-500">Por cobrar</p>
                <p
                  data-testid="tablero-por-cobrar"
                  className="text-2xl font-semibold"
                >
                  {formatPesos(porCobrar)}
                </p>
              </button>
              <button
                type="button"
                title="Abrir la agenda en la próxima fecha"
                className="rounded-lg border p-4 text-left"
                onClick={() => {
                  d({ type: "ATAJO_TABLERO", destino: "agenda" });
                  if (resumen.proximaFecha) {
                    setSemana(
                      sundayOf(new Date(`${resumen.proximaFecha}T00:00:00`)),
                    );
                  }
                  navigate("/agenda");
                }}
              >
                <p className="text-sm text-neutral-500">Próxima fecha</p>
                <p className="text-2xl font-semibold">
                  {resumen.proximaFecha ?? "Sin fecha"}
                </p>
              </button>
            </div>
            <div className="grid gap-6 lg:grid-cols-2">
              <div>
                <h3 className="mb-2 font-medium">Llamar a cobrar</h3>
                <ul className="space-y-2 text-sm">
                  {llamar.map((p) => {
                    const c = clientes.find((x) => x.id === p.clienteId);
                    const ultimo = [...p.abonos]
                      .filter((a) => a.estado === "valido" && a.fecha)
                      .sort((a, b) =>
                        (a.fecha ?? "").localeCompare(b.fecha ?? ""),
                      )
                      .at(-1);
                    const dias = ultimo?.fecha
                      ? Math.floor(
                          (Date.parse(OFICINA_HOY) - Date.parse(ultimo.fecha)) /
                            86_400_000,
                        )
                      : null;
                    return (
                      <li
                        key={p.id}
                        className="flex items-center justify-between gap-2 border-b py-1"
                      >
                        <span>
                          {c?.nombre} · {c?.telefono} · {p.numero} ·{" "}
                          {formatPesos(saldoProceso(p))}
                          {dias != null ? ` · ${dias} días` : ""}
                        </span>
                        <Btn
                          kind="secondary"
                          title="Abrir la ficha de este proceso"
                          onClick={() =>
                            d({ type: "ABRIR_PANEL", procesoId: p.id })
                          }
                        >
                          Abrir
                        </Btn>
                      </li>
                    );
                  })}
                </ul>
              </div>
              <div>
                <h3 className="mb-2 font-medium">Agenda cercana</h3>
                <ul className="space-y-2 text-sm">
                  {fechasCercanas.map((c) => {
                    const proceso = procesos.find((p) => p.id === c.procesoId);
                    const cliente = clientes.find(
                      (x) => x.id === proceso?.clienteId,
                    );
                    return (
                      <li key={c.id}>
                        {c.fecha} {c.hora} · {cliente?.nombre ?? "—"} ·{" "}
                        {c.titulo}
                      </li>
                    );
                  })}
                  {fechasCercanas.length === 0 && (
                    <li className="text-neutral-500">Faltan las fechas</li>
                  )}
                </ul>
              </div>
            </div>
            <div>
              <h3 className="mb-2 font-medium">Caja mes a mes</h3>
              <div className="flex h-28 items-end gap-1">
                {cajaMeses.map((valor, i) => {
                  const alto =
                    cajaMesMax > 0
                      ? Math.max(4, (valor / cajaMesMax) * 100)
                      : 4;
                  return (
                    <div
                      key={i}
                      className="flex flex-1 flex-col items-center gap-1"
                      title={`${MESES[i]} ${formatPesos(valor)}`}
                    >
                      <div
                        className="w-full rounded-sm"
                        style={{
                          height: `${alto}%`,
                          background: valor > 0 ? "#EFBF04" : "#e5e5e5",
                        }}
                      />
                      <span className="text-[10px] text-neutral-500">
                        {MESES[i]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="overflow-x-auto">
              <h3 className="mb-2 font-medium">Procesos activos</h3>
              <TablaProcesos
                filas={procesos.filter((p) => p.estadoCaso === "ACTIVO")}
                clientes={clientes}
                agenda={agenda}
                abierto={state.panel}
                onOpen={(id) => d({ type: "ABRIR_PANEL", procesoId: id })}
              />
            </div>
          </section>
        )}

        {(state.pantalla === "base" ||
          state.pantalla === "cartera" ||
          state.pantalla === "abonos") && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <input
              placeholder={
                state.pantalla === "base"
                  ? "Buscar nombre, cédula, carpeta o proceso"
                  : "Buscar nombre o cédula"
              }
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                d({ type: "BUSCAR", termino: e.target.value });
              }}
              className="h-9 min-w-56 flex-1 rounded-md border px-3 text-sm"
            />
            {state.pantalla === "base" && (
              <>
                <Btn
                  kind={state.alcance === "activos" ? "primary" : "secondary"}
                  title="Solo procesos en la mesa"
                  onClick={() =>
                    d({ type: "SET_ALCANCE", alcance: "activos" as Alcance })
                  }
                >
                  Activos
                </Btn>
                <Btn
                  kind={state.alcance === "todos" ? "primary" : "secondary"}
                  title="Incluir cancelados y anulados"
                  onClick={() => d({ type: "SET_ALCANCE", alcance: "todos" })}
                >
                  Todos
                </Btn>
                <Btn
                  kind={filtro === "deben" ? "primary" : "secondary"}
                  title="Solo los que deben"
                  onClick={() => setFiltro(filtro === "deben" ? "" : "deben")}
                >
                  Deben
                </Btn>
                <Btn
                  kind={filtro === "fecha" ? "primary" : "secondary"}
                  title="Solo los que tienen fecha en agenda"
                  onClick={() => setFiltro(filtro === "fecha" ? "" : "fecha")}
                >
                  Con fecha
                </Btn>
                <select
                  className="h-9 rounded-md border px-2 text-sm"
                  title="Filtrar por clase de proceso"
                  value={claseFiltro}
                  onChange={(e) => setClaseFiltro(e.target.value)}
                >
                  <option value="">Clase</option>
                  {clases.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        )}

        <div className="flex gap-4">
          <div
            className={
              state.panel && state.pantalla !== "agenda"
                ? "min-w-0 flex-1"
                : "w-full"
            }
          >
            {state.pantalla === "base" && (
              <div className="overflow-x-auto">
                <TablaProcesos
                  filas={filtrados}
                  clientes={clientes}
                  agenda={agenda}
                  abierto={state.panel}
                  onOpen={(id) => d({ type: "ABRIR_PANEL", procesoId: id })}
                />
              </div>
            )}
            {state.pantalla === "cartera" && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="p-2">Proceso</th>
                      <th className="p-2">Cliente</th>
                      <th className="p-2">Teléfono</th>
                      <th className="p-2">Saldo</th>
                      <th className="p-2">Último abono</th>
                      <th className="p-2">Días</th>
                      <th className="p-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {cartera.map((p) => {
                      const c = clientes.find((x) => x.id === p.clienteId);
                      const validos = p.abonos.filter(
                        (a) => a.estado === "valido" && a.fecha,
                      );
                      const ultimo = [...validos]
                        .sort((a, b) =>
                          (a.fecha ?? "").localeCompare(b.fecha ?? ""),
                        )
                        .at(-1);
                      const dias = ultimo?.fecha
                        ? Math.floor(
                            (Date.parse(OFICINA_HOY) -
                              Date.parse(ultimo.fecha)) /
                              86_400_000,
                          )
                        : "";
                      return (
                        <tr
                          key={p.id}
                          className="cursor-pointer border-b"
                          style={{
                            background:
                              state.panel === p.id ? "#f4f4f4" : undefined,
                          }}
                          onClick={() =>
                            d({ type: "ABRIR_PANEL", procesoId: p.id })
                          }
                        >
                          <td className="p-2">{p.numero}</td>
                          <td className="p-2">{c?.nombre}</td>
                          <td className="p-2">{c?.telefono}</td>
                          <td className="p-2">
                            {formatPesos(saldoProceso(p))}
                          </td>
                          <td className="p-2">{ultimo?.fecha ?? "—"}</td>
                          <td className="p-2">{dias}</td>
                          <td
                            className="p-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Btn
                              title="Registrar un abono de este proceso"
                              onClick={() => {
                                setAbonoProcesoId(p.id);
                                setAbonoValor("0");
                                d({
                                  type: "ABRIR_VENTANA",
                                  ventana: "nuevoAbono",
                                  procesoId: p.id,
                                });
                              }}
                            >
                              Abonar
                            </Btn>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {state.pantalla === "abonos" && (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="p-2">Proceso</th>
                      <th className="p-2">Cliente</th>
                      <th className="p-2">Falta</th>
                      <th className="p-2">Siguiente cuota</th>
                      <th className="p-2">Avance</th>
                    </tr>
                  </thead>
                  <tbody>
                    {abonosFilas.map((p) => {
                      const c = clientes.find((x) => x.id === p.clienteId);
                      const saldo = saldoProceso(p);
                      const etiqueta = etiquetaFilaAbonos(p);
                      return (
                        <tr
                          key={p.id}
                          className="cursor-pointer border-b"
                          onClick={() =>
                            d({ type: "ABRIR_PANEL", procesoId: p.id })
                          }
                        >
                          <td className="p-2">{p.numero}</td>
                          <td className="p-2">{c?.nombre}</td>
                          <td className="p-2">
                            {etiqueta === "Pagado"
                              ? "Pagado"
                              : formatPesos(saldo)}
                          </td>
                          <td className="p-2">
                            {(() => {
                              if (saldo <= 0) return "—";
                              const n = p.cuotasPendientes || 0;
                              if (n > 0) {
                                const plan = repartirCuotasPendientes({
                                  saldoPendiente: saldo,
                                  cuotasPagadas: [],
                                  cuotasPendientes: n,
                                });
                                return formatPesos(plan[0] ?? 0);
                              }
                              return p.cuota ? formatPesos(p.cuota) : "—";
                            })()}
                          </td>
                          <td className="p-2">{etiqueta}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {state.pantalla === "agenda" && (
              <AgendaSemana
                semana={semana}
                setSemana={setSemana}
                agenda={agenda}
                onEmpty={(fecha, hora) => {
                  setCitaDraft({
                    titulo: "",
                    fecha,
                    hora,
                    lugar: "Oficina",
                    procesoId: state.panel || "",
                  });
                  setCitaSeleccion(null);
                  setAviso("");
                  d({
                    type: "ABRIR_VENTANA",
                    ventana: "cita",
                    bloqueHora: hora,
                  });
                }}
                onBlock={(cita) => {
                  setCitaSeleccion(cita);
                  setCitaDraft({
                    titulo: cita.titulo,
                    fecha: cita.fecha,
                    hora: cita.hora,
                    lugar: cita.lugar,
                    procesoId: cita.procesoId,
                  });
                  setAviso("");
                  d({ type: "ABRIR_VENTANA", ventana: "cita" });
                }}
              />
            )}
          </div>

          {state.panel &&
            procesoAbierto &&
            clienteAbierto &&
            (state.pantalla === "tablero" ||
              state.pantalla === "base" ||
              state.pantalla === "cartera" ||
              state.pantalla === "abonos") && (
              <aside className="w-[min(420px,40%)] shrink-0 rounded-lg border bg-white p-4">
                <div className="mb-3 flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{clienteAbierto.nombre}</p>
                    <p className="text-sm text-neutral-500">
                      {clienteAbierto.cedula}
                    </p>
                  </div>
                  <button
                    type="button"
                    title="Cerrar el panel. La lista se queda."
                    onClick={() => d({ type: "CERRAR_PANEL" })}
                  >
                    ×
                  </button>
                </div>
                <div className="mb-3 flex flex-wrap gap-1">
                  {clienteAbierto.procesos.map((pid) => {
                    const pr = procesos.find((x) => x.id === pid);
                    if (!pr) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        aria-label={pr.numero}
                        title={`Abrir el proceso ${pr.numero}`}
                        className="rounded border px-2 py-1 text-xs"
                        aria-current={pid === state.panel ? "true" : undefined}
                        style={{
                          background: pid === state.panel ? "#f4f4f4" : BLANCO,
                          borderColor: NEGRO,
                          fontWeight: pid === state.panel ? 600 : 400,
                        }}
                        onClick={() =>
                          d({ type: "ABRIR_PANEL", procesoId: pid })
                        }
                      >
                        {pr.numero.replace(/^\d{4}-/, "")}
                      </button>
                    );
                  })}
                </div>
                <div className="mb-3 flex gap-2">
                  <Btn
                    kind={state.vista === "ficha" ? "primary" : "secondary"}
                    pressed={state.vista === "ficha"}
                    title="Ver cliente, trabajo, agenda y papeles"
                    onClick={() => d({ type: "SET_VISTA", vista: "ficha" })}
                  >
                    Ficha
                  </Btn>
                  <Btn
                    kind={state.vista === "pagos" ? "primary" : "secondary"}
                    pressed={state.vista === "pagos"}
                    title="Ver saldo, plan de cuotas y recibos"
                    onClick={() => d({ type: "SET_VISTA", vista: "pagos" })}
                  >
                    Pagos
                  </Btn>
                </div>
                {procesoAbierto.estadoCaso === "ACTIVO" &&
                  saldoProceso(procesoAbierto) > 0 && (
                    <div className="mb-3">
                      <Btn
                        title="Registrar un abono. El saldo baja al confirmar."
                        onClick={() => {
                          setAbonoProcesoId(procesoAbierto.id);
                          setAbonoValor("0");
                          d({
                            type: "ABRIR_VENTANA",
                            ventana: "nuevoAbono",
                            procesoId: procesoAbierto.id,
                          });
                        }}
                      >
                        Abonar
                      </Btn>
                    </div>
                  )}
                {(procesoAbierto.estadoCaso === "CANCELADO" ||
                  procesoAbierto.estadoCaso === "ANULADO") && (
                  <div className="mb-3">
                    <Btn
                      title="Volver el caso a la mesa"
                      onClick={async () => {
                        await repo.reactivarProceso(procesoAbierto.id);
                        d({
                          type: "PROCESO_REACTIVADO",
                          procesoId: procesoAbierto.id,
                        });
                        refresh();
                      }}
                    >
                      Reactivar
                    </Btn>
                  </div>
                )}
                {procesoAbierto.estadoCaso === "ACTIVO" && (
                  <AccionesMenu
                    onCerrar={() => {
                      setCierrePaso(1);
                      setMotivo("");
                      d({ type: "ABRIR_VENTANA", ventana: "cierre" });
                    }}
                    onAgendar={() => {
                      setCitaSeleccion(null);
                      setAviso("");
                      setCitaDraft({
                        titulo: "",
                        fecha: OFICINA_HOY,
                        hora: "10:00",
                        lugar: "Oficina",
                        procesoId: procesoAbierto.id,
                      });
                      d({ type: "ABRIR_VENTANA", ventana: "cita" });
                    }}
                  />
                )}
                {state.vista === "ficha" && (
                  <Ficha
                    proceso={procesoAbierto}
                    cliente={clienteAbierto}
                    agenda={agenda.filter(
                      (a) => a.procesoId === procesoAbierto.id,
                    )}
                    onAgendar={
                      procesoAbierto.estadoCaso === "ACTIVO"
                        ? () => {
                            setCitaSeleccion(null);
                            setAviso("");
                            setCitaDraft({
                              titulo: "",
                              fecha: OFICINA_HOY,
                              hora: "10:00",
                              lugar: "Oficina",
                              procesoId: procesoAbierto.id,
                            });
                            d({ type: "ABRIR_VENTANA", ventana: "cita" });
                          }
                        : undefined
                    }
                    onPapel={async (papeles) => {
                      await repo.actualizarPapeles(procesoAbierto.id, papeles);
                      refresh();
                    }}
                  />
                )}
                {state.vista === "pagos" && (
                  <Pagos
                    proceso={procesoAbierto}
                    cuotasN={cuotasN}
                    setCuotasN={setCuotasN}
                    onAnular={(id) => {
                      setAnularId(id);
                      setMotivo("");
                      d({ type: "ABRIR_VENTANA", ventana: "anular" });
                    }}
                    onCuotas={async () => {
                      const n = Number(cuotasN);
                      if (!n) return;
                      await repo.actualizarCuotas(procesoAbierto.id, n);
                      d({ type: "CUOTAS_ACTUALIZADAS", cuotasPendientes: n });
                      refresh();
                    }}
                  />
                )}
              </aside>
            )}
        </div>
      </main>

      {state.ventana === "nuevoAbono" && (
        <Modal title="Cobrar" onClose={() => d({ type: "CERRAR_VENTANA" })}>
          {!abonoProcesoId && (
            <input
              className="mb-3 h-9 w-full rounded border px-2 text-sm"
              placeholder="Buscar nombre o cédula"
              value={busquedaAbono}
              onChange={(e) => setBusquedaAbono(e.target.value)}
            />
          )}
          {!abonoProcesoId && (
            <ul className="mb-3 max-h-40 overflow-auto text-sm">
              {filtrarCartera(procesos)
                .filter((p) =>
                  busquedaAbono
                    ? buscarProcesosPorCliente(busquedaAbono, clientes, [p])
                        .length > 0
                    : true,
                )
                .map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className="w-full py-1 text-left"
                      onClick={() => setAbonoProcesoId(p.id)}
                    >
                      {clienteNombre(clientes, p)} · {p.numero} · último{" "}
                      {ultimoAbonoDe(p)} · {formatPesos(p.valor)} ·{" "}
                      {formatPesos(saldoProceso(p))}
                    </button>
                  </li>
                ))}
            </ul>
          )}
          {saldoAbonoProc && (
            <>
              <p className="mb-2 text-sm">
                Saldo actual: {formatPesos(saldoActual)}
              </p>
              <label htmlFor="valor-abono" className="text-sm">
                Valor del abono
              </label>
              <input
                id="valor-abono"
                className="mb-2 h-9 w-full rounded border px-2"
                value={abonoValor}
                onChange={(e) => setAbonoValor(e.target.value)}
              />
              <p className="mb-2 text-sm">
                Saldo nuevo:{" "}
                {formatPesos(Math.max(0, saldoActual - valorAbonoNum))}
              </p>
              {supera && (
                <p className="mb-2 text-sm">El abono supera el saldo.</p>
              )}
              <Btn
                title="Confirmar el cobro y emitir recibo"
                disabled={supera || valorAbonoNum <= 0}
                onClick={() => void confirmarAbono()}
              >
                Confirmar
              </Btn>
            </>
          )}
        </Modal>
      )}

      {state.ventana === "recibo" && recibo && (
        <Modal title="Recibo" filete onClose={cerrarRecibo}>
          <pre className="mb-3 whitespace-pre-wrap text-sm">
            {construirRecibo(recibo)}
          </pre>
          <p className="mb-3 text-sm">{recibo.numero}</p>
          <div className="flex gap-2">
            <Btn
              title="Descargar el recibo como texto"
              onClick={() => {
                const blob = new Blob([construirRecibo(recibo)], {
                  type: "text/plain",
                });
                const a = document.createElement("a");
                a.href = URL.createObjectURL(blob);
                a.download = `${recibo.numero}.txt`;
                a.click();
              }}
            >
              Descargar
            </Btn>
            <a
              href="#copiar"
              className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm"
              style={{ borderColor: NEGRO, color: NEGRO }}
              title="Copiar el texto del recibo"
              onClick={(e) => {
                e.preventDefault();
                void navigator.clipboard.writeText(construirRecibo(recibo));
              }}
            >
              Copiar
            </a>
            <Btn
              kind="secondary"
              title="Cerrar el recibo y volver a pagos"
              onClick={cerrarRecibo}
            >
              Cerrar
            </Btn>
          </div>
        </Modal>
      )}

      {state.ventana === "anular" && (
        <Modal
          title="Anular abono"
          onClose={() => d({ type: "CERRAR_VENTANA" })}
        >
          <p className="mb-2 text-sm">El saldo todavía no cambia.</p>
          <label htmlFor="motivo-anular" className="text-sm">
            Motivo
          </label>
          <input
            id="motivo-anular"
            className="mb-3 h-9 w-full rounded border px-2"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
          />
          <div className="flex gap-2">
            <Btn
              kind="danger"
              title="Confirmar la anulación. El recibo queda como anulado."
              disabled={!motivo.trim()}
              onClick={() => void confirmarAnular()}
            >
              Confirmar
            </Btn>
            <Btn
              kind="secondary"
              title="Volver sin anular"
              onClick={() => d({ type: "CERRAR_VENTANA" })}
            >
              Volver
            </Btn>
          </div>
        </Modal>
      )}

      {state.ventana === "cierre" && procesoAbierto && (
        <Modal
          title="Cerrar proceso"
          onClose={() => d({ type: "CERRAR_VENTANA" })}
        >
          {cierrePaso === 1 ? (
            <>
              <p className="mb-3 text-sm">
                El proceso queda en pausa y sale de Cartera.
              </p>
              <Btn
                kind="danger"
                title="Confirmar que quiere cerrar este proceso"
                onClick={() => setCierrePaso(2)}
              >
                Sí, cerrar
              </Btn>
            </>
          ) : (
            <>
              <label htmlFor="motivo-cierre" className="text-sm">
                Motivo
              </label>
              <input
                id="motivo-cierre"
                className="mb-3 h-9 w-full rounded border px-2"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
              />
              <Btn
                kind="danger"
                title="Cerrar el proceso con este motivo"
                disabled={!motivo.trim()}
                onClick={async () => {
                  if (!motivo.trim()) return;
                  await repo.cerrarProceso(procesoAbierto.id, motivo.trim());
                  d({
                    type: "PROCESO_CERRADO",
                    motivo: motivo.trim(),
                    procesoId: procesoAbierto.id,
                  });
                  refresh();
                }}
              >
                Cerrar proceso
              </Btn>
            </>
          )}
        </Modal>
      )}

      {state.ventana === "cita" && (
        <Modal
          title={citaSeleccion ? "Cita" : "Nueva cita"}
          onClose={() => d({ type: "CERRAR_VENTANA" })}
        >
          <label htmlFor="titulo-cita" className="text-sm">
            Título
          </label>
          <input
            id="titulo-cita"
            className="mb-2 h-9 w-full rounded border px-2"
            value={citaDraft.titulo}
            onChange={(e) =>
              setCitaDraft({ ...citaDraft, titulo: e.target.value })
            }
          />
          <label className="text-sm">Día</label>
          <input
            type="date"
            className="mb-2 h-9 w-full rounded border px-2"
            value={citaDraft.fecha}
            onChange={(e) =>
              setCitaDraft({ ...citaDraft, fecha: e.target.value })
            }
          />
          <label className="text-sm">Hora</label>
          <input
            className="mb-2 h-9 w-full rounded border px-2"
            value={citaDraft.hora}
            onChange={(e) =>
              setCitaDraft({ ...citaDraft, hora: e.target.value })
            }
          />
          <label htmlFor="proceso-cita" className="text-sm">
            Proceso
          </label>
          <select
            id="proceso-cita"
            className="mb-2 h-9 w-full rounded border px-2"
            value={citaDraft.procesoId}
            onChange={(e) =>
              setCitaDraft({ ...citaDraft, procesoId: e.target.value })
            }
          >
            <option value="">Elegir proceso</option>
            {procesos
              .filter((p) => p.estadoCaso === "ACTIVO")
              .map((p) => {
                const c = clientes.find((x) => x.id === p.clienteId);
                return (
                  <option key={p.id} value={p.id}>
                    {p.numero} · {c?.nombre ?? ""}
                  </option>
                );
              })}
          </select>
          <div className="mb-3 flex flex-wrap gap-2">
            <Btn
              title="Guardar la cita en la semana"
              disabled={!citaDraft.procesoId}
              onClick={async () => {
                if (!citaDraft.procesoId) return;
                const cita: Cita = {
                  id: citaSeleccion?.id ?? `cita-${Date.now()}`,
                  procesoId: citaDraft.procesoId,
                  titulo: citaDraft.titulo || "Cita",
                  fecha: citaDraft.fecha,
                  hora: citaDraft.hora,
                  duracionMin: 60,
                  lugar: citaDraft.lugar,
                  avisoTresDias: true,
                  avisado: citaSeleccion?.avisado ?? false,
                };
                await repo.guardarCita(cita);
                setCitaSeleccion(null);
                setAviso("");
                d({ type: "CITA_GUARDADA" });
                refresh();
              }}
            >
              Guardar
            </Btn>
            <Btn
              kind="secondary"
              title="Armar el texto del aviso para copiar. No se envía solo."
              onClick={() => {
                const p = procesos.find((x) => x.id === citaDraft.procesoId);
                const nom = p ? clienteNombre(clientes, p) : "";
                setAviso(
                  `Hola ${nom}, le recuerdo su cita "${citaDraft.titulo}" el ${citaDraft.fecha} a las ${citaDraft.hora}. Puede copiar este texto a WhatsApp.`,
                );
                if (citaSeleccion && !citaSeleccion.avisado) {
                  const marcada = { ...citaSeleccion, avisado: true };
                  setCitaSeleccion(marcada);
                  void repo.guardarCita(marcada).then(() => refresh());
                }
              }}
            >
              Aviso
            </Btn>
            {citaSeleccion && (
              <>
                <Btn
                  kind="secondary"
                  title="Eliminar esta cita"
                  onClick={async () => {
                    await repo.eliminarCita(citaSeleccion.id);
                    d({ type: "CERRAR_VENTANA" });
                    refresh();
                  }}
                >
                  Eliminar
                </Btn>
                <Btn
                  kind="secondary"
                  title="Abrir la ficha del proceso"
                  onClick={() => {
                    d({ type: "ABRIR_PANEL", procesoId: citaDraft.procesoId });
                    d({ type: "SET_VISTA", vista: "ficha" });
                    setState((s) => ({ ...s, pantalla: "base" }));
                    navigate("/base");
                    d({ type: "CERRAR_VENTANA" });
                  }}
                >
                  Ver ficha
                </Btn>
              </>
            )}
          </div>
          {aviso && (
            <div className="space-y-2">
              <p className="text-sm whitespace-pre-wrap">{aviso}</p>
              <Btn
                kind="secondary"
                title="Copiar el aviso para enviarlo por WhatsApp"
                onClick={() => void navigator.clipboard.writeText(aviso)}
              >
                Copiar
              </Btn>
            </div>
          )}
        </Modal>
      )}

      {state.ventana === "nuevoProceso" && (
        <AltaProceso
          paso={altaPaso}
          setPaso={setAltaPaso}
          alta={alta}
          setAlta={setAlta}
          onClose={() => d({ type: "CERRAR_VENTANA" })}
          carpeta={snap.consecutivos.carpeta}
          numero={siguienteNumeroProceso({
            anio: anioDeOficina(OFICINA_HOY),
            numerosExistentes: procesos.map((p) => p.numero),
          })}
          onSave={async () => {
            const valor = Number(alta.valor) || 0;
            const primer = Number(alta.abono) || 0;
            const id = `p-nuevo-${Date.now()}`;
            const cid = `c-nuevo-${Date.now()}`;
            const anio = anioDeOficina(OFICINA_HOY);
            const numero = siguienteNumeroProceso({
              anio,
              numerosExistentes: procesos.map((p) => p.numero),
            });
            const cliente: ClienteOficina = {
              id: cid,
              nombre: alta.nombre,
              cedula: alta.cedula,
              telefono: alta.telefono,
              correo: alta.correo.trim() || undefined,
              direccion: alta.direccion.trim() || undefined,
              barrio: alta.barrio.trim() || undefined,
              procesos: [id],
            };
            const proceso: ProcesoOficina = {
              id,
              numero,
              valor,
              estadoCaso: "ACTIVO",
              clienteId: cid,
              carpeta: snap.consecutivos.carpeta,
              clase: alta.clase,
              cuota: Number(alta.cuota) || 0,
              referido: alta.comisionista.trim() || null,
              abonos: [],
              papeles: papelesParaClase(alta.clase),
            };
            await repo.guardarProceso(proceso, cliente);
            if (primer > 0) {
              const { recibo: r } = await registrarAbono(repo, {
                procesoId: id,
                valor: primer,
              });
              setRecibo(r);
              d({ type: "PROCESO_CREADO_CON_ABONO", procesoId: id });
              if (state.pantalla === "tablero" || state.pantalla === "agenda") {
                navigate("/base");
              }
            } else {
              d({ type: "CERRAR_VENTANA" });
              d({ type: "ABRIR_PANEL", procesoId: id });
            }
            refresh();
          }}
        />
      )}
    </div>
  );
}

function ultimoAbonoDe(proceso: ProcesoOficina): string {
  const fechas = proceso.abonos
    .filter((a) => a.estado === "valido" && a.fecha)
    .map((a) => a.fecha as string)
    .sort();
  return fechas[fechas.length - 1] ?? "—";
}

function TablaProcesos({
  filas,
  clientes,
  agenda,
  abierto,
  onOpen,
}: {
  filas: ProcesoOficina[];
  clientes: ClienteOficina[];
  agenda: Cita[];
  abierto: string;
  onOpen: (id: string) => void;
}) {
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b">
          <th className="p-2">Carpeta</th>
          <th className="p-2">Proceso</th>
          <th className="p-2">Cliente</th>
          <th className="p-2">Clase</th>
          <th className="p-2">Valor</th>
          <th className="p-2">Saldo</th>
          <th className="p-2">Caso</th>
          <th className="p-2">Pago</th>
          <th className="p-2">Próxima fecha</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((p) => {
          const c = clientes.find((x) => x.id === p.clienteId);
          const saldo = saldoProceso(p);
          const prox = agenda
            .filter((a) => a.procesoId === p.id)
            .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
          return (
            <tr
              key={p.id}
              className="cursor-pointer border-b"
              style={{ background: abierto === p.id ? "#f4f4f4" : undefined }}
              onClick={() => onOpen(p.id)}
            >
              <td className="p-2">{p.carpeta ?? "—"}</td>
              <td className="p-2">{p.numero}</td>
              <td className="p-2">{c?.nombre}</td>
              <td className="p-2">{p.clase}</td>
              <td className="p-2">{formatPesos(p.valor)}</td>
              <td className="p-2">{formatPesos(saldo)}</td>
              <td className="p-2">{p.estadoCaso}</td>
              <td className="p-2">{estadoPagoFromSaldo(saldo)}</td>
              <td className="p-2">{prox?.fecha ?? "Sin fecha"}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Ficha({
  proceso,
  cliente,
  agenda,
  onAgendar,
  onPapel,
}: {
  proceso: ProcesoOficina;
  cliente: ClienteOficina;
  agenda: Cita[];
  onAgendar?: () => void;
  onPapel: (p: Papel[]) => void;
}) {
  const saldo = saldoProceso(proceso);
  const predio = esClasePredio(proceso.clase);
  return (
    <div className="space-y-3 text-sm">
      <section>
        <h3 className="font-medium">Cliente</h3>
        <p>{cliente.nombre}</p>
        <p>Cédula {cliente.cedula}</p>
        <p>{cliente.telefono}</p>
        {cliente.correo ? <p>{cliente.correo}</p> : null}
        {cliente.direccion ? <p>{cliente.direccion}</p> : null}
        {cliente.barrio ? <p>Barrio {cliente.barrio}</p> : null}
      </section>
      <section>
        <h3 className="font-medium">Trabajo</h3>
        <p>Carpeta {proceso.carpeta}</p>
        <p>Proceso {proceso.numero}</p>
        <p>{proceso.clase}</p>
        <p>{proceso.estadoCaso}</p>
        {proceso.radicado ? <p>Radicado {proceso.radicado}</p> : null}
        {proceso.juzgado ? <p>Juzgado {proceso.juzgado}</p> : null}
        <p>Valor {formatPesos(proceso.valor)}</p>
        <p>Abonado {formatPesos(pagadoProceso(proceso))}</p>
        <p>Saldo {formatPesos(saldo)}</p>
        {proceso.referido ? <p>Comisionista {proceso.referido}</p> : null}
      </section>
      <section>
        <h3 className="font-medium">Agenda</h3>
        {agenda.length === 0 && <p className="text-neutral-500">Sin fecha</p>}
        {agenda.length === 0 && onAgendar && (
          <Btn
            kind="secondary"
            title="Agendar una cita o audiencia de este proceso"
            onClick={onAgendar}
          >
            Agendar
          </Btn>
        )}
        {agenda.map((a) => (
          <p key={a.id}>
            {a.fecha} {a.hora} · {a.titulo} ·{" "}
            {a.avisado ? "Avisado" : "Sin aviso"}
          </p>
        ))}
      </section>
      {predio && (
        <section>
          <h3 className="font-medium">Papeles</h3>
          {(proceso.papeles ?? []).map((papel) => (
            <button
              key={papel.tipo}
              type="button"
              title={`Pasar ${papel.tipo} de ${papel.estado} al siguiente estado`}
              className="mr-2 mt-1 rounded border px-2 py-1 text-xs"
              onClick={() => {
                const next = (proceso.papeles ?? []).map((x) =>
                  x.tipo === papel.tipo
                    ? { ...x, estado: nextPapel(x.estado) }
                    : x,
                );
                onPapel(next);
              }}
            >
              {etiquetaPapel(papel.tipo)}: {etiquetaEstadoPapel(papel.estado)}
            </button>
          ))}
        </section>
      )}
    </div>
  );
}

function Pagos({
  proceso,
  cuotasN,
  setCuotasN,
  onAnular,
  onCuotas,
}: {
  proceso: ProcesoOficina;
  cuotasN: string;
  setCuotasN: (s: string) => void;
  onAnular: (id: string) => void;
  onCuotas: () => void;
}) {
  const saldo = saldoProceso(proceso);
  const n = Number(cuotasN) || proceso.cuotasPendientes || 0;
  const preview =
    n > 0
      ? repartirCuotasPendientes({
          saldoPendiente: saldo,
          cuotasPagadas: [],
          cuotasPendientes: n,
        })
      : [];
  return (
    <div className="space-y-3 text-sm">
      <p>
        Saldo {formatPesos(saldo)} · {estadoPagoFromSaldo(saldo)}
      </p>
      {(preview[0] || proceso.cuota || 0) > 0 && (
        <p>Siguiente cuota {formatPesos(preview[0] || proceso.cuota || 0)}</p>
      )}
      <div>
        <label htmlFor="cuotas-pendientes">Cuotas pendientes</label>
        <div className="mt-1 flex gap-2">
          <input
            id="cuotas-pendientes"
            className="h-9 w-24 rounded border px-2"
            value={cuotasN}
            onChange={(e) => setCuotasN(e.target.value)}
          />
          <Btn
            kind="secondary"
            title="Repartir el saldo en esas cuotas. Las pagadas no se tocan."
            onClick={onCuotas}
          >
            Guardar
          </Btn>
        </div>
        {preview.length > 0 && (
          <p className="mt-1 text-neutral-500">
            Cuota que resulta: {formatPesos(preview[0] ?? 0)} (última{" "}
            {formatPesos(preview.at(-1) ?? 0)})
          </p>
        )}
      </div>
      <table className="w-full text-left">
        <thead>
          <tr className="border-b">
            <th className="py-1">Recibo</th>
            <th>Valor</th>
            <th>Estado</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {proceso.abonos.map((a) => (
            <tr key={a.id} className="border-b">
              <td className="py-1">{a.numeroRecibo}</td>
              <td>{formatPesos(a.valor)}</td>
              <td>
                {a.estado === "anulado"
                  ? "Anulado"
                  : a.requiereRevision
                    ? "Revisar"
                    : "Válido"}
                {a.requiereRevision && a.estado !== "anulado" ? (
                  <span className="ml-1 text-xs text-neutral-500">
                    recibo histórico
                  </span>
                ) : null}
              </td>
              <td>
                {a.estado === "valido" && (
                  <Btn
                    kind="danger"
                    title="Anular este recibo. Queda en el historial."
                    onClick={() => onAnular(a.id)}
                  >
                    Anular
                  </Btn>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function AccionesMenu({
  onCerrar,
  onAgendar,
}: {
  onCerrar: () => void;
  onAgendar: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative mb-3">
      <Btn
        kind="secondary"
        title="Agendar o cerrar este proceso"
        onClick={() => setOpen((o) => !o)}
      >
        Acciones
      </Btn>
      {open && (
        <div
          role="menu"
          className="absolute z-20 mt-1 w-48 rounded-md border bg-white p-1 shadow"
        >
          <button
            type="button"
            role="menuitem"
            className="block w-full px-2 py-1.5 text-left text-sm"
            onClick={() => {
              setOpen(false);
              onAgendar();
            }}
          >
            Agendar
          </button>
          <button
            type="button"
            role="menuitem"
            className="block w-full px-2 py-1.5 text-left text-sm"
            onClick={() => {
              setOpen(false);
              onCerrar();
            }}
          >
            Cerrar proceso
          </button>
        </div>
      )}
    </div>
  );
}

function AgendaSemana({
  semana,
  setSemana,
  agenda,
  onEmpty,
  onBlock,
}: {
  semana: Date;
  setSemana: (d: Date) => void;
  agenda: Cita[];
  onEmpty: (fecha: string, hora: string) => void;
  onBlock: (c: Cita) => void;
}) {
  const hoy = OFICINA_HOY;
  const dias = DIAS.map((_, i) => addDays(semana, i));
  return (
    <div>
      <div className="mb-3 flex items-center gap-2">
        <button
          type="button"
          title="Semana anterior"
          onClick={() => setSemana(addDays(semana, -7))}
        >
          ←
        </button>
        <p className="text-sm">
          {ymd(semana)} — {ymd(addDays(semana, 6))}
        </p>
        <button
          type="button"
          title="Semana siguiente"
          onClick={() => setSemana(addDays(semana, 7))}
        >
          →
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr>
              <th className="w-14 p-1" />
              {dias.map((d, i) => (
                <th key={i} className="p-1 font-medium">
                  <span className="inline-flex items-center gap-1">
                    {DIAS[i]} {d.getDate()}
                    {ymd(d) === hoy && (
                      <span
                        className="inline-block size-2 rounded-full"
                        style={{ backgroundColor: ORO }}
                      />
                    )}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {HORAS.map((hora) => (
              <tr key={hora}>
                <td className="p-1 text-neutral-500">{hora}</td>
                {dias.map((d, i) => {
                  const fecha = ymd(d);
                  const bloques = agenda.filter(
                    (c) => c.fecha === fecha && c.hora === hora,
                  );
                  return (
                    <td key={i} className="border p-0 align-top">
                      {bloques.map((bloque) => (
                        <button
                          key={bloque.id}
                          type="button"
                          className="block min-h-8 w-full bg-neutral-100 px-1 text-left"
                          title={`Abrir ${bloque.titulo}`}
                          onClick={() => onBlock(bloque)}
                        >
                          {bloque.titulo}
                        </button>
                      ))}
                      <button
                        type="button"
                        data-hora={
                          i === 0 && bloques.length === 0 ? hora : undefined
                        }
                        className="block h-6 w-full"
                        title={`Crear cita a las ${hora}`}
                        onClick={() => onEmpty(fecha, hora)}
                      />
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AltaProceso({
  paso,
  setPaso,
  alta,
  setAlta,
  onClose,
  onSave,
  carpeta,
  numero,
}: {
  paso: number;
  setPaso: (n: number) => void;
  alta: {
    nombre: string;
    cedula: string;
    telefono: string;
    correo: string;
    direccion: string;
    barrio: string;
    clase: string;
    valor: string;
    cuota: string;
    abono: string;
    comisionista: string;
  };
  setAlta: (a: typeof alta) => void;
  onClose: () => void;
  onSave: () => void;
  carpeta: number;
  numero: string;
}) {
  return (
    <Modal title="Nuevo proceso" onClose={onClose}>
      <p className="mb-3 text-sm text-neutral-500">Paso {paso} de 3</p>
      {paso === 1 && (
        <div className="space-y-2">
          <label className="text-sm">Nombre</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.nombre}
            onChange={(e) => setAlta({ ...alta, nombre: e.target.value })}
          />
          <label className="text-sm">Cédula</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.cedula}
            onChange={(e) => setAlta({ ...alta, cedula: e.target.value })}
          />
          <label className="text-sm">Teléfono</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.telefono}
            onChange={(e) => setAlta({ ...alta, telefono: e.target.value })}
          />
          <label className="text-sm">Correo</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.correo}
            onChange={(e) => setAlta({ ...alta, correo: e.target.value })}
          />
          <label className="text-sm">Dirección</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.direccion}
            onChange={(e) => setAlta({ ...alta, direccion: e.target.value })}
          />
          <label className="text-sm">Barrio</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.barrio}
            onChange={(e) => setAlta({ ...alta, barrio: e.target.value })}
          />
        </div>
      )}
      {paso === 2 && (
        <div className="space-y-2">
          <label className="text-sm">Clase</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.clase}
            onChange={(e) => setAlta({ ...alta, clase: e.target.value })}
          />
          <label className="text-sm">Valor</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.valor}
            onChange={(e) => setAlta({ ...alta, valor: e.target.value })}
          />
          <label className="text-sm">Cuota</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.cuota}
            onChange={(e) => setAlta({ ...alta, cuota: e.target.value })}
          />
          <label className="text-sm">Abono</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.abono}
            onChange={(e) => setAlta({ ...alta, abono: e.target.value })}
          />
        </div>
      )}
      {paso === 3 && (
        <div className="space-y-2">
          <p className="text-sm">Carpeta {carpeta}</p>
          <p className="text-sm">Proceso {numero}</p>
          <label className="text-sm">Comisionista</label>
          <input
            className="h-9 w-full rounded border px-2"
            value={alta.comisionista}
            onChange={(e) => setAlta({ ...alta, comisionista: e.target.value })}
          />
        </div>
      )}
      <div className="mt-4 flex gap-2">
        {paso > 1 && (
          <Btn
            kind="secondary"
            title="Volver al paso anterior"
            onClick={() => setPaso(paso - 1)}
          >
            Atrás
          </Btn>
        )}
        {paso < 3 && (
          <Btn title="Siguiente paso" onClick={() => setPaso(paso + 1)}>
            Siguiente
          </Btn>
        )}
        {paso === 3 && (
          <Btn
            title="Guardar el proceso. Carpeta, número y recibo salen solos."
            onClick={onSave}
          >
            Guardar
          </Btn>
        )}
        <Btn
          kind="secondary"
          title="Cancelar. No se crea el proceso."
          onClick={onClose}
        >
          Cancelar
        </Btn>
      </div>
    </Modal>
  );
}
