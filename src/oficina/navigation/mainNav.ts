export type NavItem = {
  id: "tablero" | "base" | "cartera" | "abonos" | "agenda";
  etiqueta: string;
  href: string;
};

export const mainNavItems: NavItem[] = [
  { id: "tablero", etiqueta: "Tablero", href: "/tablero" },
  { id: "base", etiqueta: "Base de datos", href: "/base" },
  { id: "cartera", etiqueta: "Cartera", href: "/cartera" },
  { id: "abonos", etiqueta: "Abonos", href: "/abonos" },
  { id: "agenda", etiqueta: "Agenda", href: "/agenda" },
];

export function navExcluyeCrmVentas(): boolean {
  const labels = mainNavItems.map((i) => i.etiqueta.toLowerCase()).join(" ");
  return !/deal|negocio|company|empresa|pipeline|embudo/.test(labels);
}

export function pantallaDesdeRuta(pathname: string): NavItem["id"] | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/" || clean === "/tablero") return "tablero";
  const hit = mainNavItems.find((item) => item.href === clean);
  return hit?.id ?? null;
}
