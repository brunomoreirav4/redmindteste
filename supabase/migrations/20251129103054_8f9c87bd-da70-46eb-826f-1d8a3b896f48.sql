-- Adicionar campos de responsáveis à tabela clients
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS coordenador_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS coordenador_name text,
ADD COLUMN IF NOT EXISTS coordenador_email text,
ADD COLUMN IF NOT EXISTS design_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS design_name text,
ADD COLUMN IF NOT EXISTS design_email text,
ADD COLUMN IF NOT EXISTS social_media_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS social_media_name text,
ADD COLUMN IF NOT EXISTS social_media_email text,
ADD COLUMN IF NOT EXISTS tech_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS tech_name text,
ADD COLUMN IF NOT EXISTS tech_email text;