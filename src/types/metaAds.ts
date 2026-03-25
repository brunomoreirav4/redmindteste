export interface MetaAdsInsight {
  id: string;
  client_id: string | null;
  account_id: string;
  account_name: string;
  date_start: string;
  date_stop: string;
  date: string | null; // Single date for daily breakdown
  
  // Campaign hierarchy
  campaign_id: string | null;
  campaign_name: string | null;
  adset_id: string | null;
  adset_name: string | null;
  ad_id: string | null;
  ad_name: string | null;
  
  // Métricas principais
  impressions: number | null;
  reach: number | null;
  frequency: number | null;
  clicks: number | null;
  unique_clicks: number | null;
  inline_link_clicks: number | null;
  spend: number | null;
  
  // Métricas calculadas
  cpm: number | null;
  cpc: number | null;
  ctr: number | null;
  inline_link_click_ctr: number | null;
  cost_per_inline_link_click: number | null;
  cost_per_unique_click: number | null;
  
  // Conversões - Leads
  conversions_leads: number | null;
  cost_per_conversion_leads: number | null;
  
  // Conversões - Mensagens (separate from leads)
  conversions_messaging: number | null;
  cost_per_conversion_messaging: number | null;
  
  // E-commerce
  add_to_cart: number | null;
  checkouts_initiated: number | null;
  purchases: number | null;
  roas: number | null;
  
  // Dados do cliente
  customer_name: string | null;
  customer_phone: string | null;
  customer_email: string | null;
  
  // Dados brutos
  raw_actions: any;
  raw_cost_per_action: any;
  
  created_at: string;
  updated_at: string;
}

export interface MetaAdsInsightWithClient extends MetaAdsInsight {
  client_name?: string;
}

export interface MetaAdsFilters {
  startDate?: string;
  endDate?: string;
  client_id?: string;
  account_id?: string;
}
