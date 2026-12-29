# Oficina al día — suite de pruebas MVP

Pruebas **rojas por diseño** hasta que exista la implementación en `src/oficina/**` (dominio, estado, persistencia, UI). Fuente de verdad: `plan-mvp.md` secciones 4, 6 y 7.

## Cómo ejecutar

### Vitest (dominio, estado, intención, tema)

```bash
# Solo Oficina — proyecto Node `oficina` (sin navegador)
npx vitest run --config vitest.config.ts --project oficina

# Alternativa: filtrar rutas
npx vitest run --config vitest.config.ts --project oficina src/oficina/domain

# Un archivo
npx vitest run --config vitest.config.ts --project app src/oficina/domain/saldo.test.ts
```

Nota: el proyecto `app` usa navegador Playwright en headless; los archivos bajo `src/oficina/` declaran `// @vitest-environment node` para lógica pura.

### Playwright (flujos §4 y §6)

Requiere la app en marcha (p. ej. `make start-app-e2e` o `npm run dev` con `PLAYWRIGHT_BASE_URL`).

```bash
# Solo specs Oficina
npx playwright test e2e/oficina

# Un flujo
npx playwright test e2e/oficina/login-nav.spec.ts
```

Variables opcionales: `OFICINA_E2E_PASSWORD` (clave de Nelson en e2e), `PLAYWRIGHT_BASE_URL` (default `http://localhost:5175`).

---

## Mapa archivo → requisitos del plan

| Archivo | Plan |
|--------|------|
| `src/oficina/domain/saldo.test.ts` | §2 saldo/pago; §5 F5 anular R-204; §7 Marina |
| `src/oficina/domain/estadoCaso.test.ts` | §2 estados caso; §7 Camilo/Patricia/Ricardo |
| `src/oficina/domain/recibos.test.ts` | §2 recibos únicos, anulados no reutilizados |
| `src/oficina/domain/receiptAssignment.test.ts` | §2 navegador no asigna recibo |
| `src/oficina/domain/busqueda.test.ts` | §4 búsqueda; §7 Elena cédula |
| `src/oficina/domain/cartera.test.ts` | §6 Fase 6 cartera |
| `src/oficina/domain/abonosScreen.test.ts` | §6 pagado activo → Pagado |
| `src/oficina/domain/cuotas.test.ts` | §2/§5 cuotas pendientes |
| `src/oficina/domain/consecutivos.test.ts` | §2 proceso 2027 → 001 |
| `src/oficina/domain/excelLoad.test.ts` | §5 Fase 8; §7 caja y conteos |
| `src/oficina/state/reducer-*.test.ts` | §4 tablas de estado (login, base, abono, anular, agenda) |
| `src/oficina/intention/section6.test.ts` | §6 pruebas de intención (dominio/repositorio) |
| `src/oficina/sync/saldoConsistencia.test.ts` | §7 misma cifra en todas las pantallas |
| `src/oficina/theme/tokens.test.ts` | §3 color dorado decorativo |
| `src/oficina/navigation/mainNav.test.ts` | §5 Fase 0 navegación |
| `src/oficina/persistence/reload.test.ts` | §5 F1 / §6 persistencia |
| `e2e/oficina/*.spec.ts` | §4 flujos, §6 intenciones visuales, §9 revisión |

Fixtures compartidas: `src/oficina/test/fixtures/sampleDay.ts`.

---

## Módulos que debe exponer la implementación

Los tests importan (entre otros):

- `@/oficina/domain/saldo`, `estadoCaso`, `recibos`, `receiptPolicy`, `busqueda`, `cartera`, `abonosScreen`, `cuotas`, `consecutivos`, `excelImport`, `operaciones`, `consistencia`, `oficinaRepository`
- `@/oficina/state/reducer`
- `@/oficina/theme/tokens`, `@/oficina/navigation/mainNav`
- `@/oficina/persistence/store`, `@/oficina/persistence/memoryRepositorio`

Hasta que existan, Vitest fallará al resolver módulos (comportamiento esperado).