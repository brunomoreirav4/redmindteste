-- Update the existing app_setor enum to include the new values
ALTER TYPE public.app_setor ADD VALUE IF NOT EXISTS 'aquisicao';
ALTER TYPE public.app_setor ADD VALUE IF NOT EXISTS 'administrativo';

-- Update the existing app_cargo enum to include all the new values
ALTER TYPE public.app_cargo ADD VALUE IF NOT EXISTS 'coordenador';
ALTER TYPE public.app_cargo ADD VALUE IF NOT EXISTS 'gestor_projeto';
ALTER TYPE public.app_cargo ADD VALUE IF NOT EXISTS 'gestor_trafego';
ALTER TYPE public.app_cargo ADD VALUE IF NOT EXISTS 'tech';
ALTER TYPE public.app_cargo ADD VALUE IF NOT EXISTS 'design';
ALTER TYPE public.app_cargo ADD VALUE IF NOT EXISTS 'social_media';