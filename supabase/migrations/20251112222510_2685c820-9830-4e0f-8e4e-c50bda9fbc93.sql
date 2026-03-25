-- Adicionar novos campos à tabela clients
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS ekyte_workspace_number numeric,
ADD COLUMN IF NOT EXISTS ca_meta_ads numeric,
ADD COLUMN IF NOT EXISTS traffic_manager_name text,
ADD COLUMN IF NOT EXISTS traffic_manager_email text;