# Plan del MVP — Oficina al día sobre Atomic CRM

Documento interno. 29 de diciembre de 2026.  
Cliente: Jaime Nelson Henao Ramírez. Reunión siguiente: 4 de enero de 2027.

Este plan convierte el canvas `oficina-al-dia-mock.canvas.tsx` en el MVP. La base técnica es Atomic CRM. El contrato de pantallas sigue en `plan-mock.md`. El recorrido de hoy está en `user-journey.md`. El precio y las garantías están en `cotizacion.md`.

El canvas es la referencia de interacción. El MVP es la referencia de funcionamiento: guarda datos, numera recibos y deja entrar solo a Nelson.

---

## 1. Qué queda decidido

1. El producto se construye sobre Atomic CRM: React 19, Vite, React Router, Supabase. Un solo stack. Sin Next.js y sin FastAPI.
2. Atomic CRM entra como andamiaje: login, sesión, contactos, listas, formularios y Postgres. El producto de Nelson es la gestión de su práctica. El tablero de ventas, las empresas y el embudo de negocios salen de la navegación.
3. La unidad de trabajo es el proceso. El cliente es el primer bloque de la ficha. Un cliente puede tener varios procesos.
4. Caja cobrada y saldo por cobrar se muestran separados. El saldo no se presenta como ganancia.
5. Un abono con recibo se anula. El recibo viejo queda en el historial como anulado. El abono correcto sale con un recibo nuevo.
6. El usuario puede cambiar cuántas cuotas faltan. Las cuotas ya pagadas se quedan. El saldo se reparte de nuevo.
7. Cerrar un proceso pide confirmación y un motivo. Cerrar pausa el caso y lo saca de Cartera.
8. El dorado de Don Nelson, `#EFBF04`, es color decorativo. Las acciones son negro sobre blanco.

Fuera de este MVP, igual que en la cotización: vigilancia de la Rama, portal del cliente, factura DIAN, Instagram, escritos con inteligencia artificial y WhatsApp automático. El aviso al cliente es un texto para copiar.

---

## 2. Cómo se usa Atomic CRM

| Pieza de Atomic CRM | Uso en Oficina al día |
|---|---|
| Login y sesión de Supabase | Entrada de Nelson. Un usuario. |
| Contactos | Clientes: nombre, cédula, teléfono, correo, dirección, barrio. |
| Layout, listas y formularios | Base visual de las pantallas. Se reemplaza el contenido. |
| Postgres, vistas y migraciones | Tablas de proceso, abono, recibo, cuota y agenda. |
| Edge function de usuarios | Se conserva para la cuenta. |
| Negocios, empresas, notas, correo entrante, tareas genéricas | Fuera de la navegación del MVP. |

Tablas propias del MVP:

| Tabla | Qué guarda |
|---|---|
| `clientes` | Contacto de Atomic, más cédula, barrio y teléfono. |
| `procesos` | Carpeta, número, clase, valor, estado del caso, motivo de cierre, radicado, juzgado, referido, comisión, cuota, cadencia, próximo abono, días de aviso. |
| `abonos` | Proceso, fecha, valor, número de recibo, estado `valido` o `anulado`, motivo de anulación, recibo que reemplaza. |
| `recibos` | Número único, abono, texto emitido, fecha. El número anulado no se reutiliza. |
| `agenda` | Proceso, título, fecha, hora, duración, lugar, aviso de 3 días, si ya se avisó. |
| `papeles` | Proceso de predio: poder, certificado, plano, pruebas. Estado falta, recibido o archivo. |
| `consecutivos` | Carpeta, número de proceso del año y último recibo. |

El saldo, el estado del pago y el plan de cuotas se calculan. No se escriben a mano.

- Pagado = suma de abonos válidos.
- Saldo = valor − pagado. Un abono anulado no suma.
- Pago `TERMINADO` cuando el saldo llega a 0. Pago `PENDIENTE` si queda saldo.
- Estado del caso: `ACTIVO`, `CANCELADO` o `ANULADO`. `TERMINADO` no cierra el caso.
- `no arrancó` deja el caso en `ANULADO`. `terminó` y `dejó de pagar` lo dejan en `CANCELADO`.

La llave de un proceso es un id interno. El número `2026-012` se puede repetir entre clientes. En la migración, el cruce con el Excel sigue siendo proceso + cédula + valor.

El número de proceso de 2027 reinicia en `001`. El recibo nuevo sigue el consecutivo y nunca repite un número ya emitido, tampoco uno anulado.

Las escrituras de plata pasan por una función de Postgres: registrar abono, anular abono, emitir recibo. El navegador no asigna el número de recibo.

