// node codigo/test_logica.js — las reglas de matcher.js (lo que usa la pantalla) con datos inventados, sin planillas de clientes.
const assert = require("assert");
const m = require("./matcher.js");

const HIOPOS = [
  ["101", "PIERNA BROSTER + COCA", "PEDIDOYA"], ["102", "SALCHIPAPA CLASICA", "PEDIDOYA"], ["103", "ALITAS X 6", "POLLO"],
  ["104", "HAMBURGUESA DOBLE CHEDDAR", "PEDIDOYA"], ["201", "PAPAS FRITAS", "GUARNICION"], ["202", "SALSA MOSTAZA", "SALSAS"],
  ["203", "SALSA BBQ", "SALSAS"], ["301", "EMPANADA CARNE", "COCINA"], ["302", "EMPANADA CARNE", "PEDIDOYA"],
  ["401", "MILANESA POLLO", "COCINA"], ["402", "MILANESA POLLO", "COCINA"],
];
const lista = (filas = HIOPOS) => m.prepararHiopos([["Cód. PedidosYa", "Artículo", "Familia"], ...filas]);
const da = (nombre, filas) => { const r = m.buscar(nombre, lista(filas)); return [r.cod, r.estado]; };

const casos = [
  // Nombres escritos distinto en PedidosYa y en HIOPOS
  ["Salchipapa clásica", ["102", "ok"]],
  ["Salchipapa Clásica 600 g", ["102", "ok"]],
  ["Pierna broaster más coca cola", ["101", "ok"]],
  ["Pierna Broster con Refresco", ["101", "ok"]],
  ["Alitas x6", ["103", "ok"]],
  ["Hamburguesa dobel chedar", ["104", "revisar"]],  // con faltas lo encuentra, pero no lo da por bueno
  ["Papa frita", ["201", "ok"]],  // singular y plural es lo mismo
  ["Mostaza salsa", ["202", "ok"]],
  // El bonus PEDIDOYA no aprueba un match a medias
  ["Hamburguesa doble", ["104", "revisar"]],
  // Repetidos en HIOPOS
  ["Empanada de carne", ["302", "ok"]],
  ["Milanesa de pollo", ["401", "revisar"]],
];
for (const [nombre, esperado] of casos) assert.deepStrictEqual(da(nombre), esperado, nombre);

assert.notStrictEqual(da("Alitas x12")[1], "ok", "el número no se tolera como falta de ortografía");
const cocas = [["601", "COCA 600", "BEBIDAS"], ["602", "COCA 1.5 LTS", "BEBIDAS"]];
assert.notDeepStrictEqual(da("Coca-Cola 600 ml", cocas), ["602", "ok"], "otra medida no es el mismo");
assert.deepStrictEqual(da("Coca-Cola 1,5 L", cocas), ["602", "ok"], "medida con coma");
assert.deepStrictEqual(da("Coca-Cola 1500 ml", cocas), ["602", "ok"], "misma medida en otra unidad");
assert.deepStrictEqual(da("Helado 1 kg", [["1", "HELADO 1000 G", "X"]]), ["1", "ok"]);
assert.deepStrictEqual(da("Pancho", [["1", "PONCHO", "X"]]), ["1", "revisar"], "parecido no es igual");
assert.deepStrictEqual(da("Pancho", [["1", "PONCHO", "X"], ["2", "PANCHO", "X"]]), ["2", "ok"], "el igual le gana al parecido");
const combo = "COMBO FAMILIAR 2 HAMBURGUESAS DOBLES CHEDDAR PANCETA PAPAS FRITAS NUGGETS X";
assert.deepStrictEqual(da(combo + "6", [["1", combo + "12", "X"]]), ["1", "revisar"], "nombre largo con otro número");
assert.throws(() => lista([[null, "ALITAS", "X"]]), /ningún código/);
const torta = [["501", "TORTA DE CHOCLO", "COCINA"], ["501", "TORTA DE CHOCLO", "COCINA"]];
assert.deepStrictEqual(da("Torta de choclo", torta), ["501", "ok"], "mismo código dos veces no es empate");
assert.deepStrictEqual(da("Torta de choclo", [...torta, ["502", "TORTA DE CHOCLO", "COCINA"]]), ["501", "revisar"], "código repetido no tapa un empate");

for (const c of ["123-45", "123 - 45", " 7-1 "]) assert.ok(m.codigoValido(c), c);
for (const c of ["123", "123-", "-45", "12-3-4", "A12-3", "123/45", "", null]) assert.ok(!m.codigoValido(c), String(c));
assert.ok(m.plano("Hamburguesa CLÁSICA").includes(m.plano("clasica")), "los buscadores ignoran acentos");
assert.ok(m.plano("Clasica").includes(m.plano("clásica")), "también si el acento está en lo buscado");

