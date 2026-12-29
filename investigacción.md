# Plan inicial — modernización del sistema de Don Nelson

Fecha del análisis: 28 de diciembre de 2026.  
Fuentes: `BASE DE DATOS 2026.xlsm` (datos + VBA), reunión Meet del 28 dic 2026, mercado de software jurídico en Colombia.  
Moneda de trabajo: **pesos colombianos (COP)**, salvo que se indique USD. TRM de referencia: **$3.386,60** (28 dic 2026).

Este documento es interno. No incluye cédulas, teléfonos, correos ni direcciones de clientes.

---

## 0. Qué hay hoy

**Titular del archivo:** Jaime Nelson Henao Ramírez. Práctica unipersonal en Medellín / área metropolitana (Olaya Herrera, Palmitas, San Cristóbal, Aranjuez, Robledo, Bello, Itagüí). El 55 % de los casos registrados es **legalización de predios**. El 77 % es predial + sucesión. El ticket mediano es **$4.000.000**. Cobra en cuotas: la mediana de cada abono es **$700.000**; 196 de 264 abonos son de $1.000.000 o menos.

**Hojas del libro**

| Hoja | Rol | Filas reales |
|---|---|---|
| Base de Datos | Ficha del caso: carpeta, proceso, cliente, clase, valor, estado, comisionista, pago | 110 casos |
| Abonos | Historial de cada pago | 264 abonos |
| Cartera | El mismo historial, otra vista | 263 filas |
| CONSECUTIVOS | Lista manual 2026-003 … 2027-001 | auxiliar |

**Automatización que ya corre (VBA)**

- Botón **Nuevo proceso** → formulario de 3 pasos. Escribe en Base de Datos, Abonos y Cartera. Estado inicial `ACTIVO`. Pago `PENDIENTE` o `TERMINADO`.
- Botón **Crear nuevo abono** → busca en Cartera, muestra saldo, registra el pago en Abonos y Cartera, y si el saldo llega a 0 marca `TERMINADO` y fecha de terminación.
- Consecutivo de carpeta = máximo + 1.
- Consecutivo de proceso = año actual + número. **El código declara el año y no lo usa para filtrar.** Por eso en la llamada el primer caso de 2027 salió como continuación de 2026, y Don Nelson tuvo que corregirlo a mano. En el archivo, `2027-001` quedó con `ID proceso = 19`.

**Lo que la automatización ya resolvió:** alta de proceso, alta de abono, paso automático a Cartera, saldo visible al cobrar, cierre de pago cuando llega a cero.

**Lo que sigue manual:** recibo / factura, número de recibo, lista de quien todavía debe, estados `CANCELADO` / `ANULADO` / “no volvió a pagar”, agenda de audiencias, recordatorios, correo (96 de 110 casos no tienen correo).

---

## 1. Tamaño del negocio

La cifra útil es **caja cobrada**, no “valor contratado”. El valor contratado se paga en meses o años.

### Caja registrada en Abonos

| Año | Caja cobrada | Promedio mensual |
|---|---:|---:|
| 2023 | $6.770.000 | archivo incompleto: el histórico de recibos viejos no está migrado |
| 2024 | $78.850.000 | $6.570.000 |
| 2025 | $94.150.000 | $7.850.000 |
| 2026 | $87.080.000 | $7.260.000 |

Caja 2024–2026: **entre $6,6 y $7,9 millones al mes**. Eso es unos **4,1 a 4,5 salarios mínimos de 2026** ($1.750.905), **antes** de gastos, comisiones y hogar. En la llamada él mismo dijo que no tiene salario fijo.

Hay 7 abonos sin fecha por $3.700.000. No cambian el orden de magnitud.

### Estacionalidad 2026 (caja)

| Mes | Caja |
|---|---:|
| ene | 11,6 M |
| feb | 15,7 M |
| mar | 5,1 M |
| abr | 9,8 M |
| may | 15,4 M |
| jun | 7,8 M |
| jul | 2,8 M |
| ago | 2,9 M |
| sep | 11,8 M |
| oct | 2,0 M |
| nov | 2,0 M |
| dic | 0,25 M |