---

## 3. Color

El dorado se vio en la marca de Don Nelson: `#EFBF04`.

| Uso | Color | Dónde |
|---|---|---|
| Fondo | Blanco `#FFFFFF` | Pantalla, paneles, ventanas. |
| Texto y acciones | Negro `#111111` | Títulos, tablas, botones, bordes de acción. |
| Acción principal | Fondo negro, texto blanco | Entrar, Nuevo proceso, Abonar, Confirmar, Guardar, Reactivar. |
| Acción secundaria | Borde negro, fondo blanco, texto negro | Nuevo abono, Acciones, Copiar, Cancelar, Ver ficha. |
| Acción de peligro | Borde negro, texto negro, y la palabra del acto | Cerrar proceso, Anular abono, Sí, cerrar. La confirmación y el motivo cargan el peso. |
| Decoración | Dorado `#EFBF04` | Línea bajo el nombre Oficina al día, marca de la pestaña activa, filete del recibo, punto del día de hoy en la agenda. |
| Texto de apoyo | Gris | Etiquetas, fechas vacías, “Sin fecha”. |

El dorado no pinta botones, no rellena la fila seleccionada y no marca un saldo. La fila abierta se distingue con un fondo gris muy claro y texto negro.

Cada botón lleva un texto de ayuda con lo que hace.

---

## 4. Estado de la aplicación

El estado visible se describe así. Cada fila es un corte que la revisión final tiene que recorrer.

Campos:

- `sesion`: `fuera` o `dentro`
- `pantalla`: `tablero`, `base`, `cartera`, `abonos`, `agenda`
- `panel`: id del proceso abierto, o vacío
- `vista`: `ficha` o `pagos`
- `ventana`: vacía, `nuevoProceso`, `nuevoAbono`, `recibo`, `anular`, `cuotas`, `cita`, `cierre`
- `alcance`: `activos` o `todos`
- `periodo`: `mes` o `anio`

### Entrada y navegación

| Estado actual | Evento (acción del usuario) | Nuevo estado | Efecto visual en pantalla |
|---|---|---|---|
| `sesion: fuera` | Escribe la clave y pulsa Entrar | `sesion: dentro`, `pantalla: tablero` | Cae en Hoy. Ve caja, casos, por cobrar y próxima fecha. |
| `sesion: fuera` | Pulsa Entrar con la clave vacía o mala | `sesion: fuera` | Sigue en la entrada. El tablero no aparece. |
| `sesion: dentro`, `pantalla: tablero` | Pulsa Cartera | `pantalla: cartera`, `panel` vacío | Ve solo procesos activos con saldo, teléfono y último abono. |
| `sesion: dentro` | Pulsa Salir | `sesion: fuera` | Vuelve a la entrada. Al entrar de nuevo, los datos siguen guardados. |
| `pantalla: tablero`, `periodo: anio` | Pulsa Este mes | `periodo: mes` | La caja pasa a la del mes. Debajo se lee la comparación con el mes anterior. |
| `pantalla: tablero` | Pulsa Casos activos | `pantalla: base`, `alcance: activos` | Abre la base con los procesos de la mesa. |
| `pantalla: tablero` | Pulsa Por cobrar | `pantalla: cartera` | Abre la lista de quien todavía debe. |
| `pantalla: tablero` | Pulsa Próxima fecha | `pantalla: agenda` | Abre la semana de esa fecha. |

### Base, panel y búsqueda

| Estado actual | Evento (acción del usuario) | Nuevo estado | Efecto visual en pantalla |
|---|---|---|---|
| `pantalla: base`, `panel` vacío | Clic en la fila de un proceso | `panel: ese proceso`, `vista: ficha` | Abre el panel derecho. La fila queda marcada. La tabla sigue visible. |
| `panel` abierto | Clic en la X del panel | `panel` vacío | El panel se cierra. La lista queda donde estaba. |
| `panel` abierto, `vista: ficha` | Pulsa Pagos | `vista: pagos` | Ve falta, siguiente cuota, plan y recibos. |
| `pantalla: base`, `alcance: activos` | Pulsa Todos | `alcance: todos` | Aparecen también los cancelados y anulados. |
| `pantalla: base` | Escribe un nombre o una cédula, con o sin puntos | misma pantalla, lista filtrada | Quedan las filas de ese cliente. Si tiene dos procesos, salen los dos. |
| `pantalla: cartera` o `abonos` | Escribe nombre o cédula | lista filtrada | El mismo criterio de búsqueda. |
| `panel` de un cliente con otro proceso | Pulsa el otro número de proceso | `panel: el otro proceso` | El panel cambia de proceso y conserva la vista. |

