-- =============================================================================
-- 039_factura_entrega_fv.sql
-- Plataforma L&S · Portal de Despachos · 01-dic-2026
--
-- QUÉ HACE
--  Ajusta la regla de la FACTURA (solicitud_lineas.numero_solicitud_2, SQL 038):
--  la entrega pasa a la Factura si EMPIEZA POR «FV» (antes: «FVE»).
--  Cubre FV y FVE en mayúsculas o minúsculas: FVE 83570, FV12345, fve-001.
--  Una sola «F» al inicio (F12345) NO cuenta → DSE.
--
--  Regla completa (sin cambios en lo demás):
--    · motivo FARMATODO o LUEGO PAGO        → la ENTREGA
--    · entrega que empieza por FV / FVE     → la ENTREGA   (btrim(entrega) ~* '^FV')
--    · entrega numérica (solo dígitos)      → la ENTREGA
--    · cualquier otro caso                  → el consecutivo DSE de la solicitud
--
--  1. Reemplaza despachos.fn_factura_linea (los triggers del 038 la usan sin cambios).
--  2. Recalcula las líneas ya radicadas cuyo valor cambia con la regla nueva
--     (solo las que empiezan por FV sin ser FVE y hoy tienen el DSE).
--
-- CÓMO EJECUTAR
--  Supabase → kpi-logistics → SQL Editor → pegar TODO → Run. Idempotente.
--  Requiere el 038. Publicar el portal justo después.
-- =============================================================================
SET statement_timeout = '60s';
SET lock_timeout = '5s';

BEGIN;

-- 1. Regla de la factura: «empieza por FV» (FV o FVE, sin distinguir mayúsculas)
CREATE OR REPLACE FUNCTION despachos.fn_factura_linea(p_proceso text, p_entrega text, p_numero text)
RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = '' AS $$
  SELECT CASE
    WHEN upper(btrim(COALESCE(p_proceso, ''))) IN ('FARMATODO', 'LUEGO PAGO') THEN btrim(p_entrega)
    WHEN btrim(COALESCE(p_entrega, '')) ~* '^FV'                              THEN btrim(p_entrega)
    WHEN btrim(COALESCE(p_entrega, '')) ~ '^[0-9]+$'                          THEN btrim(p_entrega)
    ELSE p_numero
  END;
$$;
COMMENT ON FUNCTION despachos.fn_factura_linea(text, text, text) IS
  'Factura de una línea: entrega si motivo FARMATODO/LUEGO PAGO, si la entrega empieza por FV o FVE (sin distinguir mayúsculas) o si es numérica; si no, el consecutivo DSE. (039: FVE → FV)';

-- 2. Recalcular lo ya radicado (solo las líneas que cambian)
UPDATE despachos.solicitud_lineas li
   SET numero_solicitud_2 = despachos.fn_factura_linea(s.proceso, li.entrega, s.numero)
  FROM despachos.solicitudes s
 WHERE s.id = li.solicitud_id
   AND li.numero_solicitud_2 IS DISTINCT FROM despachos.fn_factura_linea(s.proceso, li.entrega, s.numero);

COMMIT;

-- ─────────────────────────────────────────────────────────────────────────────
-- VERIFICACIÓN (opcional, solo lectura)
-- ─────────────────────────────────────────────────────────────────────────────
-- a) Debe devolver 0:
-- SELECT count(*) FROM despachos.solicitud_lineas li
--   JOIN despachos.solicitudes s ON s.id = li.solicitud_id
--  WHERE li.numero_solicitud_2 IS DISTINCT FROM despachos.fn_factura_linea(s.proceso, li.entrega, s.numero);
-- b) Entregas FV / FVE reales y su factura:
-- SELECT li.entrega, li.numero_solicitud_2, count(*) FROM despachos.solicitud_lineas li
--  WHERE btrim(li.entrega) ~* '^FV' GROUP BY 1, 2 ORDER BY 3 DESC;
