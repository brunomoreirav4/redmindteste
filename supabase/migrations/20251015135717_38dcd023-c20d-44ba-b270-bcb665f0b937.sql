-- Adicionar campos de stakeholder à tabela clients
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS stakeholder_name text,
ADD COLUMN IF NOT EXISTS stakeholder_phone text;