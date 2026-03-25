-- Criar apenas os enum que ainda não existem

-- Criar enum para status dos leads
CREATE TYPE lead_status AS ENUM (
  'Ganho',
  'Lead Perdido',
  'Lead Perdido - SDR',
  'Lead Perdido - SDR - Sem Contato',
  'Proposta Enviada',
  'Reunião Agendada',
  'Tentativa de Contato',
  'NoShow',
  'Conexão'
);

-- Criar enum para tipo de produto
CREATE TYPE produto_tipo AS ENUM ('Assessoria', 'Estruturação Estratégica');

-- Criar enum para modelo de vendas
CREATE TYPE modelo_vendas AS ENUM (
  'Inside Sales',
  'PDV',
  'PDV + Inside',
  'Ecommerce + PDV'
);

-- Criar enum para faturamento
CREATE TYPE faturamento_tipo AS ENUM (
  'Até 50 mil',
  'De 51 mil à 70 mil',
  'De 71 mil à 100 mil',
  'De 101 mil à 200 mil',
  'De 101 mil à 400 mil',
  'De 201 mil à 400 mil',
  'De 401 mil à 1 milhão',
  'De 1 à 4 milhões',
  'Acima de 4 milhões'
);

-- Criar enum para urgência
CREATE TYPE urgencia_tipo AS ENUM (
  'Imediatamente',
  'Em até três meses',
  'Ainda não sei',
  '-'
);

-- Criar tabela de leads
CREATE TABLE public.leads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  origin lead_origin NOT NULL,
  
  -- Campos comuns a todos os tipos
  empresa TEXT NOT NULL,
  nome TEXT NOT NULL,
  status lead_status NOT NULL DEFAULT 'Tentativa de Contato',
  segmento TEXT,
  modelo_vendas modelo_vendas,
  faturamento faturamento_tipo,
  sdr TEXT,
  closer TEXT,
  data_agendamento DATE,
  data_reuniao DATE,
  data_venda DATE,
  valor_venda DECIMAL(10,2),
  recomendacoes INTEGER DEFAULT 0,
  
  -- Campos específicos para lead orgânico
  data_compra DATE, -- Para orgânico
  hora_compra TIME, -- Para orgânico
  valor_lead DECIMAL(10,2), -- Para orgânico
  cidade TEXT, -- Para orgânico
  estado TEXT, -- Para orgânico
  produto produto_tipo, -- Para orgânico
  origem_especifica TEXT, -- Para orgânico (Facebook, Google, etc.)
  faz_anuncio TEXT, -- Para orgânico
  socio app_cargo, -- Para orgânico (usando o enum já existente)
  urgencia urgencia_tipo, -- Para orgânico
  responsavel_compra TEXT, -- Para orgânico
  
  -- Campos específicos para broker
  data_recomendacao DATE, -- Para broker
  canal_origem_recomendacao TEXT, -- Para broker
  
  -- Campos específicos para indicação/anúncio
  data_indicacao DATE, -- Para indicação/anúncio
  indicador TEXT, -- Para indicação/anúncio/broker
  
  -- Campos de auditoria
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_by UUID REFERENCES auth.users(id)
);

-- Habilitar RLS
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

-- Criar políticas RLS
CREATE POLICY "Todos podem visualizar leads" 
ON public.leads 
FOR SELECT 
USING (true);

CREATE POLICY "Admins e editores podem gerenciar leads" 
ON public.leads 
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- Criar trigger para atualizar updated_at
CREATE TRIGGER update_leads_updated_at
BEFORE UPDATE ON public.leads
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Criar índices para melhor performance
CREATE INDEX idx_leads_origin ON public.leads(origin);
CREATE INDEX idx_leads_status ON public.leads(status);
CREATE INDEX idx_leads_created_at ON public.leads(created_at);
CREATE INDEX idx_leads_empresa ON public.leads(empresa);
CREATE INDEX idx_leads_sdr ON public.leads(sdr);
CREATE INDEX idx_leads_closer ON public.leads(closer);