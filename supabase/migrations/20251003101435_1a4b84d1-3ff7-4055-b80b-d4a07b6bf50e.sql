-- Criar tabela de nós do cliente (estrutura hierárquica)
CREATE TABLE public.client_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE NOT NULL,
  parent_id UUID REFERENCES public.client_nodes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  icon TEXT,
  node_type TEXT CHECK (node_type IN ('pasta', 'link', 'pagina')) NOT NULL DEFAULT 'pagina',
  content JSONB,
  order_index INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_client_nodes_client_id ON public.client_nodes(client_id);
CREATE INDEX idx_client_nodes_parent_id ON public.client_nodes(parent_id);

-- Habilitar RLS
ALTER TABLE public.client_nodes ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Admins e editores podem gerenciar nós do cliente"
ON public.client_nodes FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Leitores podem visualizar nós do cliente"
ON public.client_nodes FOR SELECT
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  has_role(auth.uid(), 'editor'::app_role) OR 
  has_role(auth.uid(), 'leitor'::app_role)
);

CREATE POLICY "Clientes podem ver próprios nós"
ON public.client_nodes FOR SELECT
USING (
  has_role(auth.uid(), 'cliente'::app_role) AND 
  client_id = get_user_client_id(auth.uid())
);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_client_nodes_updated_at
BEFORE UPDATE ON public.client_nodes
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();