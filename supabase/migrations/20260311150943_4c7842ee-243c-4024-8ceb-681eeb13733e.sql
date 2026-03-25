
CREATE TABLE public.sales_team_insights (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  data DATE NOT NULL,
  num_ligacoes INTEGER NOT NULL DEFAULT 0,
  tempo_linha_minutos NUMERIC NOT NULL DEFAULT 0,
  leads_conectados_ligacao INTEGER NOT NULL DEFAULT 0,
  leads_conectados_whatsapp INTEGER NOT NULL DEFAULT 0,
  follow_ligacao INTEGER NOT NULL DEFAULT 0,
  follow_whatsapp INTEGER NOT NULL DEFAULT 0,
  reunioes_agendadas INTEGER NOT NULL DEFAULT 0,
  reunioes_realizadas INTEGER NOT NULL DEFAULT 0,
  noshow INTEGER NOT NULL DEFAULT 0,
  vendas INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.sales_team_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view sales_team_insights"
  ON public.sales_team_insights FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert sales_team_insights"
  ON public.sales_team_insights FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Users can update own sales_team_insights"
  ON public.sales_team_insights FOR UPDATE TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can delete own sales_team_insights"
  ON public.sales_team_insights FOR DELETE TO authenticated
  USING (user_id = auth.uid());
