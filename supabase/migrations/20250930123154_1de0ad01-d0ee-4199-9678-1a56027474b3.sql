-- Adicionar campos para linha editorial e compartilhamento de calendário
ALTER TABLE public.social_media_posts ADD COLUMN campaign TEXT;
ALTER TABLE public.social_media_posts ADD COLUMN editorial_theme TEXT;

-- Criar tabela para tokens de compartilhamento de calendário por cliente
CREATE TABLE public.calendar_shares (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  share_token UUID DEFAULT gen_random_uuid() UNIQUE,
  expires_at TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Trigger para update automático
CREATE TRIGGER update_calendar_shares_updated_at
BEFORE UPDATE ON public.calendar_shares
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Habilitar RLS
ALTER TABLE public.calendar_shares ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para calendar_shares
CREATE POLICY "Admins e editores podem gerenciar compartilhamentos" 
ON public.calendar_shares 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- Política para acesso público via token (sem autenticação)
CREATE POLICY "Acesso público via token válido" 
ON public.social_media_posts 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.calendar_shares cs 
    WHERE cs.client_id = social_media_posts.client_id 
    AND cs.is_active = true 
    AND (cs.expires_at IS NULL OR cs.expires_at > now())
  )
);

-- Índices
CREATE INDEX idx_calendar_shares_token ON public.calendar_shares(share_token);
CREATE INDEX idx_calendar_shares_client ON public.calendar_shares(client_id);
CREATE INDEX idx_social_media_posts_campaign ON public.social_media_posts(campaign);
CREATE INDEX idx_social_media_posts_theme ON public.social_media_posts(editorial_theme);