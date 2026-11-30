// ── cltExcelService.js ───────────────────────────────────────────────────
// 27-nov: descarga «CLT.xlsx» desde Maestros › Clientes › «Clientes por revisar».
// Mismo formato del archivo modelo CLT.xlsx (hoja «Hoja1»):
//   nit | nombrecliente | direccion | ciudad | departamento | telefono
//  · nit: siempre como TEXTO (formato @), tal como está en el maestro.
//  · telefono: el PRINCIPAL (no el teléfono 2). Si son solo dígitos va como
//    número (igual que en el modelo); si trae otros caracteres o empieza por 0, como texto.
// ─────────────────────────────────────────────────────────────────────────
import * as XLSX from "xlsx";

export const NOMBRE_ARCHIVO_CLT = "CLT.xlsx";
export const COLUMNAS_CLT = ["nit", "nombrecliente", "direccion", "ciudad", "departamento", "telefono"];
const ANCHOS = [14, 34, 48, 18, 17, 13];

const texto = (v) => (v === null || v === undefined ? "" : String(v).trim());

/** Filas del CLT a partir de clientes del maestro ({ nit, nombre, direccion, ciudad, departamento, telefono }). */
export function filasClt(clientes) {
  return clientes.map(c => {
    const tel = texto(c.telefono);
    return [texto(c.nit), texto(c.nombre), texto(c.direccion), texto(c.ciudad), texto(c.departamento),
      /^[1-9][0-9]{0,14}$/.test(tel) ? Number(tel) : tel];
  });
}

/** Libro CLT (se separa de la descarga para poder probarlo). */
export function libroClt(clientes) {
  const filas = filasClt(clientes);
  const ws = XLSX.utils.aoa_to_sheet([COLUMNAS_CLT, ...filas]);
  ws["!cols"] = ANCHOS.map(wch => ({ wch }));
  // NIT como texto (formato @) y teléfono numérico sin decimales (formato 0), como el modelo
  filas.forEach((f, i) => {
    const nit = ws[XLSX.utils.encode_cell({ r: i + 1, c: 0 })];
    if (nit) { nit.t = "s"; nit.z = "@"; }
    const tel = ws[XLSX.utils.encode_cell({ r: i + 1, c: 5 })];
    if (tel && tel.t === "n") tel.z = "0";
  });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Hoja1");
  return wb;
}

/** Descarga CLT.xlsx con los clientes seleccionados. Devuelve el nombre del archivo. */
export function descargarClt(clientes) {
  XLSX.writeFile(libroClt(clientes), NOMBRE_ARCHIVO_CLT);
  return NOMBRE_ARCHIVO_CLT;
}
