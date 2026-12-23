// Misma lógica que matcheador.py, para la pantalla. Si cambiás reglas, cambialas en los dos (test_matcher.js lo verifica).
const OK_MIN = 0.9, REVISAR_MIN = 0.6, EMPATE = 0.03, BONO_PEDIDOYA = 0.1;
const SINONIMOS = { BROASTER: "BROSTER", MUZLO: "MUSLO", MARIANADA: "MARINADA", MOZTAZA: "MOSTAZA",
  MOZTASA: "MOSTAZA", CHEDAR: "CHEDDAR", GR: "G", REFRESCO: "COCA", REFRESCOS: "COCA",
  COCAS: "COCA", COKBO: "COMBO", DOS: "2", TRES: "3" };
const RELLENO = new Set(["MAS", "Y", "CON", "DE", "LA", "EL", "O", "X", "PARA", "COLA", "ORIGINAL", "ML", "PERSONAS", "PERSONS"]);

// Para los buscadores: sin acentos ni mayúsculas
const plano = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function normalizar(texto) {
  let t = String(texto ?? "").normalize("NFKD").replace(/[^\x00-\x7F]/g, "").toUpperCase();
  // Medidas aparte, como "=600": si las dos tienen y no coinciden, no es el mismo artículo
  const medidas = [...t.matchAll(/(\d+(?:[.,]\d+)?)\s*(?:G|GR|GRS|ML|CC|L|LT|LTS)\b/g)].map(m => "=" + m[1].replace(",", "."));
  t = t.replace(/\d+([.,]\d+)?\s*(G|GR|GRS|ML|CC|L|LT|LTS)\b/g, " ");
  t = t.replace(/(\d)([A-Z])|([A-Z])(\d)/g, (m, a, b, c, d) => a ? `${a} ${b}` : `${c} ${d}`);
  const palabras = (t.match(/[A-Z0-9]+/g) || []).map(p => SINONIMOS[p] || p).filter(p => !RELLENO.has(p));
  return [...new Set([...palabras, ...medidas])];
}

// Caracteres en común al estilo difflib.SequenceMatcher
function enComun(a, b) {
  let mejor = 0, ai = 0, bj = 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    let k = 0;
    while (i + k < a.length && j + k < b.length && a[i + k] === b[j + k]) k++;
    if (k > mejor) { mejor = k; ai = i; bj = j; }
  }
  return mejor && mejor + enComun(a.slice(0, ai), b.slice(0, bj)) + enComun(a.slice(ai + mejor), b.slice(bj + mejor));
}

function iguales(a, b) {
  if (/^\d+$/.test(a) || /^\d+$/.test(b)) return a === b;
  return 2 * enComun(a, b) / (a.length + b.length) >= 0.8;
}

function similitud(a, b) {
  const ma = a.filter(p => p[0] === "="), mb = b.filter(p => p[0] === "=");
  if (ma.length && mb.length && !ma.some(p => mb.includes(p))) return 0;
  a = a.filter(p => p[0] !== "="); b = b.filter(p => p[0] !== "=");
  const libres = [...b];
  let comunes = 0;
  for (const p of a) {
    const i = libres.findIndex(q => iguales(p, q));
    if (i >= 0) { libres.splice(i, 1); comunes++; }
  }
  return a.length || b.length ? 2 * comunes / (a.length + b.length) : 0;
}

// Formato de los códigos de HIOPOS: "Número-Número" (ej. 123-45), con o sin espacios en el guion
const CODIGO = /^\d+\s*-\s*\d+$/;
const codigoValido = c => CODIGO.test(String(c ?? "").trim());

const numCod = h => parseInt(h.cod.split("-")[0], 10) || 0;

function ranking(nombre, hiopos) {
  const tok = normalizar(nombre);
  // El bonus PEDIDOYA ordena y desempata (p); el estado se decide con el parecido sin bonus (s)
  return hiopos.map(h => { const s = similitud(tok, h.tokens); return { h, s, p: s + (h.familia === "PEDIDOYA" ? BONO_PEDIDOYA : 0) }; })
    .sort((x, y) => y.p - x.p || numCod(x.h) - numCod(y.h));
}

function buscar(nombre, hiopos) {
  const r = ranking(nombre, hiopos);
  const a = r[0], b = r.find(x => x.h.cod !== a.h.cod);  // un código repetido no tapa un empate
  const empatado = b && a.p - b.p <= EMPATE;
  const estado = a.s >= OK_MIN && !empatado ? "ok" : a.s >= REVISAR_MIN ? "revisar" : "sin match";
  return { cod: estado === "sin match" ? null : a.h.cod, estado, candidatos: r.slice(0, 3) };
}

