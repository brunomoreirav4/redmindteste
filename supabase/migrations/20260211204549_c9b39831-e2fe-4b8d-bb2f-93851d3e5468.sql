
-- Create social_media_insights table
CREATE TABLE public.social_media_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Post registration fields (all required)
  post_link TEXT NOT NULL,
  responsible_user_id UUID NOT NULL,
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  post_date DATE NOT NULL,
  post_time TIME NOT NULL,
  objective TEXT NOT NULL CHECK (objective IN ('Seguidores', 'Engajamento', 'Alcance', 'Venda')),
  content_type TEXT NOT NULL CHECK (content_type IN ('Topo', 'Meio', 'Fundo')),
  format TEXT NOT NULL CHECK (format IN ('Carrossel', 'Estático', 'Vídeo')),
  central_theme TEXT NOT NULL,
  
  -- Metrics fields (filled after 8 days)
  followers_count INTEGER,
  comments_count INTEGER,
  saves_count INTEGER,
  shares_count INTEGER,
  
  -- Auto-calculated fields
  useful_engagement INTEGER GENERATED ALWAYS AS (
    COALESCE(comments_count, 0) + COALESCE(saves_count, 0) + COALESCE(shares_count, 0)
  ) STORED,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.social_media_insights ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Authenticated users can view social_media_insights"
  ON public.social_media_insights FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert social_media_insights"
  ON public.social_media_insights FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update social_media_insights"
  ON public.social_media_insights FOR UPDATE
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete social_media_insights"
  ON public.social_media_insights FOR DELETE
  USING (auth.uid() IS NOT NULL);

-- Trigger for updated_at
CREATE TRIGGER update_social_media_insights_updated_at
  BEFORE UPDATE ON public.social_media_insights
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Index for common queries
CREATE INDEX idx_social_media_insights_client_id ON public.social_media_insights(client_id);
CREATE INDEX idx_social_media_insights_post_date ON public.social_media_insights(post_date);
CREATE INDEX idx_social_media_insights_responsible ON public.social_media_insights(responsible_user_id);
