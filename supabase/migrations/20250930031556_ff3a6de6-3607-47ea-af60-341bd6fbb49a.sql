-- Criar enum para origem do lead
CREATE TYPE public.lead_origin AS ENUM ('Broker', 'Recomendação', 'Indicação', 'Atribuição', 'Outbound', 'Eventos');

-- Criar enum para serviços contratados
CREATE TYPE public.service_type AS ENUM ('Estruturação Estratégica', 'Estruturação Comercial', 'Meta ads', 'Google ads', 'CRM', 'Social Media', 'Criativos', 'Assessoria de Growth');

-- Criar tabela de vendas
CREATE TABLE public.sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_name TEXT NOT NULL,
  cnpj TEXT NOT NULL,
  stakeholder_name TEXT NOT NULL,
  lead_origin lead_origin NOT NULL,
  escopo_value DECIMAL(10,2) NOT NULL,
  fee_value DECIMAL(10,2) NOT NULL,
  total_value DECIMAL(10,2) GENERATED ALWAYS AS (escopo_value + fee_value) STORED,
  contracted_services service_type[] NOT NULL DEFAULT '{}',
  closer_id UUID REFERENCES auth.users(id),
  sdr_id UUID REFERENCES auth.users(id),
  sale_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

-- Criar políticas RLS
CREATE POLICY "Admins e editores podem gerenciar vendas"
ON public.sales
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar vendas"
ON public.sales
FOR SELECT
USING (true);

-- Criar trigger para atualizar updated_at
CREATE TRIGGER update_sales_updated_at
BEFORE UPDATE ON public.sales
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Criar índices para melhor performance
CREATE INDEX idx_sales_sale_date ON public.sales(sale_date);
CREATE INDEX idx_sales_closer_id ON public.sales(closer_id);
CREATE INDEX idx_sales_sdr_id ON public.sales(sdr_id);
CREATE INDEX idx_sales_client_name ON public.sales(client_name);