Octubre–diciembre 2026 suman **$4,25 M**. Encaja con lo que dijo en la llamada: de noviembre a febrero el trabajo se pone quieto. Enero y febrero 2026 sí tuvieron caja alta: en temporada baja también se cobran cuotas de casos viejos.

### Cartera de casos (Base de Datos)

| Indicador | Valor |
|---|---|
| Casos registrados 2023–2027 | 110 |
| Clientes únicos (cédula) | 100 |
| Casos 2026 | 18, contratado $106,8 M |
| Casos activos | 32 (31 clientes) |
| Casos cancelados | 70 |
| Casos anulados | 8 |
| Ticket mediano | $4.000.000 |
| Ticket mediano legalización | $4.000.000 |
| Ticket mediano sucesión | $5.500.000 |
| Comisiones registradas | 26 casos, $16.150.000 |

Nuevos procesos por año: 30 (2023), 32 (2024), 29 (2025), 18 (2026). El volumen de altas bajó en 2026; la caja se sostuvo por cobro de cartera.

### Deuda viva (lectura prudente)

Cruzando abonos por proceso + cédula + valor:

- **27 casos `ACTIVO` todavía deben**, saldo teórico **~$130,3 M**.
- De esos, los `ACTIVO` de 2026 suman **~$73,9 M** por cobrar.
- Hay 4 activos ya pagados que siguen marcados `ACTIVO`.
- **$123,2 M** están en casos `CANCELADO` **sin ningún abono** en esta hoja. Casi todo es 2023. Eso es histórico no migrado o archivo, no deuda cobrable demostrada. No usarlo como “plata en la calle”.

Tres casos concentran mucha deuda viva: legalización 2026 de $33 M (abonó $1,2 M), sucesión 2026 de $16 M (abonó $1,5 M), y el caso civil 2027 de $20 M (abonó $6 M). El resto son saldos de $0,5–7 M.

**Conclusión de tamaño:** práctica unipersonal de barrio, ~100 clientes históricos, ~18 altas al año, caja de **~$7,3 millones mensuales** en año normal, con un hueco fuerte en el último trimestre. Capacidad de pago de software: decenas o pocos cientos de miles al mes. Una factura de varios millones solo cierra en cuotas y fuera de noviembre–febrero.

---

## 2. Dolores de esta interfaz de Excel

### Ya resuelto con la automatización

1. Crear un proceso sin copiar filas a mano en tres hojas.
2. Crear un abono buscando al cliente, sin recalcular el saldo a ojo.
3. Ver el saldo mientras se escribe el abono.
4. Pasar el caso a Cartera en el mismo clic.
5. Marcar pago terminado y fecha cuando el saldo llega a cero.
6. Pedir nombre y cédula antes de guardar.
7. Avisar si el abono supera el valor del proceso.

En la llamada él dijo que el registro y el manejo de abonos le han ido bien.

### Sigue doliendo en el Excel actual

