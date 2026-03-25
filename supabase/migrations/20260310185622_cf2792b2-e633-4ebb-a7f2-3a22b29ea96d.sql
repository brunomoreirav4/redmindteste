ALTER TABLE public.social_media_insights DROP COLUMN IF EXISTS useful_engagement;
ALTER TABLE public.social_media_insights ADD COLUMN useful_engagement numeric DEFAULT 0;