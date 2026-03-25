
-- Add missing lead_status enum values
ALTER TYPE lead_status ADD VALUE IF NOT EXISTS 'Comprado/ Cadastrado';
ALTER TYPE lead_status ADD VALUE IF NOT EXISTS 'Reunião Realizada';
