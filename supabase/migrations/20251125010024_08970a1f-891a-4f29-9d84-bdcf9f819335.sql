-- Add new columns for ad-level data and campaign hierarchy
ALTER TABLE meta_ads_insights
ADD COLUMN IF NOT EXISTS campaign_id text,
ADD COLUMN IF NOT EXISTS campaign_name text,
ADD COLUMN IF NOT EXISTS adset_id text,
ADD COLUMN IF NOT EXISTS adset_name text,
ADD COLUMN IF NOT EXISTS ad_id text,
ADD COLUMN IF NOT EXISTS ad_name text,
ADD COLUMN IF NOT EXISTS date date;

-- Update date to be single date instead of range
ALTER TABLE meta_ads_insights
ALTER COLUMN date_start DROP NOT NULL,
ALTER COLUMN date_stop DROP NOT NULL;

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_meta_ads_insights_date ON meta_ads_insights(date);
CREATE INDEX IF NOT EXISTS idx_meta_ads_insights_ad_id ON meta_ads_insights(ad_id);
CREATE INDEX IF NOT EXISTS idx_meta_ads_insights_campaign_id ON meta_ads_insights(campaign_id);