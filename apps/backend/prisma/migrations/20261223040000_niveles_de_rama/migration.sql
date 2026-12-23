-- Niveles de rama (Ivan, 23-12-2026; normas 10): el nivel 1 es solo el jutsu de la rama,
-- así que cada rama ya guardada sube un nivel (0 → 1, 1 → 2, 2 y 3 → 3) sin perder nada.
-- «normaRamas» marca las fichas ya pasadas (o creadas con la norma nueva) para no repetirlo.
UPDATE "FichaPJ" f
SET "datos" = jsonb_set(
  jsonb_set(f."datos", '{arboles}', (
    SELECT jsonb_agg(
      CASE WHEN jsonb_typeof(a -> 'ramas') = 'array' THEN jsonb_set(a, '{ramas}', (
        SELECT COALESCE(jsonb_agg(jsonb_set(r, '{nivel}', to_jsonb(LEAST(COALESCE((r ->> 'nivel')::int, 0) + 1, 3))) ORDER BY j), '[]'::jsonb)
        FROM jsonb_array_elements(a -> 'ramas') WITH ORDINALITY AS t(r, j)
      )) ELSE a END ORDER BY i)
    FROM jsonb_array_elements(f."datos" -> 'arboles') WITH ORDINALITY AS s(a, i)
  )),
  '{normaRamas}', '2'::jsonb)
WHERE jsonb_typeof(f."datos" -> 'arboles') = 'array'
  AND jsonb_array_length(f."datos" -> 'arboles') > 0
  AND NOT (f."datos" ? 'normaRamas');
