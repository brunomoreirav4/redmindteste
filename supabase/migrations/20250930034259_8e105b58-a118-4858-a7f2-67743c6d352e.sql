-- Remove old check constraint that restricted clients.type to outdated values
ALTER TABLE public.clients
DROP CONSTRAINT IF EXISTS clients_type_check;

-- Optionally, ensure column remains text (no-op if already text)
ALTER TABLE public.clients
ALTER COLUMN type TYPE text;