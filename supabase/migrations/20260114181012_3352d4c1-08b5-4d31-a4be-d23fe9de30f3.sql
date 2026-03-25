-- Add visual identity fields to clients table
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS logo_drive_url text,
ADD COLUMN IF NOT EXISTS cor_principal text,
ADD COLUMN IF NOT EXISTS cor_secundaria text,
ADD COLUMN IF NOT EXISTS cor_apoio text,
ADD COLUMN IF NOT EXISTS tipografia_principal text,
ADD COLUMN IF NOT EXISTS tipografia_secundaria text,
ADD COLUMN IF NOT EXISTS tom_de_voz text,
ADD COLUMN IF NOT EXISTS estilos text[],
ADD COLUMN IF NOT EXISTS boas_praticas_identidade text,
ADD COLUMN IF NOT EXISTS o_que_evitar text;