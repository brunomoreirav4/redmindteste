-- Criar tabela de deals de monetização
CREATE TABLE public.monetizacao_deals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  data_account_planning DATE,
  data_mao_levantada DATE,
  data_proposta_enviada DATE,
  data_deadline DATE,
  data_ganho DATE,
  data_finalizacao_ot DATE,
  observacoes TEXT,
  produtos TEXT[] DEFAULT '{}',
  fee_value NUMERIC DEFAULT 0,
  ot_value NUMERIC DEFAULT 0,
  variavel_percent NUMERIC DEFAULT 0,
  tipo_pagamento TEXT CHECK (tipo_pagamento IN ('Recorrente', 'OT')),
  closer_id UUID,
  responsavel_id UUID,
  motivo_perda TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.monetizacao_deals ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Todos podem visualizar deals"
  ON public.monetizacao_deals
  FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar deals"
  ON public.monetizacao_deals
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- Trigger para updated_at
CREATE TRIGGER update_monetizacao_deals_updated_at
  BEFORE UPDATE ON public.monetizacao_deals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Atualizar tabela de mapeamento para usar deals
ALTER TABLE public.monetizacao_client_columns RENAME TO monetizacao_deal_columns;
ALTER TABLE public.monetizacao_deal_columns RENAME COLUMN client_id TO deal_id;

-- Atualizar policies da tabela de mapeamento
DROP POLICY IF EXISTS "Todos podem visualizar mapeamento de clientes" ON public.monetizacao_deal_columns;
DROP POLICY IF EXISTS "Admins e editores podem gerenciar mapeamento de clientes" ON public.monetizacao_deal_columns;

CREATE POLICY "Todos podem visualizar mapeamento de deals"
  ON public.monetizacao_deal_columns
  FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar mapeamento de deals"
  ON public.monetizacao_deal_columns
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));