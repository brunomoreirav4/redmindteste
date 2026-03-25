export interface GoogleAdsInsight {
  id: string;
  client_id: string | null;
  account_id: string | null;
  account_name: string | null;
  campaign_id: string | null;
  campaign_name: string | null;
  ad_group_id: string | null;
  ad_group_name: string | null;
  ad_id: string | null;
  ad_name: string | null;
  date: string | null;
  impressions: number | null;
  clicks: number | null;
  spend: number | null;
  conversions: number | null;
  cost_per_conversion: number | null;
  ctr: number | null;
  cpc: number | null;
  created_at: string | null;
}

export interface GoogleAdsInsightWithClient extends GoogleAdsInsight {
  client_name?: string;
}

export interface GoogleAdsFilters {
  startDate?: string;
  endDate?: string;
  client_id?: string;
  account_id?: string;
  campaign_name?: string;
  ad_group_name?: string;
  ad_name?: string;
}
