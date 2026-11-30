// ── clientesService.js ───────────────────────────────────────────────────
// Maestro de destinatarios. ANTES: ~1.100 NIT/cédulas con nombre quemados en
// este archivo y publicados en el JS (sin login). AHORA: se leen de
// core.destinatarios, protegido por login y RLS, al iniciar sesión.
//
// Se conserva la misma interfaz (BD_CLIENTES como objeto nit → {nombre, ciudad,
// direccion, departamento, telefono},
// buscarPorNit, buscarPorNombre) para no reescribir PortalDespachos.jsx.
// ─────────────────────────────────────────────────────────────────────────
import { core } from "../lib/supabase";

const BD_CLIENTES = {};
let cargadoEn = 0;
const PAGINA = 1000; // límite por consulta del API de Supabase

export async function cargarDestinatarios({ forzar = false } = {}) {
  if (!forzar && cargadoEn && Date.now() - cargadoEn < 10 * 60000) return Object.keys(BD_CLIENTES).length;
  const nuevos = {};
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await core().from("destinatarios")
      .select("nit,nombre,ciudad,direccion,departamento,telefono,estado_revision,nota_revision,campos_corregir,revisado_por_nombre,revisado_at").eq("activo", true)
      .order("nit").range(desde, desde + PAGINA - 1);
    if (error) throw new Error("No se pudo cargar el maestro de destinatarios: " + error.message);
    data.forEach(d => { nuevos[String(d.nit).trim()] = { nombre: d.nombre, ciudad: d.ciudad || "", direccion: d.direccion || "", departamento: d.departamento || "", telefono: d.telefono || "", estado_revision: d.estado_revision || "APROBADO",
      // 06-nov: rechazado (activo) → el solicitante debe corregir los campos marcados
      nota_revision: d.nota_revision || "", campos_corregir: d.campos_corregir || [], revisado_por_nombre: d.revisado_por_nombre || "", revisado_at: d.revisado_at || null }; });
    if (data.length < PAGINA) break;
  }
  Object.keys(BD_CLIENTES).forEach(k => delete BD_CLIENTES[k]);
  Object.assign(BD_CLIENTES, nuevos);
  cargadoEn = Date.now();
  return Object.keys(BD_CLIENTES).length;
}

// Cliente recién creado desde el popup de Despachos: queda disponible de
// inmediato para autocompletar y validar NIT / nombre en la pantalla.
export const registrarCliente = (nit, c) => {
  BD_CLIENTES[String(nit).trim()] = {
    nombre: c.nombre, ciudad: c.ciudad || "", direccion: c.direccion || "",
    departamento: c.departamento || "", telefono: c.telefono || "", estado_revision: c.estado_revision || "PENDIENTE",
  };
};

// 06-nov: cliente RECHAZADO por el supervisor (sigue activo, pero hay que corregirlo antes de radicar)
export const esRechazado = (nit) => BD_CLIENTES[String(nit ?? "").trim()]?.estado_revision === "RECHAZADO";

export const buscarPorNit = (nit) => BD_CLIENTES[String(nit).trim()] || null;

const normNombre = (s) => String(s || "").trim().toLowerCase().replace(/\s+/g, " ");

// Coincidencia EXACTA del nombre (sin importar mayúsculas ni espacios dobles) → [nit, datos] | null
export const buscarNombreExacto = (nombreBuscar) => {
  const q = normNombre(nombreBuscar);
  if (!q) return null;
  return Object.entries(BD_CLIENTES).find(([, v]) => normNombre(v.nombre) === q) || null;
};

// Primero exacto; si no, el primer nombre que CONTIENE el texto (lectura del PDF)
export const buscarPorNombre = (nombreBuscar) => {
  if (!nombreBuscar) return null;
  const exacto = buscarNombreExacto(nombreBuscar);
  if (exacto) return exacto;
  const q = normNombre(nombreBuscar);
  return Object.entries(BD_CLIENTES).find(([, v]) => normNombre(v.nombre).includes(q)) || null;
};

// 27-nov: cliente fijo de los motivos FARMATODO / LUEGO PAGO. Se busca por nombre
// en el maestro: 1) nombre exacto («LUEGO PAGO»); 2) nombre que empieza por la
// palabra («FARMATODO COLOMBIA S A»); 3) nombre que la contiene. Si hay varios,
// gana el aprobado y, entre ellos, el de nombre más corto (el principal).
// Devuelve [nit, datos] | null.
export const clienteDeMotivo = (motivo) => {
  const q = normNombre(motivo);
  if (!q) return null;
  const todos = Object.entries(BD_CLIENTES);
  const exacto = todos.find(([, v]) => normNombre(v.nombre) === q);
  if (exacto) return exacto;
  const empiezan = todos.filter(([, v]) => normNombre(v.nombre).startsWith(q + " "));
  const candidatos = empiezan.length ? empiezan : todos.filter(([, v]) => normNombre(v.nombre).includes(q));
  if (!candidatos.length) return null;
  const peso = (v) => (v.estado_revision === "APROBADO" ? 0 : 1);
  return [...candidatos].sort(([na, a], [nb, b]) => peso(a) - peso(b) || String(a.nombre).length - String(b.nombre).length || na.localeCompare(nb))[0];
};

export { BD_CLIENTES };
