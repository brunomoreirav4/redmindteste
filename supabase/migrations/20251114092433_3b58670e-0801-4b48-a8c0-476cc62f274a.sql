-- Add coordenador to app_cargo enum if not exists
DO $$ 
BEGIN
  -- Check if 'coordenador' value exists in app_cargo enum
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'coordenador' 
    AND enumtypid = 'app_cargo'::regtype
  ) THEN
    ALTER TYPE app_cargo ADD VALUE 'coordenador';
  END IF;
END $$;

-- Insert default recruitment columns if they don't exist
INSERT INTO recruitment_columns (name, color, order_index)
SELECT 'Novo', '#8B5CF6', 0
WHERE NOT EXISTS (SELECT 1 FROM recruitment_columns WHERE name = 'Novo');

INSERT INTO recruitment_columns (name, color, order_index)
SELECT 'Conexão', '#3B82F6', 1
WHERE NOT EXISTS (SELECT 1 FROM recruitment_columns WHERE name = 'Conexão');

INSERT INTO recruitment_columns (name, color, order_index)
SELECT 'Entrevista', '#F59E0B', 2
WHERE NOT EXISTS (SELECT 1 FROM recruitment_columns WHERE name = 'Entrevista');

INSERT INTO recruitment_columns (name, color, order_index)
SELECT 'Proposta', '#10B981', 3
WHERE NOT EXISTS (SELECT 1 FROM recruitment_columns WHERE name = 'Proposta');

INSERT INTO recruitment_columns (name, color, order_index)
SELECT 'Contratado', '#22C55E', 4
WHERE NOT EXISTS (SELECT 1 FROM recruitment_columns WHERE name = 'Contratado');