-- Criar tabela para insights do Google Ads
CREATE TABLE IF NOT EXISTS public.google_ads_insights (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Identificação da conta e cliente
  account_id text NOT NULL,
  account_name text NOT NULL,
  client_id uuid REFERENCES public.clients(id),
  
  -- Hierarquia de campanha
  campaign_id text,
  campaign_name text,
  ad_group_id text,
  ad_group_name text,
  ad_id text,
  ad_name text,
  
  -- Datas
  date date,
  date_start date,
  date_stop date,
  
  -- Métricas básicas
  impressions integer,
  clicks integer,
  spend numeric,
  
  -- Métricas de conversão
  conversions numeric,
  conversions_value numeric,
  all_conversions numeric,
  all_conversions_value numeric,
  
  -- Métricas calculadas
  ctr numeric,
  cpc numeric,
  cpm numeric,
  cost_per_conversion numeric,
  conversion_rate numeric,
  
  -- Outras métricas
  average_cpc numeric,
  average_cpm numeric,
  
  -- Dados brutos do JSON (para flexibilidade)
  raw_metrics jsonb,
  
  -- Metadados
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_google_ads_insights_client_id ON public.google_ads_insights(client_id);
CREATE INDEX IF NOT EXISTS idx_google_ads_insights_account_id ON public.google_ads_insights(account_id);
CREATE INDEX IF NOT EXISTS idx_google_ads_insights_date ON public.google_ads_insights(date);
CREATE INDEX IF NOT EXISTS idx_google_ads_insights_campaign_id ON public.google_ads_insights(campaign_id);

-- Habilitar RLS
ALTER TABLE public.google_ads_insights ENABLE ROW LEVEL SECURITY;

-- Políticas de RLS
CREATE POLICY "Admins e editores podem gerenciar insights Google Ads"
  ON public.google_ads_insights
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar insights Google Ads"
  ON public.google_ads_insights
  FOR SELECT
  USING (true);