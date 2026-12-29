# Plan del mock — Oficina al día

Documento interno. 29 de diciembre de 2026.  
Esto es el contrato de pantallas y comportamiento del mock. El mock no guarda base de datos.

Fuentes: `BASE DE DATOS 2026.xlsm`, formularios VBA `nuevoProceso` y `nuevoAbono`, `user-journey.md`, `cotizacion.md`, `notas.md`, referencias visuales de tablero financiero enviadas el mismo día.

Los nombres, cédulas y teléfonos del mock serán de muestra. El archivo real no se copia a la maqueta.

---

## 1. Qué cambia respecto al plan anterior

La entrada ya no cae en una pantalla “Hoy” vacía de números.

Después de entrar, Nelson ve un **tablero simple**: sus casos en la mesa, la plata que ya cobró, y lo que tiene que hacer ese día.

La lista de trabajo es la **tabla de procesos**, como su hoja Base de Datos. Cada fila es un proceso. Al abrir o expandir la fila, aparece la **ficha completa** de ese proceso.

---

## 2. Entrada

Pantalla simple:

- Nombre: Oficina al día
- Un usuario
- Botón Entrar

Después de entrar, cae en el **Tablero**.

---

## 3. Tablero: organización

La referencia visual sirve por el orden, no por el contenido. Nelson no necesita tarjetas Visa, metas de ahorro ni gastos del hogar. Necesita caja, casos, cobro y fechas.

Orden de la pantalla, de arriba abajo:

1. **Saludo y acciones.** “Buenos días, Nelson.” A la derecha: `Nuevo abono` y `Nuevo proceso`.
2. **Filtro de tiempo.** Este mes / este año. El año por defecto es 2026, porque es el libro cargado. Diciembre 2026 está flojo; el filtro evita que el tablero parezca vacío.
3. **Cuatro números grandes.** Caja, casos, cobro, próxima fecha.
4. **Dos bloques del medio.** A la izquierda, caja mes a mes. A la derecha, lo urgente de hoy: deudores quietos y agenda.
5. **Tabla de procesos activos.** La misma lógica de Base de Datos. Clic en la fila, se abre la ficha.

Agrupación con espacio:

- Bloque plata: caja cobrada.
- Bloque mesa: casos activos.
- Bloque cobro: quién debe.
- Bloque fecha: citas y audiencias.

Un bloque, un tema. El saldo por cobrar no se presenta como ganancia.

### Los cuatro números

| Tarjeta | Qué muestra | De dónde sale | Cuidado |
|---|---|---|---|
| Caja cobrada | Plata que ya entró en el periodo | Hoja Abonos | Esta es la ganancia útil. En 2026: **$87.080.000**. Diciembre: **$250.000**. |
| Casos en la mesa | Procesos `ACTIVO` | Base de Datos | Hoy: **32 casos**, **31 clientes**. |
| Por cobrar | Saldo de casos activos que todavía deben | Valor del proceso menos abonos, cruzado por proceso + cédula + valor | Hoy: **26 casos**, unos **$130,3 M**. Es saldo, no plata segura. |
| Próxima fecha | La cita o audiencia más cercana | Agenda. El Excel hoy no la guarda | En el mock, las 3 de marzo van con fecha de muestra. |

Debajo de Caja cobrada, una línea chica: “vs mes anterior”. Octubre y noviembre 2026 fueron **$2,0 M** cada uno. Esa comparación le dice si el mes viene quieto.

Debajo de Por cobrar, una línea chica: “26 de 27 deudores activos no abonan desde el 29 sep 2026”. El cobro atrasado es el modelo, no la excepción.

### Bloque del medio, izquierda: caja mes a mes

Barras de enero a diciembre del año elegido. Misma idea que el “Earning Overview” de la referencia, con su caja real.

Sirve para ver el hueco de octubre a diciembre sin abrir el Excel.

### Bloque del medio, derecha: para hoy

Dos listas cortas, máximo 5 filas cada una:

1. **Llamar a cobrar.** Nombre, teléfono, saldo, días desde el último abono. Botón para abrir la ficha o registrar abono.
2. **Agenda cercana.** Fecha, cliente, tipo: cita de oficina o audiencia.

Si no hay fechas cargadas, el bloque dice que faltan las fechas. No inventa audiencias reales.

