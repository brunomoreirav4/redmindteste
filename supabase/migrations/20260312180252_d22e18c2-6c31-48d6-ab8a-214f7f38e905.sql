
-- Remove duplicate cargos, keeping the oldest one
DELETE FROM cargos WHERE id IN (
  SELECT id FROM (
    SELECT id, nome, ROW_NUMBER() OVER (PARTITION BY nome ORDER BY created_at ASC NULLS LAST, id) as rn
    FROM cargos
  ) sub WHERE rn > 1
);