function prepararHiopos(filas) {
  const cab = filas[0].map(c => String(c ?? "").trim());
  const iCod = cab.indexOf("Cód. PedidosYa"), iNom = cab.indexOf("Artículo"), iFam = cab.indexOf("Familia"), iPre = cab.indexOf("Precio");
  if (iCod < 0 || iNom < 0) throw new Error("El listado HIOPOS no tiene las columnas 'Artículo' y 'Cód. PedidosYa'.");
  // Con varias tarifas el mismo artículo viene una vez por tarifa: queda uno solo, y sin precio si no coinciden
  const unicos = new Map();
  for (const r of filas.slice(1)) {
    if (!r[iCod]) continue;
    const cod = String(r[iCod]).trim(), nombre = String(r[iNom] ?? "").trim(), clave = cod + "|" + nombre, ya = unicos.get(clave);
    if (!ya) unicos.set(clave, { cod, nombre, familia: r[iFam] || "", precio: r[iPre], tokens: normalizar(nombre) });
    else if (ya.precio !== r[iPre]) ya.precio = null;
  }
  return [...unicos.values()];
}

/* ---------- Qué planilla es ---------- */
// Títulos en el orden en que exportan PedidosYa y HIOPOS
const TITULOS = {
  productos: ["Sección", "ID Sección", "SKU Sección", "SKU Name Sección", "Nombre", "Precio", "SKU", "SKU Name", "Descripción", "Imagen",
    "ID", "GTIN", "Stock", "Global Catalog ID", "Indice"],
  opcionales: ["SKU Producto", "Grupo de opciones", "SKU Grupo de opciones", "SKU Nombre Grupo de opciones", "Cantidad Grupo de opciones",
    "Cantidad mínima Grupo de opciones", "Cantidad máxima Grupo de opciones", "ID Opción", "Nombre Opción", "Precio", "SKU", "SKU Nombre",
    "Modifica precio", "Nombre Producto", " ID Producto", "IS ID Opción", "Indice"],
  hiopos: ["Artículo", "Familia", "Precio", "Cód. PedidosYa"],  // juntas; antes puede traer otras, como la tarifa
};
const NECESARIOS = { hiopos: ["Cód. PedidosYa", "Artículo"], opcionales: ["Nombre Opción", "SKU", "SKU Producto", "ID Producto"], productos: ["Sección", "Nombre", "SKU", "ID"] };
// Sin títulos: qué tiene que haber en cada posición. Los SKU suelen venir vacíos, así que solo se ubican si el resto está en su lugar.
const LETRAS = /\p{L}/u, NUMERO = /^\d+([.,]\d+)?$/;
const FORMA = {
  productos: { 0: LETRAS, 4: LETRAS, 5: NUMERO, 10: NUMERO },
  opcionales: { 1: LETRAS, 7: NUMERO, 8: LETRAS, 13: LETRAS, 14: NUMERO },
  hiopos: { 0: LETRAS, 3: CODIGO },
};

/** Devuelve { tipo, filas } con los títulos en filas[0] (los agrega si faltan), o null si no reconoce la planilla. */
function reconocer(filas) {
  const texto = v => String(v ?? "").trim();
  filas = filas.slice(Math.max(0, filas.findIndex(r => r.some(texto))));
  const cab = Array.from(filas[0] || [], texto);
  const completa = Object.keys(NECESARIOS).find(t => NECESARIOS[t].every(n => cab.includes(n)));
  if (completa) return { tipo: completa, filas };

  for (const [tipo, forma] of Object.entries(FORMA)) {
    const titulos = TITULOS[tipo], conCab = cab.some(c => c && titulos.some(t => t.trim() === c));
    const datos = conCab ? filas.slice(1) : filas;
    const es = (c, re) => {
      const vals = datos.map(r => texto(r[c])).filter(Boolean);
      return vals.filter(v => re.test(v)).length > vals.length / 2;
    };
    const desde = tipo === "hiopos" ? cab.findIndex((_, c) => es(c, CODIGO)) - 3 : 0;  // HIOPOS se ubica por la columna del código
    if (desde >= 0 && Object.entries(forma).every(([c, re]) => es(desde + +c, re)))
      return { tipo, filas: [[...Array(desde).fill(null), ...titulos], ...datos] };
  }
  return null;
}

if (typeof module !== "undefined") module.exports = { plano, codigoValido, normalizar, similitud, buscar, ranking, prepararHiopos, reconocer };