### Tabla de abajo: procesos activos

Columnas de la fila cerrada, cercanas a su Excel:

- Carpeta
- Proceso
- Cliente
- Clase
- Valor
- Saldo
- Estado del caso
- Estado del pago
- Próxima fecha, o “Sin fecha”

Filtros: Activos, Todos, clase de proceso. Buscador por nombre, cédula, carpeta o proceso.

Atajos: “Solo los que deben” y “Con audiencia”.

---

## 4. Preguntas que el tablero sí puede responder con sus datos

Estas preguntas salen del Excel actual o de datos que el producto va a empezar a guardar.

### Plata

1. **¿Cuánto cobré este mes?** Suma de abonos del mes. En diciembre 2026: $250.000.
2. **¿Cuánto llevo en el año?** Suma de abonos del año. En 2026: $87.080.000.
3. **¿Este mes viene mejor o peor que el anterior?** Compara caja del mes con el mes pasado.
4. **¿En qué meses entra más plata?** Barras mes a mes. En 2026, enero y febrero fueron altos; octubre a diciembre, bajos.
5. **¿Cuánto me falta por cobrar en los casos que siguen en mi mesa?** Saldo de activos. Unos $130,3 M. El tablero lo llama “por cobrar”, no “ganancia”.

### Casos

6. **¿Cuántos casos tengo activos?** 32.
7. **¿Qué tipo de caso tengo más en la mesa?** Entre activos: legalización 9, sucesión 6. En todo el archivo, legalización es 61 de 110.
8. **¿Cuántos casos abrí este año?** 18 en 2026. Hay 1 alta de 2027.
9. **¿Qué casos ya pagaron y siguen activos?** El pago `TERMINADO` no cierra el trabajo. Hoy hay 4 casos así.
10. **¿Qué casos anulé sin cobrar?** `ANULADO`: 8 altas sin ningún abono.

### Cobro

11. **¿Quién me debe?** Lista de activos con saldo, con teléfono.
12. **¿A quién no le he vuelto a ver un abono?** Último abono y días transcurridos. 25 deudores activos no registran abono desde el 29 de septiembre de 2026.
13. **¿Cuál es la cuota típica?** Mediana de abono: $700.000. Sirve para leer el atraso, no para inventar un plan de cuotas que el Excel no guarda.

### Agenda y papeles

Estas preguntas **hoy no se pueden responder con el Excel**. El producto las muestra cuando él cargue el dato. La audiencia queda ligada al proceso, no suelta en un calendario aparte.

14. **¿Qué audiencia o cita viene?** El archivo no tiene fecha, juzgado ni radicado. El producto sí, cuando él carga la fecha.
15. **¿Este proceso tiene audiencia?** Cada fecha queda ligada a un proceso, y por ese proceso al cliente. En la fila se ve la próxima fecha. Si no hay, la fila dice “Sin fecha”. En la ficha se ve el historial: citas, audiencias, y si el juzgado movió el día.
16. **¿A qué cliente le falta un papel?** Poder, certificado, plano, pruebas. Hoy eso vive en la carpeta física.
17. **¿Qué recibos salieron sin número o con número repetido?** El Excel sí lo delata: hay recibos en `0`, vacíos o repetidos. El producto nuevo numera solo.

### Preguntas que el tablero no responde

- Cuánto gasta en arriendo, transporte o comisiones pagadas. El Excel anota comisión, casi siempre en 0, y no liquida el pago al referido.
- Si un caso de predio es Ley 1561 o pertenencia. Él escribe `LEGALIZACIÓN PREDIOS`.
- Cómo va el juzgado, mientras no haya radicado cargado.
- Valor contratado como si fuera caja. Un caso de $33 M no es plata de este mes.

---

## 5. La base de trabajo es el proceso

Sí: la pantalla de base es la **fila del proceso**.

Su Excel ya funciona así. Base de Datos tiene una fila por caso: carpeta, proceso, cliente, clase, valor, estado. Cartera y Abonos son el historial de plata de esos casos.

En el producto:

1. Nelson ve la tabla de procesos.
2. Toca una fila.
3. La fila se abre, o entra a la ficha, y ve el proceso completo.

La ficha no es otra base distinta. Es la misma fila, abierta.

### Fila cerrada

Lo mínimo para reconocer el caso, en su orden mental:

1. Cliente
2. Carpeta y proceso
3. Clase y valor
4. Saldo
5. Estado del caso y estado del pago
6. Próxima fecha, o “Sin fecha”

### Ficha abierta

Cuatro bloques, con espacio entre ellos:

1. **Cliente.** Nombre, cédula, teléfono, correo, dirección, barrio. Si ese cliente tiene otro proceso, aparece el enlace.
2. **Trabajo.** Carpeta, número de proceso, clase, estado del caso, radicado y juzgado cuando existan. El alta no exige radicado: muchos casos empiezan antes de demandar.
3. **Plata.** Valor, abonado, saldo, estado del pago, historial de abonos con fecha, valor y número de recibo. Desde aquí: Nuevo abono y ver recibo.
4. **Agenda y papeles.** Si el proceso tiene audiencia o cita, aquí se ve fecha, hora, tipo y si ya se avisó al cliente. Si no tiene, se ve “Sin fecha” y el botón Agendar. Un proceso puede tener varias fechas a lo largo del tiempo; la fila muestra solo la próxima. En legalización, lista corta: poder, certificado de tradición, plano, pruebas de posesión. Cada papel: falta, recibido, o archivo de muestra.

El número de proceso se repite entre clientes. Por eso la ficha se abre por el caso interno, no solo por `2026-001`. La llave de cruce sigue siendo proceso + cédula + valor, hasta que cada caso tenga ID propio.

### Cliente con varios procesos

La tabla sigue siendo de procesos. Si busca un nombre y esa persona tiene dos casos, ve dos filas, cada una con su saldo. Desde la ficha de un proceso puede saltar al otro.

No hace falta una pantalla de clientes como centro. El centro es el proceso. El cliente es el primer bloque de la ficha.

---

## 6. Resto de pantallas, sin cambio de fondo

Siguen en el contrato, después del tablero:

- **Deudores.** Solo los que todavía deben. Los `CANCELADO` de 2023 sin abonos quedan en historia.
- **Nuevo proceso.** Los 3 bloques del Excel: cliente; proceso, valor y abono inicial; comisionista. Recibo, carpeta y número de proceso salen solos.
- **Nuevo abono.** Buscar, lista con nombre / proceso / último abono / valor / saldo, saldo en vivo, confirmar, recibo.
- **Recibo.** Vista de muestra para imprimir o copiar. El diseño final espera la foto de su recibo actual.
- **Agenda.** Citas y audiencias ligadas al proceso. Aviso = texto para copiar a WhatsApp.
- **Cierre.** Pide motivo: terminó, dejó de pagar, o no arrancó. El pago sigue aparte.

---

## 7. Qué hará el mock, y qué no

Clicable en la sesión:

- Entrar y ver el tablero con cifras de muestra, armadas con la forma de su oficina
- Filtrar este mes / este año
- Abrir un proceso desde la tabla y ver la ficha
- Recorrer deudores, nuevo proceso, nuevo abono, recibo y agenda

No hará:

- Guardar en base de datos
- Login real
- PDF de producción
- Envío de WhatsApp
- Carga del Excel real
- Consulta a la Rama

---

## 8. Datos de muestra del tablero

El mock no tiene que clavar los 110 casos. Sí tiene que verse como su oficina:

- Caja del mes baja, caja del año visible
- Unos 8 a 10 procesos, varios activos con saldo
- Un cliente con dos procesos
- Un caso pagado que sigue activo
- Un caso cerrado en historia, fuera de deudores
- 3 fechas de marzo marcadas como muestra
- Lista corta de “llamar a cobrar”

Etiquetas fijas en plata:

- **Caja cobrada** = abonos
- **Por cobrar** = saldo de activos
- Nunca sumar esas dos cifras en un solo “total”

---

## 9. Decisiones asumidas, salvo corrección

1. Después de entrar, la primera pantalla es el Tablero.
2. El Tablero responde caja, casos, cobro y próxima fecha.
3. La tabla principal es de procesos. La ficha es esa fila abierta.
4. Caja y saldo por cobrar se muestran separados.
5. Radicado, juzgado y audiencia pueden estar vacíos al inicio. Cuando hay audiencia, queda ligada al proceso y se ve en la fila, en la ficha y en el tablero.
6. Escritorio primero; la lista de deudores también se lee en el celular.