### Alta, abono y recibo

| Estado actual | Evento (acción del usuario) | Nuevo estado | Efecto visual en pantalla |
|---|---|---|---|
| Cualquier pantalla dentro | Pulsa Nuevo proceso | `ventana: nuevoProceso`, paso 1 | Abre la ventana de alta. Valor, abono y cuota arrancan en 0. |
| `ventana: nuevoProceso`, paso 3 | Guarda con abono mayor que 0 | `ventana: recibo`, `panel` del proceso nuevo, `vista: pagos` | El proceso queda creado. Se abre el recibo de ese abono. |
| `ventana: nuevoProceso` | Pulsa Cancelar o la X | `ventana` vacía | No se crea el proceso. |
| Proceso activo con saldo | Pulsa Abonar | `ventana: nuevoAbono`, proceso ya elegido | Ve saldo actual. El campo de abono arranca en 0. El saldo nuevo se mueve al escribir. |
| `ventana: nuevoAbono` | Confirma un abono válido | `ventana: recibo` | El saldo baja. El recibo nuevo muestra número, cliente, valor y saldo. |
| `ventana: nuevoAbono` | Escribe un abono mayor que el saldo | `ventana: nuevoAbono` | Avisa que supera el saldo. Confirmar queda apagado. |
| `ventana: recibo` | Pulsa Descargar o Copiar | `ventana: recibo` | Descarga o copia el recibo. La ventana sigue abierta. |
| `ventana: recibo` | Pulsa Cerrar | `ventana` vacía, `vista: pagos` | Vuelve al plan de pagos del proceso. |

### Anular, cuotas, cierre y agenda

| Estado actual | Evento (acción del usuario) | Nuevo estado | Efecto visual en pantalla |
|---|---|---|---|
| `vista: pagos`, abono válido | Pulsa Anular en ese recibo | `ventana: anular` | Pide confirmación y motivo. El saldo todavía no cambia. |
| `ventana: anular` | Confirma la anulación | `ventana` vacía, `vista: pagos` | El recibo queda marcado Anulado. El saldo sube. Cartera, Abonos y la caja cuentan el mismo saldo. |
| `ventana: anular` | Pulsa Volver | `ventana` vacía | El recibo sigue válido. Nada más cambia. |
| `vista: pagos`, saldo pendiente | Cambia cuántas cuotas faltan y confirma | `vista: pagos` | Las cuotas pagadas siguen. Las pendientes se reparten de nuevo. La última absorbe el peso que no divide exacto. |
| Proceso activo | Acciones, luego Cerrar proceso | `ventana: cierre`, paso de confirmación | Avisa que el proceso queda en pausa. |
| `ventana: cierre`, confirmado | Elige motivo y pulsa Cerrar proceso | `alcance: todos`, `panel` del proceso cerrado | El caso queda `CANCELADO` o `ANULADO`. Sale de Cartera. |
| Proceso cerrado | Pulsa Reactivar | caso `ACTIVO`, `alcance: activos` | Vuelve a la mesa. Si debe, vuelve a Cartera. |
| `pantalla: agenda` | Clic en una hora vacía | `ventana: cita`, bloque de esa hora | Abre el alta de la cita a la izquierda. |
| `ventana: cita` | Guarda título, hora y proceso | `ventana` vacía | El bloque queda en la semana. La fila del proceso muestra esa fecha. |
| Cita guardada | Pulsa Aviso | texto del aviso a la vista | El texto queda listo para copiar. No se envía solo. |

---

## 5. Fases

Cada fase termina con sus pruebas de intención. La fase siguiente empieza cuando esas pruebas pasan sobre datos guardados.

### Fase 0 — Base y color

Arrancar Atomic CRM en local. Dejar un solo usuario. Sacar de la navegación negocios, empresas y el embudo. Poner el nombre Oficina al día, el filete dorado y los botones negros sobre blanco.

Corte de salida: Nelson entra y ve la barra con Tablero, Base de datos, Cartera, Abonos y Agenda. Ningún botón de acción usa el dorado.

### Fase 1 — Datos del proceso

Crear las tablas, las vistas de saldo y la función que numera recibos. Sembrar la muestra del canvas, sin datos reales: un cliente con dos procesos, un caso pagado que sigue activo, un cancelado, un anulado y las tres fechas de marzo.

Corte de salida: recargar la página conserva la muestra. El saldo de cada proceso coincide con valor menos abonos válidos.

### Fase 2 — Tablero

