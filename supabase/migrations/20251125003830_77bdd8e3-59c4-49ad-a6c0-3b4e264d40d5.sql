-- Criar tabela para insights do Meta Ads
CREATE TABLE public.meta_ads_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  account_id TEXT NOT NULL,
  account_name TEXT NOT NULL,
  date_start DATE NOT NULL,
  date_stop DATE NOT NULL,
  
  -- Métricas principais
  impressions INTEGER,
  reach INTEGER,
  frequency NUMERIC(10, 6),
  clicks INTEGER,
  unique_clicks INTEGER,
  inline_link_clicks INTEGER,
  spend NUMERIC(10, 2),
  
  -- Métricas calculadas
  cpm NUMERIC(10, 6),
  cpc NUMERIC(10, 6),
  ctr NUMERIC(10, 6),
  inline_link_click_ctr NUMERIC(10, 6),
  cost_per_inline_link_click NUMERIC(10, 6),
  cost_per_unique_click NUMERIC(10, 6),
  
  -- Conversões e resultados
  conversions_messaging INTEGER,
  cost_per_conversion_messaging NUMERIC(10, 2),
  conversions_leads INTEGER,
  cost_per_conversion_leads NUMERIC(10, 2),
  
  -- Dados de e-commerce
  add_to_cart INTEGER,
  checkouts_initiated INTEGER,
  purchases INTEGER,
  roas NUMERIC(10, 2),
  
  -- Dados do cliente (do formulário)
  customer_name TEXT,
  customer_phone TEXT,
  customer_email TEXT,
  
  -- Dados brutos JSON para referência
  raw_actions JSONB,
  raw_cost_per_action JSONB,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Índices para performance
CREATE INDEX idx_meta_ads_insights_client_id ON public.meta_ads_insights(client_id);
CREATE INDEX idx_meta_ads_insights_account_id ON public.meta_ads_insights(account_id);
CREATE INDEX idx_meta_ads_insights_date_range ON public.meta_ads_insights(date_start, date_stop);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_meta_ads_insights_updated_at
  BEFORE UPDATE ON public.meta_ads_insights
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies
ALTER TABLE public.meta_ads_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins e editores podem gerenciar insights Meta Ads"
  ON public.meta_ads_insights
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar insights Meta Ads"
  ON public.meta_ads_insights
  FOR SELECT
  USING (true);