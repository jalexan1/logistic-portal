// ── busquedaInteligente.js ───────────────────────────────────────────────
// 01-dic: «Búsqueda inteligente» de las tablas de solicitudes (Despachos ›
// Solicitudes del rango y pestaña Solicitudes). Busca lo que se pegue o escriba
// en TODOS los campos de la fila, se vean o no en pantalla (entrega, factura,
// NIT, cliente, SKU, EAN, observaciones, nombre del adjunto…). Se suma a los
// filtros por columna (no los reemplaza).
//  · Sin mayúsculas ni tildes: «medellin» encuentra «MEDELLÍN».
//  · Varias palabras: TODAS deben aparecer (en el mismo o en distintos campos).
//  · Si el texto tiene números, también compara sin puntos, guiones, espacios
//    ni barras: «FV-3-86842» = «FV 3 86842» = «FV386842»; «830.129.327-1» = «830129327-1».
//  · Comodín * como en los filtros de columna: «fv*842».
// Busca solo en lo ya cargado con las fechas de la pantalla.
// ─────────────────────────────────────────────────────────────────────────

const quitarTildes = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
export const normalizarTexto = (v) => quitarTildes(String(v ?? "")).toLowerCase();
const SEPARADORES = /[\s.\-_/,;:]+/g;
const compactar = (s) => s.replace(SEPARADORES, "");
const escapar = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

/** Prepara el texto de búsqueda → términos (vacío = sin búsqueda). */
export function prepararBusqueda(texto) {
  return normalizarTexto(texto).trim().split(/\s+/).filter(Boolean).map(t => ({
    t,
    re: t.includes("*") ? new RegExp(t.split("*").map(escapar).join(".*")) : null,
    comp: !t.includes("*") && /\d/.test(t) ? compactar(t) : null,
  })).filter(x => x.t.replace(/\*/g, ""));
}

const terminoEn = (term, valorNorm) => {
  if (!valorNorm) return false;
  if (term.re) return term.re.test(valorNorm);
  if (valorNorm.includes(term.t)) return true;
  return Boolean(term.comp && term.comp.length > 1 && compactar(valorNorm).includes(term.comp));
};

/**
 * ¿La fila cumple la búsqueda? `campos` = [[etiqueta, valor], …].
 * Devuelve null si no cumple; si cumple, la lista de [etiqueta, valor] donde hubo coincidencia.
 */
export function buscarEnCampos(campos, terminos) {
  if (!terminos.length) return [];
  const norm = campos.map(([etq, v]) => [etq, String(v ?? ""), normalizarTexto(v)]);
  const hallados = [];
  for (const term of terminos) {
    const enCampos = norm.filter(([, , n]) => terminoEn(term, n));
    if (!enCampos.length) return null;
    enCampos.forEach(([etq, v]) => { if (!hallados.some(h => h[0] === etq && h[1] === v)) hallados.push([etq, v]); });
  }
  return hallados;
}

/**
 * Tramos del texto que coinciden (para resaltarlos): [[inicio, fin), …].
 * Respeta tildes/mayúsculas del original y también marca coincidencias sin separadores.
 */
export function tramosCoincidentes(texto, terminos) {
  const original = String(texto ?? "");
  if (!original || !terminos.length) return [];
  // Normalización carácter a carácter para conservar las posiciones del original
  const chars = [...original];
  let norm = "", idxNorm = [];          // idxNorm[i] = posición en `chars` del carácter i de `norm`
  let comp = "", idxComp = [];
  chars.forEach((c, i) => {
    const n = normalizarTexto(c);
    for (const ch of n) {
      norm += ch; idxNorm.push(i);
      if (!/[\s.\-_/,;:]/.test(ch)) { comp += ch; idxComp.push(i); }
    }
  });
  const tramos = [];
  const agregar = (ini, fin) => tramos.push([ini, fin]);
  for (const term of terminos) {
    if (term.re) {
      const re = new RegExp(term.re.source, "g"); let m;
      while ((m = re.exec(norm)) && m[0].length) { agregar(idxNorm[m.index], idxNorm[m.index + m[0].length - 1] + 1); }
      continue;
    }
    let p = norm.indexOf(term.t), hubo = false;
    while (p >= 0) { hubo = true; agregar(idxNorm[p], idxNorm[p + term.t.length - 1] + 1); p = norm.indexOf(term.t, p + term.t.length); }
    if (!hubo && term.comp && term.comp.length > 1) {
      let q = comp.indexOf(term.comp);
      while (q >= 0) { agregar(idxComp[q], idxComp[q + term.comp.length - 1] + 1); q = comp.indexOf(term.comp, q + term.comp.length); }
    }
  }
  if (!tramos.length) return [];
  // Unir tramos solapados y pasarlos a posiciones de string (no de caracteres)
  tramos.sort((a, b) => a[0] - b[0]);
  const unidos = [tramos[0]];
  for (const t of tramos.slice(1)) { const u = unidos[unidos.length - 1]; if (t[0] <= u[1]) u[1] = Math.max(u[1], t[1]); else unidos.push(t); }
  const off = []; let acc = 0; chars.forEach((c, i) => { off[i] = acc; acc += c.length; }); off[chars.length] = acc;
  return unidos.map(([a, b]) => [off[a], off[b]]);
}