Hoy responde caja, casos activos, por cobrar y próxima fecha. Este mes y Este año cambian la caja. Casos abre la base, Por cobrar abre Cartera, Próxima fecha abre Agenda. A la derecha, hasta cinco nombres para llamar y las fechas cercanas.

Corte de salida: las cuatro cifras y los dos atajos llevan a la pantalla correcta.

### Fase 3 — Base de datos y ficha

Tabla de procesos. Búsqueda por nombre o cédula. Filtros Activos, Todos, Deben, Con fecha y clase. Clic en la fila abre el panel, sin salir de la lista. La ficha muestra cliente, trabajo, agenda y papeles. Pagos muestra saldo, plan y recibos.

Corte de salida: buscar `42118776` deja solo a Elena Vargas. Abrir Marina muestra sus dos procesos.

### Fase 4 — Nuevo proceso y nuevo abono

Alta en tres pasos: cliente, proceso y plata, comisionista. Carpeta, número de proceso y recibo salen solos. Nuevo abono busca por nombre o cédula, muestra el saldo en vivo y, al confirmar, abre el recibo.

Corte de salida: un abono válido baja el saldo en la ficha, en Abonos, en Cartera y en la caja. El recibo se puede descargar y copiar.

### Fase 5 — Anular abono y cambiar cuotas

En Pagos, cada abono válido se puede anular con confirmación y motivo. El recibo anulado permanece. El siguiente abono correcto emite un número nuevo y dice a qué recibo reemplaza. En el mismo panel se cambian las cuotas que faltan. Antes de guardar se ve la cuota que resulta.

Corte de salida: anular `R-204` de Marina sube su saldo de $2.500.000 a $3.000.000. Cambiar sus cuotas pendientes no mueve el saldo ni los recibos pagados.

### Fase 6 — Cartera y Abonos

Cartera lista solo activos con saldo, con teléfono, último abono y días. Abonos muestra una fila por proceso activo: falta, siguiente cuota y avance. Las dos pantallas buscan por nombre o cédula y abren el panel.

Corte de salida: un proceso cerrado con saldo no aparece en Cartera. Un proceso pagado y activo aparece en Abonos como Pagado.

### Fase 7 — Agenda, cierre y papeles

Agenda semanal de domingo a sábado, horas de 8 a 17. Clic en la hora crea. Clic en el bloque edita, elimina, abre la ficha o marca el aviso. Cerrar pide Sí, cerrar y un motivo. Reactivar devuelve el caso a la mesa. En predio, cada papel pasa de falta a recibido y a archivo.

Corte de salida: la cita nueva aparece en la agenda, en la ficha y, si es la más cercana, en el tablero. Cerrar saca el proceso de Cartera. Reactivar lo devuelve.

### Fase 8 — Carga del archivo

Cargar `BASE DE DATOS 2026.xlsm`: 110 casos y 264 abonos. Cruzar por proceso, cédula y valor. Los cancelados de 2023 sin abonos quedan como historia, sin inventar deuda. Respaldar el Excel. Dejar el consecutivo de 2027 en `001`. Los recibos viejos en `0`, vacíos o repetidos se conservan como historia y se marcan para revisión. Los recibos nuevos ya no repiten número.

Corte de salida: Nelson reconoce a sus clientes. La caja 2026 de abonos es $87.080.000. Diciembre 2026 es $250.000. Por cobrar cuenta solo activos con saldo.

### Fase 9 — Revisión de la interacción

Al terminar los cortes, recorrer el MVP en el navegador con las herramientas de interacción. Cada fila de la sección 4 se ejecuta de punta a punta. Se mira el efecto en la pantalla de origen y en las pantallas que leen el mismo dato.

La revisión comprueba:

1. Entrar, recorrer las cinco pantallas y salir.
2. Buscar por cédula en Base, Cartera, Abonos y Nuevo abono.
3. Abrir un proceso, cambiar de Ficha a Pagos y saltar al otro proceso del mismo cliente.
4. Registrar un abono y ver el mismo saldo en ficha, Abonos, Cartera y tablero.
5. Anular ese abono y ver el saldo volver en esas mismas pantallas.
6. Cambiar las cuotas y ver el plan nuevo sin un recibo nuevo.
7. Crear una cita desde la agenda y desde Acciones, y copiar el aviso.
8. Cerrar con confirmación, ver el caso fuera de Cartera, y reactivarlo.
9. Recargar y comprobar que abono, anulación, cuotas, cita y cierre siguen ahí.
10. Mirar escritorio y un ancho de celular en Cartera.

Si una fila no produce el efecto escrito, se corrige y se vuelve a recorrer esa fila y las pantallas que comparten el dato.

