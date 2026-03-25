-- Adicionar novos campos para Público Alvo
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS icp TEXT,
ADD COLUMN IF NOT EXISTS dores TEXT,
ADD COLUMN IF NOT EXISTS desejos TEXT,
ADD COLUMN IF NOT EXISTS persona TEXT;

-- Adicionar novos campos para SWOT
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS forcas TEXT,
ADD COLUMN IF NOT EXISTS fraquezas TEXT,
ADD COLUMN IF NOT EXISTS oportunidades TEXT,
ADD COLUMN IF NOT EXISTS ameacas TEXT;