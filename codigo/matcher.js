// Las reglas del matcheo y el armado de las planillas. La pantalla está en matcheador.html.
const REVISAR_MIN = 0.6, EMPATE = 0.03, BONO_PEDIDOYA = 0.1;
const SINONIMOS = { BROASTER: "BROSTER", MUZLO: "MUSLO", MARIANADA: "MARINADA", MOZTAZA: "MOSTAZA",
  MOZTASA: "MOSTAZA", CHEDAR: "CHEDDAR", GR: "G", REFRESCO: "COCA", REFRESCOS: "COCA",
  COCAS: "COCA", COKBO: "COMBO", DOS: "2", TRES: "3" };
const RELLENO = new Set(["MAS", "Y", "CON", "DE", "LA", "EL", "O", "X", "PARA", "COLA", "ORIGINAL", "ML", "PERSONAS", "PERSONS"]);

// Para los buscadores: sin acentos ni mayúsculas
const plano = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function normalizar(texto) {
  let t = String(texto ?? "").normalize("NFKD").replace(/[^\x00-\x7F]/g, "").toUpperCase();
  // Medidas aparte y en gramos o ml, como "=1500": si las dos tienen y no coinciden, no es el mismo artículo
  const medidas = [];
  t = t.replace(/(\d+(?:[.,]\d+)?)\s*(G|GR|GRS|ML|CC|KGS?|L|LTS?|LITROS?)\b/g, (_, n, unidad) => {
    medidas.push("=" + Math.round(n.replace(",", ".") * (/^[KL]/.test(unidad) ? 1000 : 1)));
    return " ";
  });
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

const sinPlural = p => p.replace(/S$/, "");
/** 2 = la misma palabra (o su plural), 1 = con faltas de ortografía, 0 = otra. */
function comparar(a, b) {
  if (sinPlural(a) === sinPlural(b)) return 2;
  if (/^\d+$/.test(a) || /^\d+$/.test(b)) return 0;
  return 2 * enComun(a, b) / (a.length + b.length) >= 0.8 ? 1 : 0;
}
const comparadas = new Map();  // las mismas palabras se repiten en miles de comparaciones
function parecido(a, b) {
  let con = comparadas.get(a);
  if (!con) comparadas.set(a, con = new Map());
  let n = con.get(b);
  if (n === undefined) con.set(b, n = comparar(a, b));
  return n;
}

function similitud(a, b) {
  const ma = a.filter(p => p[0] === "="), mb = b.filter(p => p[0] === "=");
  if (ma.length && mb.length && !ma.some(p => mb.includes(p))) return 0;
  a = a.filter(p => p[0] !== "="); b = b.filter(p => p[0] !== "=");
  const libres = [...b];
  let comunes = 0, conFaltas = false;
  for (const p of a) {
    let i = libres.findIndex(q => parecido(p, q) === 2);
    if (i < 0) { i = libres.findIndex(q => parecido(p, q)); conFaltas ||= i >= 0; }
    if (i >= 0) { libres.splice(i, 1); comunes++; }
  }
  const s = a.length || b.length ? 2 * comunes / (a.length + b.length) : 0;
  return conFaltas ? Math.min(s, 0.95) : s;  // "PANCHO" y "PONCHO" se parecen, pero no alcanza para darlo por bueno
}

// Formato de los códigos de HIOPOS: "Número-Número" (ej. 123-45), con o sin espacios en el guion
const CODIGO = /^\d+\s*-\s*\d+$/;
const codigoValido = c => CODIGO.test(String(c ?? "").trim());

const numCod = h => parseInt(h.cod.split("-")[0], 10) || 0;

function ranking(nombre, hiopos) {
  const tok = normalizar(nombre);
  // El bonus PEDIDOYA ordena y desempata (p); el estado se decide con el parecido sin bonus (s)
  return hiopos.map(h => { const s = similitud(tok, h.tokens); return { h, s, p: s + (h.familia === "PEDIDOYA" ? BONO_PEDIDOYA : 0) }; })
    .sort((x, y) => y.p - x.p);  // a igualdad queda primero el código más bajo: hiopos ya viene ordenado
}

function buscar(nombre, hiopos) {
  const r = ranking(nombre, hiopos);
  const a = r[0], b = r.find(x => x.h.cod !== a.h.cod);  // un código repetido no tapa un empate
  const empatado = b && a.p - b.p <= EMPATE;
  const estado = a.s === 1 && !empatado ? "ok" : a.s >= REVISAR_MIN ? "revisar" : "sin match";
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
  if (!unicos.size) throw new Error("El listado HIOPOS no tiene ningún código en la columna 'Cód. PedidosYa'. Revisá que se haya exportado completo y volvé a cargarlo.");
  return [...unicos.values()].sort((x, y) => numCod(x) - numCod(y));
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

/* ---------- Planillas: abrir, cruzar y armar la descarga ---------- */
const LEYENDA = "Se recomienda crearlo en HIOPOS e importar las planillas nuevamente.";
const col = (filas, nombre) => filas[0].findIndex(c => String(c ?? "").trim() === nombre);
const claveId = id => String(id ?? "").trim();  // el ID puede venir como número en una planilla y como texto en la otra
const mismoNombre = (a, b) => plano(a.nombre).trim() === plano(b.nombre).trim();

/** Abre un Excel: { tipo, hoja, filas, wb }, o null si no reconoce la planilla. */
function abrir(XLSX, datos) {
  const wb = XLSX.read(datos), hoja = wb.SheetNames[0];
  const ws = wb.Sheets[hoja], fin = (ws["!ref"] || "A1").split(":").pop();
  // Desde A1: sin títulos, la primera columna de opcionales (SKU Producto) está vacía y se saltearía
  const r = reconocer(XLSX.utils.sheet_to_json(ws, { header: 1, defval: null, raw: true, range: `A1:${fin}` }));
  return r && { ...r, hoja, wb };
}

/** Cruza las tres planillas. porId: ID de producto -> producto. */
function cruzar({ productos, opcionales, hiopos: listado }) {
  const hiopos = prepararHiopos(listado.filas), porCod = Object.fromEntries(hiopos.map(h => [h.cod, h]));
  const yaBuscados = new Map();   // la misma opción repetida en muchos productos se busca una sola vez
  const inicial = (actual, nombre) => {
    const a = actual ? String(actual).trim() : "";
    if (porCod[a]) return { cod: a, estado: "ok", previo: null };
    if (!yaBuscados.has(nombre)) yaBuscados.set(nombre, buscar(nombre, hiopos));
    const r = yaBuscados.get(nombre);
    return { cod: r.cod, estado: r.estado, previo: a || null };
  };

  const P = productos.filas, c = n => col(P, n);
  const prods = P.slice(1).map((r, i) => ({ fila: i + 1, r })).filter(x => x.r[c("Nombre")]).map(({ fila, r }) => ({
    fila, seccion: r[c("Sección")], nombre: r[c("Nombre")], desc: r[c("Descripción")], precio: r[c("Precio")],
    img: r[c("Imagen")], id: claveId(r[c("ID")]), ...inicial(r[c("SKU")], r[c("Nombre")]) }));

  const O = opcionales.filas, o = n => col(O, n);
  const opcs = O.slice(1).map((r, i) => ({ fila: i + 1, r })).filter(x => x.r[o("Nombre Opción")]).map(({ fila, r }) => ({
    fila, nombre: r[o("Nombre Opción")], grupo: r[o("Grupo de opciones")], min: r[o("Cantidad mínima Grupo de opciones")],
    max: r[o("Cantidad máxima Grupo de opciones")], precio: r[o("Precio")], idProd: claveId(r[o("ID Producto")]),
    nombreProd: r[o("Nombre Producto")], ...inicial(r[o("SKU")], r[o("Nombre Opción")]) }));

  return { hiopos, porCod, prods, opcs, porId: new Map(prods.map(p => [p.id, p]).reverse()) };
}

/** Las opciones que cambian junto con x: mismo nombre, salvo las confirmadas con otro código. */
const juntoCon = (x, opcs) => opcs.filter(o => o === x || (mismoNombre(o, x) && (o.estado !== "manual" || o.cod === x.cod)));

/** Arma los dos Excel para PedidosYa: [{ nombre, wb }]. */
function armar(XLSX, { productos, opcionales }, { prods, opcs, porId }) {
  const P = productos.filas.map(r => [...r]), cP = col(P, "SKU");
  for (const p of prods) P[p.fila][cP] = p.cod;
  const O = opcionales.filas.map(r => [...r]), cSP = col(O, "SKU Producto"), cS = col(O, "SKU");
  for (const o of opcs) {
    if (porId.has(o.idProd)) O[o.fila][cSP] = porId.get(o.idProd).cod;  // si el producto no está en la planilla, queda como vino
    O[o.fila][cS] = o.cod;
  }
  return [[P, productos, prods, [cP]], [O, opcionales, opcs, [cSP, cS]]].map(([filas, a, items, cols]) => {
    const wb = XLSX.utils.book_new(), ws = XLSX.utils.aoa_to_sheet(filas);
    for (const c of cols) {
      // SKU como texto ("@"): así Excel no convierte "2-2" en fecha
      for (let r = 1; r < filas.length; r++) {
        const ref = XLSX.utils.encode_cell({ r, c });
        if (ws[ref]) ws[ref] = { t: "s", v: String(ws[ref].v), z: "@" };
      }
      // Celdas sin código: comentario con la leyenda, para que se vea también en la planilla descargada
      for (const { fila: r } of items) if (!filas[r][c])
        ws[XLSX.utils.encode_cell({ r, c })] = { t: "z", c: [{ a: "Matcheador", t: `Sin artículo de HIOPOS. ${LEYENDA}` }] };
    }
    XLSX.utils.book_append_sheet(wb, ws, a.hoja);
    for (const h of a.wb.SheetNames.slice(1)) XLSX.utils.book_append_sheet(wb, a.wb.Sheets[h], h);  // las demás hojas van como vinieron
    return { nombre: a.nombre.replace(/\.xls$/i, ".xlsx"), wb };
  });
}

if (typeof module !== "undefined") module.exports = { plano, codigoValido, normalizar, similitud, buscar, ranking, prepararHiopos, reconocer, col, abrir, cruzar, juntoCon, armar };