1. **El consecutivo de 2027 no reinicia solo.** El código guarda el año y busca el máximo numérico de toda la columna. Hoy `2027-001` tiene ID 19.
2. **No hay “muéstrame solo los que me deben”.** Él lo pidió textual. Hoy recorre Cartera recibo por recibo, o mira `PENDIENTE` en Base de Datos. Esa columna de pago está vacía en 69 de 110 casos.
3. **El estado del proceso se actualiza a mano.** `CANCELADO`, `ANULADO`, “ya no siguió”, “no pago el resto”. Un caso puede estar `CANCELADO` y otro `ACTIVO` aunque ya pagó.
4. **El recibo se hace aparte.** Número de recibo manual. Hay 35 abonos con recibo `0`, 13 números repetidos, 5 vacíos. El último número visto es 890. Él quiere que al crear el abono salga el PDF para imprimir o mandar al cliente. La Ley 1123, art. 28.8, le pide recibo cada vez que recibe dinero.
5. **Cartera y Abonos duplican el mismo hecho.** Totales distintos: Abonos $270,6 M, Cartera $276,0 M. 23 abonos ($34,2 M) no cruzan limpio con un caso. El saldo a veces es número y a veces el texto `CANCELADO`.
6. **El número de proceso no es único.** `2023-001` agrupa 3 clientes, `2024-001` agrupa 6, `2025-001` agrupa 8. El cruce por número de proceso infla pagos y esconde deudas.
7. **La tabla de Base de Datos llega solo hasta la fila 100.** Los casos 101–111 quedan fuera del filtro de `Tabla1`.
8. **Carpeta no es llave.** 27 filas tienen carpeta `0`.
9. **Notas de plata viven en comentarios de celda:** comisiones por referido, descuentos, desistimiento por falta de pago, cobros de escrituras. Eso no sale en ningún reporte.
10. **Comisionistas sí, liquidación de comisión no.** Hay red de referidos (él mismo, y varios terceros). El valor de comisión casi siempre está en 0 aunque el nombre sí está.
11. **Cero agenda.** No hay juzgado, radicado, fecha de audiencia ni cita de oficina. Él compró agenda de papel y ya se le está desactualizando porque el juzgado mueve fechas. Tiene 3 audiencias en marzo. Dijo que un abogado al que se le olvida una audiencia queda expuesto, y que a los clientes se les olvida ir.
12. **Cero recordatorio.** 96 casos sin correo. El canal real es teléfono / WhatsApp.
13. **Un solo archivo en un solo PC.** Cualquier cambio pide AnyDesk o mandar el `.xlsm`. Macros, dimensiones del formulario y copia de año (`Base de datos 2027`) son puntos de quiebre.
14. **Bug de escritura en abonos:** la fila nueva de Cartera se calcula con el alto de la hoja Abonos; el formato de fecha se aplica a la hoja equivocada. Hoy “funciona” porque las hojas tienen largos parecidos. Se va a romper.
15. **Sin respaldo visible ni bitácora.** Si borra una fila de prueba, no queda rastro.

### Qué puede lograr la modernización

- Un caso = un ID interno, aunque el consecutivo anual se reinicie.
- Un clic: “quién me debe”, con teléfono y último abono.
- Recibo PDF al crear el abono, consecutivo automático, envío por correo o WhatsApp.
- Calendario de audiencias y citas, ligado al cliente.
- Recordatorio al cliente 7 días antes, 1 día antes y el mismo día.
- Estado de pago calculado, no escrito a mano.
- Migración de los 110 casos y 264 abonos sin perder historia.
- Acceso desde el celular, sin mandar el Excel.

Fuera de alcance de un primer corte, y caro de mantener: vigilancia automática de CPNU / Rama Judicial, portal del cliente, facturación electrónica DIAN, IA de escritos.

---

## 3. Orden de impacto / ROI para Don Nelson

Criterio: plata que entra o se deja de perder, riesgo profesional, y lo que él pidió en la llamada. Un punto de ROI alto es algo que se paga solo con una cuota recuperada o con una audiencia que no se cae.

| Orden | Feature | Por qué pega en su caja o en su riesgo | Esfuerzo |
|---|---|---|---|
| 1 | Lista de deudores + estado de pago calculado | Él cobra por cuotas. Hoy no ve rápido a quién llamar. Una cuota mediana es $700.000: recuperar **una** cuota al mes paga cualquier software local. | Bajo |
| 2 | Recibo PDF al registrar el abono | Lo pidió. Deber legal de recibo. Menos reclamo de “yo ya pagué”. Consecutivo deja de repetirse. | Bajo–medio |
| 3 | Calendario de audiencias y citas + recordatorio | Riesgo de sanción y de cliente que no llega. Él ya tiene 3 audiencias en marzo y agenda de papel. | Medio |
| 4 | ID único de caso + arreglo del consecutivo 2027 | Sin esto la migración y los cobros siguen cruzando mal. Hay que dejarlo listo antes del 4 de enero o, si él ya abre 2027, corregir el archivo el mismo día. | Bajo |
| 5 | Ficha de cliente con historial de procesos y pagos | 8 clientes tienen más de un caso. Hoy el número de proceso se reutiliza. | Medio |
| 6 | Recordatorio de cobro (WhatsApp manual primero) | 74 % de los abonos son ≤ $1 M. El atraso es el modelo, no la excepción. | Medio |
| 7 | Migración limpia 2023–2026 | Él lo pidió: no perder la información. | Medio |
| 8 | Comisión de referidos | Hay red de comisionistas y notas sueltas de “abonar $250.000 en la última cuota”. Plata chica frente a cobro y agenda. | Bajo, después |
| 9 | Vigilancia Rama Judicial / términos | Dolores reales del gremio. Su Excel **ni siquiera guarda radicado**. Primero hay que capturar el radicado. | Alto |
| 10 | Portal del cliente / redes | Útil después. Hoy 96 casos no tienen correo. | Alto |

