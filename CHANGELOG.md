# Novedades

Cada cambio que se publica suma una versión arriba de todo. La primera línea `## X.Y.Z` es la versión que muestra la app y la que se etiqueta en git.

## 1.9.0 — 2026-12-23
- Verde más confiable: solo queda en Listo si coinciden todas las palabras. Un "x6" contra "x12" o un "Pancho" contra "Poncho" ahora van a Revisar.
- "1.5 L", "1500 ml" y "1.50 L" ahora son la misma medida. También kilos y gramos.
- Avisa si los opcionales son de productos que no están en la otra planilla, y no les borra el SKU Producto.
- Avisa si el listado HIOPOS viene sin códigos, en vez de quedarse quieta.
- Corregir un opcional ya confirmado corrige todos los que tenían ese mismo código.
- Podés soltar los archivos en cualquier parte de la pantalla. Si la planilla trae más de una hoja, se descargan todas.
- Más rápida con cartas grandes, y muestra cuando está buscando.
- Actualizada la librería que lee los Excel, por seguridad.
- En el celular, "Descargar planillas" queda fijo abajo y los botones son más grandes. Mejor lectura con teclado y lector de pantalla.

## 1.8.0 — 2026-12-23
- Antes de descargar las planillas revisa que todos los códigos tengan el formato Número-Número (ej. 123-45). Si alguno no cumple, avisa cuáles y no descarga hasta corregirlos.
- Las columnas SKU se descargan en formato texto, tal cual el código: Excel ya no convierte "2-2" en fecha.
- El tutorial "¿Cómo funciona?" y la presentación muestran la pantalla actual.

## 1.7.0 — 2026-12-23
- Acepta las tres planillas aunque les falte la fila de títulos, si las columnas están en el orden original. Al descargar, los títulos se agregan solos.
- Listado HIOPOS con varias tarifas: cada artículo aparece una sola vez en vez de una por tarifa. Si el precio cambia según la tarifa, no se muestra.

## 1.6.0 — 2026-12-23
- Si recargás o cerrás sin descargar, avisa antes de perder lo que confirmaste.
- "Dejar sin código" queda como decisión tuya (violeta) y ya no cuenta como pendiente.
- En Opcionales, el botón dice cuántas filas confirma: "Confirmar las 8".
- Los buscadores encuentran con o sin acentos.
- Botón "Otra tienda" para empezar de nuevo.
- Se lee mejor: más contraste y botones más visibles. Con el teclado ya no se pierde el lugar.
- "Novedades" y "¿Cómo funciona?" se cierran con Escape o tocando afuera. En el celular, el encabezado ocupa menos.

## 1.5.2 — 2026-11-26
- Ícono propio en rojo PedidosYa: se ve en la pestaña del navegador y en `Matcheador.exe`.

## 1.5.1 — 2026-11-25
- `Matcheador.exe` ahora abre la pantalla del matcheador en el navegador: cargás los archivos ahí, sin carpetas preparadas.

## 1.5.0 — 2026-11-25
- La consola ahora es `Matcheador.exe`: doble clic y listo, sin instalar Python. Reemplaza a `ejecutar.bat`.

## 1.4.0 — 2026-11-13
- "¿Cómo funciona?" se puede ampliar a pantalla completa, con letra más grande.
- Más seguro: una medida distinta ("600 ml" contra "1.5 L") ya no queda en verde.
- Un parecido a medias ya no queda en verde solo por ser de la familia PEDIDOYA: pasa a Revisar.
- Si HIOPOS tiene el mismo código repetido y otro artículo igual, ahora avisa el empate.
- Carga más rápida con cartas grandes.

## 1.3.2 — 2026-11-13
- "¿Cómo funciona?" pasa a la derecha, como botón, con letra más grande.
- El tutorial muestra capturas de cada paso, hechas con una tienda inventada.

## 1.3.1 — 2026-11-13
- Carpeta más ordenada: el código va en `codigo/` y las planillas de clientes en `planillas/`.

## 1.3.0 — 2026-11-13
- Botón "¿Cómo funciona?" con el tutorial de uso.

## 1.2.0 — 2026-11-13
- La herramienta se puede abrir desde la web, sin pasar el archivo.
- Número de versión y panel de Novedades en la pantalla.

## 1.1.0 — 2026-11-13
- Leyenda para los artículos que no tienen match.
- Presentación de la herramienta en PDF.

## 1.0.0 — 2026-11-13
- Primera versión: completa los SKU de productos y opcionales de PedidosYa con el listado HIOPOS.
