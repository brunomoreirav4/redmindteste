-- Tabela para colunas customizadas do CRM de Monetização
CREATE TABLE public.monetizacao_columns (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title text NOT NULL,
  color text DEFAULT '#6366f1',
  order_index integer NOT NULL DEFAULT 0,
  is_final_column boolean DEFAULT false, -- Coluna final para clientes inativos
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Tabela para mapear clientes às colunas
CREATE TABLE public.monetizacao_client_columns (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  column_id uuid NOT NULL REFERENCES public.monetizacao_columns(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(client_id) -- Um cliente pode estar em apenas uma coluna
);

-- Enable RLS
ALTER TABLE public.monetizacao_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monetizacao_client_columns ENABLE ROW LEVEL SECURITY;

-- Policies para monetizacao_columns
CREATE POLICY "Admins e editores podem gerenciar colunas de monetização"
ON public.monetizacao_columns
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar colunas de monetização"
ON public.monetizacao_columns
FOR SELECT
USING (true);

-- Policies para monetizacao_client_columns
CREATE POLICY "Admins e editores podem gerenciar mapeamento de clientes"
ON public.monetizacao_client_columns
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar mapeamento de clientes"
ON public.monetizacao_client_columns
FOR SELECT
USING (true);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_monetizacao_columns_updated_at
BEFORE UPDATE ON public.monetizacao_columns
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_monetizacao_client_columns_updated_at
BEFORE UPDATE ON public.monetizacao_client_columns
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Inserir colunas padrão
INSERT INTO public.monetizacao_columns (title, color, order_index, is_final_column) VALUES
('Prospecção', '#3b82f6', 0, false),
('Negociação', '#f59e0b', 1, false),
('Fechamento', '#10b981', 2, false),
('Inativos', '#ef4444', 3, true);