-- Criar tabela para posts de social media
CREATE TABLE public.social_media_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  copy TEXT,
  info TEXT,
  scheduled_date DATE NOT NULL,
  scheduled_time TIME,
  platform TEXT NOT NULL, -- 'instagram', 'facebook', 'linkedin', etc.
  post_type TEXT NOT NULL DEFAULT 'post', -- 'post', 'story', 'reel', etc.
  status TEXT NOT NULL DEFAULT 'draft', -- 'draft', 'pending_approval', 'approved', 'rejected', 'published'
  image_url TEXT,
  created_by UUID REFERENCES auth.users(id),
  approved_by UUID,
  approved_at TIMESTAMP WITH TIME ZONE,
  rejection_reason TEXT,
  share_token UUID DEFAULT gen_random_uuid(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Criar trigger para update automático
CREATE TRIGGER update_social_media_posts_updated_at
BEFORE UPDATE ON public.social_media_posts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Habilitar RLS
ALTER TABLE public.social_media_posts ENABLE ROW LEVEL SECURITY;

-- Políticas RLS
CREATE POLICY "Todos podem visualizar posts" 
ON public.social_media_posts 
FOR SELECT 
USING (true);

CREATE POLICY "Admins e editores podem gerenciar posts" 
ON public.social_media_posts 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- Criar índices para performance
CREATE INDEX idx_social_media_posts_client_id ON public.social_media_posts(client_id);
CREATE INDEX idx_social_media_posts_scheduled_date ON public.social_media_posts(scheduled_date);
CREATE INDEX idx_social_media_posts_status ON public.social_media_posts(status);
CREATE INDEX idx_social_media_posts_share_token ON public.social_media_posts(share_token);