// node codigo/test_enviados.js [carpeta] — compara lo que arma la herramienta contra lo que se envió a mano ("Enviados PYA").
// Regla clave: ningún SKU en verde puede diferir de lo enviado. Usa planillas de clientes: no se suben al repo.
const fs = require("fs"), path = require("path"), assert = require("assert");
const XLSX = require("./vendor/xlsx.full.min.js"), m = require("./matcher.js");
const base = process.argv[2] || path.join(__dirname, "..", "planillas");
const leer = (carpeta, patron) => {
  const dir = path.join(base, carpeta), nombre = fs.readdirSync(dir).find(n => patron.test(n));
  assert.ok(nombre, `Falta la planilla en ${dir}`);
  const r = m.abrir(XLSX, fs.readFileSync(path.join(dir, nombre)));
  assert.ok(r, `No reconozco ${nombre}`);
  return { ...r, nombre };
};
const PROD = /^productos-.*\.xlsx$/, OPC = /^opcionales-.*\.xlsx$/;
const archivos = { productos: leer("Recibidos PYA", PROD), opcionales: leer("Recibidos PYA", OPC), hiopos: leer("Listado HIOPOS", /\.xlsx?$/) };
const datos = m.cruzar(archivos), { prods, opcs, porId } = datos;
const [P, O] = m.armar(XLSX, archivos, datos).map(({ wb }) => XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: null }));

let errores = 0;
for (const [salida, enviado, items, columna, estado] of [
  [P, leer("Enviados PYA", PROD), prods, "SKU", p => p.estado],
  [O, leer("Enviados PYA", OPC), opcs, "SKU", o => o.estado],
  [O, leer("Enviados PYA", OPC), opcs, "SKU Producto", o => porId.get(o.idProd)?.estado],
]) for (const x of items) {
  const sale = salida[x.fila][m.col(salida, columna)] ?? null, envio = enviado.filas[x.fila]?.[m.col(enviado.filas, columna)] ?? null;
  if (sale === envio) continue;
  const verde = estado(x) === "ok";
  errores += verde;
  console.log(`${enviado.nombre} fila ${x.fila + 1} ${columna}: sale ${sale}, se envió ${envio} -> ${verde ? "ERROR (en verde)" : "revisar"}`);
}
assert.strictEqual(errores, 0, `${errores} SKU en verde difieren de lo enviado`);
console.log("OK: todo lo que queda en verde coincide con lo enviado");
