// ── BusquedaInteligente.jsx ──────────────────────────────────────────────
// 01-dic: caja «Búsqueda inteligente» (Despachos › Solicitudes del rango y
// pestaña Solicitudes) + <Resaltar> para marcar en amarillo lo que coincide.
// La lógica de búsqueda está en utils/busquedaInteligente.js.
// ─────────────────────────────────────────────────────────────────────────
import React from "react";
import { tramosCoincidentes } from "../utils/busquedaInteligente";

const AYUDA = "Busca en todos los campos, se vean o no en pantalla: N° solicitud, entrega, factura, NIT, cliente, dirección, ciudad, SKU, EAN, " +
  "observaciones, solicitante, nombre del adjunto… Sin importar mayúsculas ni tildes; con números ignora puntos, guiones y espacios " +
  "(FV-3-86842 = FV386842). Varias palabras: deben estar todas. Use * como comodín. Se suma a los filtros de columna.";

export default function BusquedaInteligente({ valor, onChange, resumen, ancho = 340, placeholder = "Búsqueda inteligente: pegue entrega, factura, NIT, SKU…" }) {
  const activa = String(valor || "").trim() !== "";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flexWrap: "wrap" }}>
      <div title={AYUDA} style={{ position: "relative", width: ancho, maxWidth: "100%" }}>
        <svg width="15" height="15" viewBox="0 0 16 16" fill="none" style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }}>
          <circle cx="7" cy="7" r="4.8" stroke={activa ? "#0F6E56" : "#8FB3A6"} strokeWidth="1.7" />
          <path d="M10.6 10.6L14 14" stroke={activa ? "#0F6E56" : "#8FB3A6"} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
        <input value={valor} onChange={e => onChange(e.target.value)} placeholder={placeholder} aria-label="Búsqueda inteligente"
          onKeyDown={e => { if (e.key === "Escape") onChange(""); }}
          style={{ width: "100%", height: 34, padding: "0 30px 0 32px", fontSize: 12.5, borderRadius: 9, boxSizing: "border-box", outline: "none", color: "#1a2e27",
            border: `1.5px solid ${activa ? "#0F6E56" : "#D4E5DE"}`, background: activa ? "#F2FAF6" : "#fff", textTransform: "none" }} />
        {activa && (
          <button type="button" onClick={() => onChange("")} title="Limpiar la búsqueda (Esc)" aria-label="Limpiar la búsqueda"
            style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", width: 22, height: 22, border: "none", borderRadius: 6, background: "#E1F0EA", color: "#0F6E56", fontSize: 13, fontWeight: 700, cursor: "pointer", lineHeight: 1, padding: 0 }}>×</button>
        )}
      </div>
      {activa && resumen && <span style={{ fontSize: 11.5, color: "#0F6E56", fontWeight: 600, whiteSpace: "nowrap" }}>{resumen}</span>}
    </div>
  );
}

/** Pinta `texto` con lo que coincide con la búsqueda resaltado en amarillo. */
export function Resaltar({ texto, terminos }) {
  const t = String(texto ?? "");
  if (!terminos?.length || !t) return t;
  const tramos = tramosCoincidentes(t, terminos);
  if (!tramos.length) return t;
  const partes = []; let ult = 0;
  tramos.forEach(([a, b], i) => {
    if (a > ult) partes.push(t.slice(ult, a));
    partes.push(<mark key={i} style={{ background: "#FFE58A", color: "inherit", padding: "0 1px", borderRadius: 3 }}>{t.slice(a, b)}</mark>);
    ult = b;
  });
  if (ult < t.length) partes.push(t.slice(ult));
  return <>{partes}</>;
}
