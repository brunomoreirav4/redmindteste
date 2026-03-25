ALTER TABLE public.social_media_insights
ADD COLUMN social_network text NOT NULL DEFAULT 'Instagram',
ADD COLUMN youtube_type text;