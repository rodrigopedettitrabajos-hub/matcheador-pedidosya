# Matcheador PedidosYa ↔ HIOPOS

Completa los SKU de las planillas que manda PedidosYa (productos y opcionales) con los códigos del listado HIOPOS (`Cód. PedidosYa`), para la integración PedidosYa–HIOPOS.

## Cómo se usa

Abrí `Para tecnicos/Matcheador.html` con doble clic. Es un solo archivo: no necesita instalación ni internet (sin conexión solo faltan las fotos de los productos) y las planillas se procesan en el navegador, no se suben a ningún lado.

La presentación completa está en [`docs/Presentacion Matcheador.pdf`](docs/Presentacion%20Matcheador.pdf).

### 1. Soltá las planillas

Arrastrá las tres planillas a la pantalla (o hacé clic para elegirlas): `productos-XXXX.xlsx` y `opcionales-XXXX.xlsx` que manda PedidosYa, y el listado exportado de HIOPOS. Reconoce cuál es cuál por su contenido, no por el nombre del archivo. También sirven sin la fila de títulos, si las columnas están en el orden original: los títulos se agregan solos en la descarga.

![Carga de planillas](docs/img/carga.jpg)

### 2. Revisá por colores

En la pestaña **Productos** se ve el menú como lo ve el cliente: cada producto de PedidosYa con su foto, descripción y precio, y debajo el artículo de HIOPOS sugerido (código, nombre, familia y precio). Con los filtros de arriba podés ver solo lo que falta.

| Color | Estado | Qué hacer |
|---|---|---|
| Verde | Listo | Match seguro, no hay que tocar nada. |
| Amarillo | Revisar | Hay más de un candidato parecido, o el nombre no es igual del todo: mirá y tocá **Confirmar** o **Cambiar**. |
| Rojo | Sin match | No hay nada parecido en HIOPOS: tocá **Elegir**, o dejalo sin código y crealo en HIOPOS. |
| Violeta | Confirmado | Lo elegiste o confirmaste vos, o decidiste dejarlo sin código. |

Solo hay que detenerse en lo amarillo y lo rojo.

![Productos](docs/img/productos.jpg)

### 3. Cambiá el artículo con el buscador

**Cambiar** (o **Elegir**) abre todo el listado de HIOPOS ordenado por parecido, con el porcentaje de coincidencia de cada artículo. Arriba hay un buscador por nombre, código o familia. Si el artículo todavía no existe en HIOPOS, usá **Dejar sin código**; lo recomendable es crearlo en HIOPOS y volver a cargar las planillas.

![Buscador de artículos](docs/img/selector.jpg)

### 4. Revisá los opcionales

En la pestaña **Opcionales** aparecen agrupados por producto, con sus grupos y cuántas opciones se pueden elegir. Cada opcional se elige una sola vez: corregir "Mayonesa" corrige todas las mayonesas de la carta. El `SKU Producto` se completa solo con el código del producto.

![Opcionales](docs/img/opcionales.jpg)

### 5. Descargá y enviá

Tocá **Descargar planillas**: bajan `productos-XXXX.xlsx` y `opcionales-XXXX.xlsx` con los SKU completos, listas para enviar a PedidosYa. Las columnas SKU van en formato texto, para que Excel no convierta "2-2" en fecha. Si algún código no tiene el formato Número-Número, avisa cuáles son y no descarga hasta que los corrijas.

## Versión web

La herramienta se publica sola en GitHub Pages cada vez que se mergea algo a `main` (`.github/workflows/publicar.yml`). El link es fijo, se puede pasar a cualquiera y siempre abre la última versión.

Para sacar una versión nueva: agregá arriba de todo en `CHANGELOG.md` un `## X.Y.Z — fecha` con los cambios en `- `. Eso es lo que se ve en el panel "Novedades" de la app, y al publicarse se crea la etiqueta `vX.Y.Z` en git.

## Cómo matchea

Compara nombres palabra por palabra, ignorando acentos, mayúsculas y relleno ("más", "con", "para"), y tolera faltas de ortografía. Para quedar en verde tienen que coincidir todas las palabras; si sobra una o está escrita distinto, va a Revisar. "1.5 L" y "1500 ml" son la misma medida. Las medidas ("600 g") no cuentan si HIOPOS no las tiene, pero si los dos nombres tienen medida y es distinta, no es el mismo artículo. Ante empate prefiere la familia `PEDIDOYA` y después el código más bajo; esa preferencia ordena, pero no alcanza para dar un match por bueno. Los SKU que ya existen en HIOPOS se respetan. El `SKU Producto` de los opcionales se toma del producto.

Para casos que no reconoce, agregar variantes en `SINONIMOS` / `RELLENO`.

## Archivos

| Archivo | Qué es |
|---|---|
| `Para tecnicos/Matcheador.html` | La herramienta lista para usar (se genera, no editar). |
| `CHANGELOG.md` | Versiones y novedades. |
| `Matcheador.exe` | La misma pantalla, para abrir con doble clic sin pasar el .html: bajarlo de [Releases](https://github.com/rodrigopedettitrabajos-hub/matcheador-pedidosya/releases/latest). Se arma desde `codigo/abrir.py`. |
| `planillas/` | Planillas de clientes para `test_enviados.js`. No se suben al repo y se pueden borrar cuando quieras. |
| `docs/` | Presentación (`Presentacion Matcheador.pdf`, se genera desde `presentacion.html` imprimiéndolo con Edge/Chrome) y capturas. |
| `codigo/matcheador.html` + `codigo/matcher.js` | Pantalla (fuente) y reglas de matcheo y descarga. |
| `codigo/empaquetar.py` | Arma `Para tecnicos/Matcheador.html` incrustando `matcher.js`, `vendor/xlsx.full.min.js` (SheetJS 0.20.3) y las novedades de `CHANGELOG.md`. Correrlo tras cada cambio. |
| `codigo/test_enviados.js` | Compara lo que arma la herramienta contra `planillas/Enviados PYA/` (lo que se envió a mano): `node codigo/test_enviados.js`. |
| `codigo/test_logica.js` | Pruebas del matcheo, la carga y la descarga con datos inventados: `node codigo/test_logica.js`. Corre solo en cada pull request y antes de cada publicación. |

Las planillas de clientes no están en el repo (`.gitignore`). Para correr `test_enviados.js`, poné una tienda de ejemplo en `planillas/Recibidos PYA/`, `planillas/Enviados PYA/` y `planillas/Listado HIOPOS/`.

Requisitos para desarrollar: Python 3 y Node. El `.exe` lo arma GitHub en cada cambio a main (`.github/workflows/exe.yml`); a mano: `pip install pyinstaller` y `pyinstaller --onefile --noconsole --name Matcheador --add-data "Para tecnicos/Matcheador.html;." codigo/abrir.py`.
