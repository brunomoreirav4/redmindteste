-- Adicionar coluna display_order na tabela page_settings
ALTER TABLE public.page_settings 
ADD COLUMN display_order integer NOT NULL DEFAULT 0;

-- Atualizar ordem das páginas existentes
UPDATE public.page_settings SET display_order = 1 WHERE page_key = 'dashboard';
UPDATE public.page_settings SET display_order = 2 WHERE page_key = 'clients';
UPDATE public.page_settings SET display_order = 3 WHERE page_key = 'client-portal';
UPDATE public.page_settings SET display_order = 4 WHERE page_key = 'leads';
UPDATE public.page_settings SET display_order = 5 WHERE page_key = 'sales';
UPDATE public.page_settings SET display_order = 6 WHERE page_key = 'monetizacao';
UPDATE public.page_settings SET display_order = 7 WHERE page_key = 'churn';
UPDATE public.page_settings SET display_order = 8 WHERE page_key = 'ideas';
UPDATE public.page_settings SET display_order = 9 WHERE page_key = 'features';
UPDATE public.page_settings SET display_order = 10 WHERE page_key = 'social-media';
UPDATE public.page_settings SET display_order = 11 WHERE page_key = 'courses';
UPDATE public.page_settings SET display_order = 12 WHERE page_key = 'trilha';
UPDATE public.page_settings SET display_order = 13 WHERE page_key = 'playbooks';
UPDATE public.page_settings SET display_order = 14 WHERE page_key = 'shortcuts';
UPDATE public.page_settings SET display_order = 15 WHERE page_key = 'ekyte';
UPDATE public.page_settings SET display_order = 16 WHERE page_key = 'users';
UPDATE public.page_settings SET display_order = 17 WHERE page_key = 'historico';
UPDATE public.page_settings SET display_order = 18 WHERE page_key = 'admin-trilha';
UPDATE public.page_settings SET display_order = 19 WHERE page_key = 'page-settings';

-- Inserir páginas que estão faltando
INSERT INTO public.page_settings (page_key, display_name, is_visible, display_order)
VALUES 
  ('trilha', 'Trilha', true, 12),
  ('shortcuts', 'Atalhos', true, 14),
  ('admin-trilha', 'Admin Trilha', true, 18),
  ('page-settings', 'Configurar Páginas', true, 19)
ON CONFLICT (page_key) DO NOTHING;