-- Create unique constraint for Google Ads insights upsert
ALTER TABLE google_ads_insights
ADD CONSTRAINT google_ads_insights_unique_entry 
UNIQUE (account_id, campaign_id, date);