// ── Casilla.jsx ──────────────────────────────────────────────────────────
// Casilla de selección (27-nov, Maestros › Clientes › «Clientes por revisar»).
// Mismo diseño de la casilla de la pestaña Solicitudes. Se dibuja a mano porque
// index.css quita la apariencia nativa de los <input> (appearance: none).
// El <input> real sigue ahí (oculto) para teclado y lectores de pantalla.
// ─────────────────────────────────────────────────────────────────────────
import React, { useEffect, useRef } from "react";

export default function Casilla({ marcada, parcial = false, deshabilitada = false, onChange, titulo }) {
  const ref = useRef(null);
  const mixta = parcial && !marcada;
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixta; }, [mixta]);
  const activa = marcada || mixta;
  return (
    <label title={titulo} onClick={e => e.stopPropagation()}
      style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, borderRadius: 8,
        cursor: deshabilitada ? "not-allowed" : "pointer", opacity: deshabilitada ? 0.35 : 1 }}>
      <input ref={ref} type="checkbox" checked={marcada} disabled={deshabilitada} onChange={e => onChange(e.target.checked)}
        aria-label={titulo} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, margin: 0, cursor: "inherit" }} />
      <span aria-hidden="true" style={{ width: 20, height: 20, borderRadius: 6, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center",
        border: `2px solid ${activa ? "#0F6E56" : deshabilitada ? "#C9D6D0" : "#8FB3A6"}`, background: activa ? "#0F6E56" : deshabilitada ? "#F2F4F3" : "#fff", transition: "background .12s, border-color .12s" }}>
        {marcada && <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2.5 6.2l2.4 2.4 4.6-5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>}
        {mixta && <span style={{ width: 10, height: 2, borderRadius: 2, background: "#fff" }} />}
      </span>
    </label>
  );
}
