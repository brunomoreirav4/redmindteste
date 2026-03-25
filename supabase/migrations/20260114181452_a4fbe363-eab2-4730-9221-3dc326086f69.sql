-- Criar tabela para Criativos Vencedores
CREATE TABLE public.client_creatives (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  source_type TEXT NOT NULL CHECK (source_type IN ('upload', 'link')),
  url TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Índice para busca por cliente
CREATE INDEX idx_client_creatives_client_id ON public.client_creatives(client_id);

-- Habilitar RLS
ALTER TABLE public.client_creatives ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Usuários autenticados podem ver criativos" 
ON public.client_creatives 
FOR SELECT 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem criar criativos" 
ON public.client_creatives 
FOR INSERT 
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem atualizar criativos" 
ON public.client_creatives 
FOR UPDATE 
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem deletar criativos" 
ON public.client_creatives 
FOR DELETE 
USING (auth.uid() IS NOT NULL);

-- Trigger para updated_at
CREATE TRIGGER update_client_creatives_updated_at
BEFORE UPDATE ON public.client_creatives
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Criar bucket de storage para uploads
INSERT INTO storage.buckets (id, name, public) 
VALUES ('client-creatives', 'client-creatives', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de storage
CREATE POLICY "Criativos são acessíveis publicamente" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'client-creatives');

CREATE POLICY "Usuários autenticados podem fazer upload de criativos" 
ON storage.objects 
FOR INSERT 
WITH CHECK (bucket_id = 'client-creatives' AND auth.uid() IS NOT NULL);

CREATE POLICY "Usuários autenticados podem deletar criativos" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'client-creatives' AND auth.uid() IS NOT NULL);