// Planillas sin la fila de títulos (o con algún título borrado)
const P = ["Sección", "ID Sección", "SKU Sección", "SKU Name Sección", "Nombre", "Precio", "SKU", "SKU Name", "Descripción", "Imagen", "ID", "GTIN", "Stock", "Global Catalog ID", "Indice"];
const p1 = ["Minutas", 11, null, null, "Alitas x6", 499, null, null, null, null, 9001, null, null, null, 1], p2 = [...p1.slice(0, 4), "7 mares", 300, "3-3", ...p1.slice(7)];
const o1 = [null, "Salsas", null, null, null, null, 2, 801, "Mayonesa", 0, null, null, 0, "Alitas x6", 9001, 801, 1];
const h1 = [10, 10, "ALITAS X 6", "PEDIDOYA", 499, "10-10"], h2 = [11, 11, "SIN CODIGO", "COCINA", 100, null], h3 = [12, 12, "OTRO", "COCINA", 100, null];
const con = (filas, tipo, titulo, c, largo) => { const r = m.reconocer(filas); assert.strictEqual(r?.tipo, tipo); assert.strictEqual(r.filas[0].map(x => String(x).trim()).indexOf(titulo), c); assert.strictEqual(r.filas.length, largo); };
con([P, p1], "productos", "SKU", 6, 2);
con([p1, p2], "productos", "SKU", 6, 3);
con([[null, null], p1], "productos", "SKU", 6, 2);
con([P.map(t => t === "SKU" ? null : t), p1], "productos", "SKU", 6, 2);
con([o1], "opcionales", "ID Producto", 14, 2);
con([h1, h2, h3], "hiopos", "Cód. PedidosYa", 5, 4);
assert.strictEqual(m.prepararHiopos(m.reconocer([h1, h2, h3]).filas)[0].cod, "10-10");
const t1 = [10, 10, "TARIFA A", "ALITAS X 6", "", 499, "10-10"], t2 = [10, 10, "TARIFA B", "ALITAS X 6", "", 550, "10-10"], t3 = [11, 11, "TARIFA A", "PAPAS", "MINUTAS", 200, "11-11"];
con([t1, t2, t3], "hiopos", "Artículo", 3, 4);
assert.deepStrictEqual(m.prepararHiopos(m.reconocer([t1, t2, t3]).filas).map(h => [h.cod, h.nombre, h.familia, h.precio]),
  [["10-10", "ALITAS X 6", "", null], ["11-11", "PAPAS", "MINUTAS", 200]], "una fila por tarifa es un solo artículo");
assert.strictEqual(m.reconocer([p1.filter((_, i) => i !== 7)]), null, "columnas corridas: mejor avisar que escribir el SKU en otra columna");
assert.strictEqual(m.reconocer([]), null);
assert.strictEqual(m.reconocer([["cualquier", "cosa"]]), null);

// De punta a punta: Excel cargados -> cruzados -> descargados
const XLSX = require("./vendor/xlsx.full.min.js");
const excel = (...hojas) => { const wb = XLSX.utils.book_new(); hojas.forEach((h, i) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(h), "H" + i)); return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }); };
const opc = (nombre, id, skuProd) => [skuProd, "Salsas", null, null, null, null, 2, 801, nombre, 0, null, null, 0, "Producto", id, 801, 1];
const archivos = {
  productos: { nombre: "productos-1.xls", ...m.abrir(XLSX, excel([P, p1, [...p1.slice(0, 4), "Sushi", 300, ...p1.slice(6, 10), 9002, ...p1.slice(11)]], [["otra hoja"]])) },
  opcionales: { nombre: "opcionales-1.xlsx", ...m.abrir(XLSX, excel([opc("Mayonesa", "9001"), opc("Mayonesa", 9002), opc("Mayonesa", 7777, "8-8")])) },
  hiopos: m.abrir(XLSX, excel([h1, [11, 11, "MAYONESA", "SALSAS", 20, "2-2"], [12, 12, "SALSA MAYONESA", "SALSAS", 20, "3-3"]])),
};
const datos = m.cruzar(archivos);
const bajar = () => m.armar(XLSX, archivos, datos).map(({ nombre, wb }) => ({ nombre, wb: XLSX.read(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }), { cellNF: true }) }));
const [bp, bo] = bajar(), hp = bp.wb.Sheets.H0, ho = bo.wb.Sheets.H0;
assert.deepStrictEqual([bp.nombre, bp.wb.SheetNames, bp.wb.Sheets.H1.A1.v], ["productos-1.xlsx", ["H0", "H1"], "otra hoja"], "no se pierden las otras hojas");
assert.deepStrictEqual([hp.G1.v, hp.G2.v, hp.G2.t, hp.G2.z], ["SKU", "10-10", "s", "@"]);
assert.ok(!hp.G3?.v && /Sin artículo/.test(hp.G3.c[0].t), "sin match: vacío y con la leyenda");
assert.deepStrictEqual([ho.A1.v, ho.A2.v, ho.K2.v, ho.K2.z], ["SKU Producto", "10-10", "2-2", "@"], "ID como texto y títulos agregados");
assert.ok(!ho.A3?.v, "el producto no tiene código");
assert.strictEqual(ho.A4.v, "8-8", "producto de otra planilla: el SKU Producto queda como vino");
assert.deepStrictEqual([hp.E2.v, hp.F2.v, hp.K2.v, ho.I2.v], ["Alitas x6", 499, 9001, "Mayonesa"], "el resto de las columnas no cambia");
const [a, b, c] = datos.opcs;
for (const o of [a, b]) Object.assign(o, { cod: "2-2", estado: "manual" });
Object.assign(c, { cod: "3-3", estado: "manual" });
assert.deepStrictEqual(m.juntoCon(a, datos.opcs), [a, b], "corregir cambia las iguales, no la confirmada con otro código");

console.log("OK: reglas de matcher.js, carga y descarga");
