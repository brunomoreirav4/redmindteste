-- Adicionar campos para link do criativo e comentários do cliente
ALTER TABLE public.social_media_posts ADD COLUMN creative_link TEXT;
ALTER TABLE public.social_media_posts ADD COLUMN client_comments TEXT;
ALTER TABLE public.social_media_posts ADD COLUMN client_feedback_at TIMESTAMP WITH TIME ZONE;

-- Criar índices para os novos campos
CREATE INDEX idx_social_media_posts_creative_link ON public.social_media_posts(creative_link);
CREATE INDEX idx_social_media_posts_client_feedback ON public.social_media_posts(client_feedback_at);