---

## 6. Pruebas de intención

Cada prueba dice qué quiere lograr Nelson y qué tiene que ver. El punto de referencia de la muestra es el canvas: día 29 de diciembre de 2026, Marina Castaño, proceso `2026-012`, saldo $2.500.000, recibos `R-181` y `R-204`. En la fase 8 el punto de referencia pasa a ser el Excel cargado.

### Quiere ver la oficina al entrar

Quiere abrir y saber cuánto cobró, cuántos casos tiene, cuánto falta y qué fecha sigue. Entra y cae en Hoy. Caja y por cobrar se leen como dos cifras distintas.

### Quiere encontrar a la persona sin filtrar de más

Escribe la cédula con puntos o solo los números. Ve sus procesos. Si debe, la misma búsqueda la encuentra en Cartera y en Abonos.

### Quiere cobrar y entregar el recibo

Abre el proceso, pulsa Abonar, escribe el valor y confirma. El saldo baja en el momento. El recibo sale con número nuevo, nombre, cédula, valor y saldo. Lo descarga o lo copia.

### Quiere corregir un abono mal cargado

Anula el recibo equivocado. Ese número deja de valer y sigue visible como anulado. El saldo vuelve a subir. Registra el abono correcto y entrega el recibo nuevo, que dice cuál reemplaza.

### Quiere cambiar el plan de cuotas

El cliente va a pagar en otra cantidad de cuotas. Cambia cuántas faltan. El saldo sigue igual. Las cuotas pagadas no se tocan. La suma de las cuotas nuevas es el saldo.

### Quiere llamar a quien debe

Abre Cartera. Ve nombre, teléfono, saldo y días desde el último abono. Desde la fila abre la ficha o registra el abono.

### Quiere que no se le pase una audiencia

Agenda la fecha ligada al proceso. La ve en la semana, en la ficha y en el tablero. Copia el aviso y lo manda por WhatsApp él mismo.

### Quiere pausar un caso sin perder la historia

Cierra el proceso. El sistema le pide confirmar y el motivo. El caso sale de la mesa y de Cartera. Los recibos siguen en la ficha, en Todos. Si el cliente vuelve, Reactivar lo pone otra vez en la mesa.

### Quiere seguir mañana donde quedó

Cierra la sesión y vuelve a entrar. El abono, el recibo anulado, el plan de cuotas y la cita siguen guardados.

---

## 7. Punto de referencia

| Qué se compara | Referencia |
|---|---|
| Orden de pantallas y palabras | Canvas y `plan-mock.md`: Tablero, Base de datos, Cartera, Abonos, Agenda, Ficha, Pagos. |
| Día de la muestra | 29 de diciembre de 2026. |
| Caso de plata | Marina Castaño, `2026-012`, carpeta 108, valor $4.000.000, abonado $1.500.000, saldo $2.500.000, cuota $500.000. |
| Cliente con dos procesos | Marina Castaño, `2026-012` y `2026-014`. |
| Pagado y todavía activo | Camilo Restrepo, `2026-008`, saldo $0. |
| Cerrado | Patricia Gómez, `CANCELADO`. Ricardo Mejía, `ANULADO`. |
| Búsqueda por cédula | Elena Vargas, `42.118.776`, dígitos `42118776`. |
| Caja real, después de la carga | 2026: $87.080.000. Diciembre 2026: $250.000. |
| Recibo | Ley 1123: recibo cada vez que recibe dinero. El diseño final espera la foto del recibo actual. |
| Color | Dorado `#EFBF04` solo de decoración. Acciones en negro sobre blanco. |

Una prueba pasa cuando ficha, Abonos, Cartera y tablero cuentan el mismo saldo, el mismo estado y la misma próxima fecha.

---

## 8. Qué tiene que quedar listo para decir que el MVP funciona

1. Nelson entra con su usuario y ve el tablero.
2. Encuentra un proceso por nombre o cédula y abre la ficha.
3. Registra un abono y obtiene el recibo.
4. Anula un abono mal cargado sin borrar el rastro.
5. Cambia las cuotas que faltan.
6. Ve en Cartera solo a quien todavía debe.
7. Agenda una cita o audiencia y copia el aviso.
8. Cierra y reactiva un proceso.
9. Reconoce sus casos cargados desde el Excel.
10. La revisión del navegador recorre las tablas de estado y las pantallas quedan de acuerdo entre sí.

La garantía de 30 días se mide con tres hechos: ver quién debe, sacar el recibo de un abono y ver la agenda. Este plan deja esas tres cosas dentro del MVP, junto con la corrección del abono y el cambio de cuotas.