**Qué no vender primero:** plataforma grande, IA, facturación DIAN, Instagram. Él pidió cotización de plataforma, y en la misma llamada aceptó seguir con lo que hay mientras tanto. El ROI está en cobro, recibo y audiencia.

---

## 4. Perfil y 5 dolores de abogados de su misma área

**Perfil operativo, no de firma.** Independiente, civil / familia / predios en comunas y corregimientos de Medellín. Clientes particulares, referidos y comisionistas. Honorario fijo por proceso, pagado a plazos. Consultas y casos chicos (divorcio ~$1,7 M, SOAT, pensión) conviven con legalizaciones de $4–33 M. Trabaja solo, en un PC, con Excel, WhatsApp y agenda de papel.

Los cinco dolores siguientes son los que más se repiten en foros, quejas y reseñas de producto para este tipo de práctica. Cada uno describe el proceso real, no el nombre del módulo.

### 1) El cliente deja de pagar la cuota, y cobrar se vuelve incómodo

**Proceso que hacen hoy:** pactan un valor, reciben un abono inicial, anotan la cuota en Excel o en un cuaderno, y cuando el cliente se atrasa le escriben por WhatsApp. Si no hay fecha de último contacto, no saben a quién ya le cobraron.

**Evidencia:** en r/Colombia un abogado civil-comercial de firma pequeña cuenta que los clientes firman y después pagan cuando quieren, o desaparecen; su regla pasó a ser no arrancar sin el primer pago. ([hilo](https://www.reddit.com/r/Colombia/comments/1dabatu/porque_la_gente_en_colombia_es_tan_incumplida/)) En otro hilo de independientes, la herramienta mínima que piden es “quién me debe, cuánto, y cuándo le volví a escribir”; Excel sirve hasta que hay demasiados cobros y se le escribe otra vez a quien ya pagó. ([hilo](https://www.reddit.com/r/Colombia/comments/1wzm11n/c%C3%B3mo_hacen_los_independientes_para_llevar_control/)) En el Excel de Don Nelson eso ya está: notas de “no pago el resto”, desistimiento por falta de garantía de pago, y estados que él corrige a mano.

### 2) Audiencia o término que se mueve, y nadie avisa a tiempo

**Proceso:** el juzgado fija o aplaza. El abogado anota en agenda, Google Calendar o la memoria. El día anterior llama al cliente. Si el cliente no llega, o si el abogado se confunde de fecha, hay aplazamiento, queja o sanción.

**Evidencia:** en r/Lawyertalk un abogado relata haber olvidado una audiencia por error de calendario; la respuesta habitual del foro es declarar el error y pedir nueva fecha, y varios dicen que su aseguradora exige **dos** calendarios independientes. ([hilo](https://www.reddit.com/r/Lawyertalk/comments/1556k4w/anyone_ever_just_straight_up_forget_about_a_court/)) En r/publicdefenders, recordar la fecha al cliente ocupa una parte grande del día; un defensor dice que pedir foto de la boleta de citación fue el cambio que más inasistencias le bajó. ([hilo](https://www.reddit.com/r/publicdefenders/comments/1lzueae/do_you_remind_your_clients_about_court_or_trial/)) Don Nelson lo dijo igual: el juzgado corre la fecha, la agenda nueva ya quedó vieja, y al cliente se le olvida.

### 3) El cliente escribe todo el día: “¿cómo va mi proceso?”

**Proceso:** el cliente no ve el expediente. Pregunta por WhatsApp. El abogado interrumpe el escrito, busca en la carpeta o en la Rama, y contesta. Si no contesta, el cliente insiste o se queja.

**Evidencia:** en r/DerechoGenial un despacho de 3 abogados describe el WhatsApp de clientes como cuello de botella; las respuestas del foro son bloques de respuesta, WhatsApp Business y un tablero visible del caso. ([hilo](https://www.reddit.com/r/DerechoGenial/comments/1n0s3qc/c%C3%B3mo_manejan_los_mensajes_de_clientes_por/)) Jurídica Pro Max, en su nota sobre la plantilla Excel de abogados colombianos, pone esta llamada como la interrupción más cara: el cliente no tiene acceso a la hoja. ([artículo](https://juridicapromax.com/blog/plantilla-excel-procesos-judiciales-abogados-colombia))

### 4) Informar la gestión por escrito, porque si no hay queja disciplinaria

**Proceso:** durante meses el cliente paga cuotas y pregunta. El abogado informa de palabra o por chat. Al final no hay un informe escrito de qué se hizo. Si el trámite no arrancó, la queja mezcla “no me contestaba” con “no inició el proceso”.

**Evidencia normativa y de producto disciplinario:** la Ley 1123 de 2007, art. 28 nums. 10 y 18, obliga a diligencia y a informar la evolución del asunto. El art. 28.8 obliga a dar recibo cada vez que se recibe dinero. El art. 37 nums. 1 y 2 sanciona demorar o abandonar la gestión y omitir el informe escrito. ([Ley 1123](https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=22962), [art. 28](https://leyescolombia.com/codigo-disciplinario-del-abogado/articulo-28/)) Ámbito Jurídico recoge una suspensión de dos meses porque el abogado no informó al cliente ni el radicado. ([nota](https://www.ambitojuridico.com/noticias/general/procesal-y-disciplinario/abogado-debe-rendir-informe-escrito-su-cliente-cuando)) Un sistema que deje rastro de abono, recibo, audiencia y último aviso no reemplaza el informe jurídico; sí evita que la oficina dependa de la memoria.

### 5) El software de pago no calza con honorario fijo en cuotas, o se cae en calendario y cobro

**Proceso:** el independiente prueba Clio, PracticePanther, MyCase o un SaaS colombiano. El cobro en EE. UU. está pensado para horas. El calendario falla o no se puede ligar a varios asuntos del mismo cliente. El precio en dólares se come el mes flojo.

**Evidencia de reseñas:** en Capterra, un usuario de PracticePanther dice que el cobro de precio fijo “fue un afterthought” y que revisar facturas de más de 5 clientes es abrirlas una por una. ([Capterra](https://www.capterra.com/p/140231/PracticePanther-Legal-Software/reviews/?page=3)) En r/LawFirm un usuario de Clio reporta que al hacer clic en una fecha el calendario abre otro día, y eso le generó cruces de agenda. ([hilo](https://www.reddit.com/r/LawFirm/comments/1bto6qv/mycase_v_clio_v_other/)) En TrustRadius una reseña baja de Clio dice que calendario, avisos y notas no le sirvieron a una firma chica y volvieron a Google Calendar y Drive. ([TrustRadius](https://www.trustradius.com/products/clio/reviews)) En Colombia el SaaS sí existe y es más barato en pesos: Jurídica Pro Max Esencial **$35.000/mes**, CaseLogyc Esencial **$79.900/mes**, SOMI **$149.000/mes**, Lexy Esencial **$195.000/mes**. Esos productos empujan vigilancia de Rama y portal. El Excel de Don Nelson todavía no tiene radicado ni correo: comprar el SaaS grande antes de ordenar cobro y agenda deja el mismo hueco.

---

## 5. Dos soluciones que sí caben en su tamaño

Su alcance real: 1 usuario, ~30 clientes activos, ~18 casos nuevos al año, caja ~$7,3 M/mes, trimestre flojo. Cualquier costo fijo por encima de ~$150.000/mes compite con una cuota de cliente.

Comparables de mercado, para no cotizar a ciegas:

| Opción | Costo publicado | Qué le falta para Don Nelson |
|---|---|---|
| Jurídica Pro Max Esencial | $35.000/mes ($420.000/año) | Él no tiene radicados cargados; el fuerte del producto es vigilancia judicial |
| CaseLogyc Esencial | $79.900/mes | Igual: pide proceso judicial ya radicado |
| Clio Starter | USD $49/mes ≈ $166.000 | Inglés, cobro pensado en horas, sin su flujo de comisionista y recibo de caja |
| Seguir en Excel | $0 de licencia | No hay recibo, ni deudores, ni agenda |

### Solución A — Excel reforzado (menor costo, él no cambia de herramienta)

**Qué se entrega**

- Arreglo del consecutivo 2027 (filtrar por año) y ID interno único.
- Botón “Solo los que deben”, con teléfono y saldo.
- Recibo PDF al crear el abono, número automático.
- Hoja Agenda: audiencia o cita, cliente, fecha, juzgado.
- Exportar la agenda a Google Calendar, o un aviso por correo si el caso tiene email.

**Costo de construirlo:** cabe en el orden que ya se habló para el recibo, **$500.000 a $800.000**, porque reusa el libro que él ya usa.

**Costo de mantenerla:** **$0 a $30.000/mes**. El archivo vive en su PC. OneDrive o Drive para respaldo, si él ya los tiene. No hay servidor.

**Despliegue:** el mismo `.xlsm`, macros habilitadas, una sesión corta de AnyDesk. Límite: sigue siendo un archivo; el celular no es buen sitio para macros; cada cambio vuelve a pasar por enviar el libro.

**Cuándo tiene sentido:** si en enero solo puede pagar el arreglo y el recibo, y la plataforma queda para marzo.

### Solución B — Mini plataforma web solo para su oficina (recomendada)

**Qué se entrega, en este orden**

1. Login solo para él.
2. Migración de clientes, casos y abonos.
3. Alta de proceso y de abono, con saldo.
4. Lista de deudores.
5. Recibo PDF.
6. Calendario de audiencias y citas.
7. Recordatorio por correo cuando haya email; para el resto, botón que abre WhatsApp con el texto ya escrito. La API de WhatsApp puede esperar: en Colombia un recordatorio utility queda en el orden de **$3 a $8 por mensaje** según la tarifa Meta 2026–2027, más el alta del proveedor. Con 30 clientes no hace falta ese costo fijo al inicio.

**Stack de menor costo que sí se puede usar en un trabajo pago**

- App en Cloudflare Pages / Workers. El plan Free alcanza de sobra para 1 usuario; si hace falta cron de recordatorios, Workers Paid es **USD $5/mes**.
- Base: Cloudflare D1, o Neon Free (1 GB). El libro actual pesa menos de 1 MB de datos útiles.
- PDF: se genera en el servidor, sin licencia.
- Correo: Resend Free, 3.000 correos/mes. Su volumen es de decenas.
- Dominio: opcional el primer año; puede vivir en un subdominio.

**No usar Vercel Hobby** para esto: sus términos limitan Hobby a uso personal o no comercial, y un sistema hecho para un cliente es uso comercial.

**Costo mensual de infraestructura:** **USD $0 a $5** (unos **$0 a $17.000**).  
**Costo de tu tiempo de soporte:** 1–2 horas al mes al inicio. Eso es lo que se cobra como mantenimiento, no el servidor.

**Despliegue:** URL, usuario y clave, carga inicial desde el Excel, 40 minutos de uso guiado. Los cambios siguientes se publican sin mandarle el archivo. Eso es exactamente lo que él preguntó cuando vio la otra plataforma.

**Mantenimiento recomendado a cobrarle:** **$80.000 a $120.000/mes**, e incluye hosting, respaldo y un cambio chico. Queda por debajo de CaseLogyc y cerca de Jurídica Pro Max, con su flujo de abonos y recibos, que el SaaS genérico no copia igual.

---

## 6. Factura justa, en cuotas, con el máximo que sí puede pagar

Lectura del número que pusiste: **1.200**. En esta cuenta hay tres lecturas posibles.

| Lectura | Equivale | ¿Cabe? |
|---|---|---|
| $1.200 COP | nada | No es una factura de este trabajo |
| $1.200.000 COP | 16 % de un mes normal de caja | Cabe, pero deja plata sobre la mesa si el alcance es la plataforma completa |
| **USD $1.200** | **≈ $4.064.000** con TRM $3.386,60 | Es el techo justo de la Solución B, **solo en cuotas** y **sin cobrar en enero** |

USD $1.200 es aproximadamente **medio mes** de su caja buena, y **más de lo que cobró en todo diciembre 2026** ($250.000). En la llamada, para un recibo de $500 (mil), dijo que arrancar de una con los $500 lo tenía pesado y ofreció ir abonando de a $200 (mil). Esa es su unidad real de pago: **cuotas de $200.000 a $500.000**, no un solo desembolso.

### Precio recomendado

**Solución B, plataforma + migración + recibo + calendario + recordatorio básico**

- Precio cerrado: **USD $1.200** (**$4.064.000**).
- Es el máximo razonable para su tamaño. Por encima de eso el SaaS colombiano de $35.000–$80.000/mes se vuelve el argumento en contra, aunque no le resuelva el recibo ni la migración de este Excel.
- Forma de pago, 6 cuotas:
  - 4–10 de enero: **$400.000** (arranque, arreglo del consecutivo 2027, inventario de migración).
  - Febrero: **$400.000**.
  - Marzo a junio: **$816.000** cada mes, cuando vuelve la caja. Marzo–junio 2026 tuvieron entre $5,1 M y $15,4 M.
- Mantenimiento desde el mes en que la use en serio: **$100.000/mes**.

Suma del primer año: $4.064.000 + 10 × $100.000 = **$5.064.000**. Sigue por debajo de armar esto como si fuera una firma.

**Si pide algo más chico en enero**

- Solución A (Excel + recibo + deudores + arreglo 2027): **$700.000**, en dos pagos de $350.000 (enero y febrero).
- Ese valor se **abona** al precio de la plataforma si en marzo pasa a la Solución B. Así no se le cobra dos veces el mismo recibo.

**Qué no hacer**

- No facturar los USD $1.200 de contado en enero.
- No poner mantenimiento de $300.000/mes: es 4 % de su caja y más caro que CaseLogyc.
- No meter vigilancia de Rama, portal e IA en esta primera factura. Suben el precio y él todavía no carga radicado ni correo.

### Por qué USD $1.200 sí es defendible ante él

- Migra 110 casos y 264 abonos que hoy no están en ningún SaaS.
- Le deja de cobrar a mano el recibo, que la Ley 1123 le pide cada vez que recibe plata.
- Le da la lista de deudores que pidió en la llamada.
- Le saca la agenda de papel de las 3 audiencias de marzo.
- El comparable local más barato con cobros es $35.000/mes, pero no trae su historia ni su recibo. En 24 meses ese SaaS cuesta $840.000 de licencia **más** la migración que igual hay que hacer. La plataforma propia cuesta más al inicio y después $100.000/mes, con su forma de trabajar.

ROI para él, en una línea: si la lista de deudores le ayuda a cobrar **una cuota mediana extra al mes** ($700.000), la plataforma se paga en unos 6 meses de uso, sin contar el riesgo de una audiencia perdida.

---

## 7. Plan de trabajo, sin código todavía

1. **Antes del 4 de enero.** Confirmar el bug del consecutivo: `ObtenerProximoNumeroProceso` no filtra por año. `2027-001` ya existe y su ID interno quedó en 19. No borrar historia. El 4 de enero hay reunión; él vuelve a prender el computador ese día.
2. **Semana del 4 de enero.** Llevarle esta cotización: opción A $700.000, opción B USD $1.200 en 6 cuotas, mantenimiento $100.000. Preguntar si en marzo quiere plataforma o si enero solo da para el Excel.
3. **Migración.** Llave nueva = proceso + cédula + valor, porque el número de proceso se repite. Separar casos `CANCELADO` sin abonos: no inventar deuda.
4. **Capturar desde ya, aunque sea en una columna nueva:** radicado, juzgado, próxima audiencia. Sin eso el calendario nace vacío.
5. **Pedirle foto o PDF de su recibo actual** antes de diseñar el PDF.
6. **No codear la plataforma** hasta que acepte alcance y cuotas.

---

## 8. Límites de este análisis

- La caja 2023 está incompleta.
- 23 abonos no cruzan limpio con un caso.
- “Valor del proceso” no es ingreso del mes.
- La deuda de $130 M es saldo teórico de casos `ACTIVO`, no plata segura de cobrar. Tres casos grandes explican gran parte.
- Los precios de SaaS y nube se tomaron de las páginas públicas el 28 dic 2026 y pueden cambiar.
- La reunión confirma dolores dichos por él; no confirma cuántas audiencias tiene al mes fuera de las 3 de marzo.
