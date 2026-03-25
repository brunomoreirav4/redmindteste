-- Criar tabela para configurações de páginas do sistema
CREATE TABLE public.page_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  page_key text NOT NULL UNIQUE,
  display_name text NOT NULL,
  is_visible boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.page_settings ENABLE ROW LEVEL SECURITY;

-- Política: Todos podem visualizar configurações de páginas
CREATE POLICY "Todos podem visualizar configurações de páginas"
ON public.page_settings
FOR SELECT
USING (true);

-- Política: Apenas admins podem gerenciar configurações de páginas
CREATE POLICY "Apenas admins podem gerenciar configurações de páginas"
ON public.page_settings
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Inserir páginas padrão
INSERT INTO public.page_settings (page_key, display_name, is_visible) VALUES
  ('dashboard', 'Dashboard', true),
  ('clients', 'Clientes', true),
  ('client-portal', 'Portal Cliente', true),
  ('leads', 'Leads', true),
  ('sales', 'Vendas', true),
  ('monetizacao', 'Monetização', true),
  ('churn', 'Churn', true),
  ('ideas', 'Ideias', true),
  ('features', 'Features', true),
  ('social-media', 'Social Media', true),
  ('courses', 'Cursos', true),
  ('playbooks', 'Playbooks', true),
  ('ekyte', 'Ekyte', true),
  ('users', 'Usuários', true),
  ('historico', 'Histórico', true);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_page_settings_updated_at
BEFORE UPDATE ON public.page_settings
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();