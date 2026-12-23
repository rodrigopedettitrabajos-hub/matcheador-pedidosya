// node codigo/test_logica.js — las reglas de matcher.js (lo que usa la pantalla) con datos inventados, sin planillas de clientes.
// Mismos casos que test_logica.py.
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
  ["Hamburguesa dobel chedar", ["104", "ok"]],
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

console.log(`OK: ${casos.length + 20} casos de matcher.js`);
