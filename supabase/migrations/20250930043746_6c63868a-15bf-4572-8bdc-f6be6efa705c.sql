-- Criar tabelas para Monetização, Churn e Equipe

-- Tabela de Monetização (Receita e vendas)
CREATE TABLE public.monetizacao (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes DATE NOT NULL,
  receita_total NUMERIC(12,2),
  mrr_ativo NUMERIC(12,2),
  clientes_total INTEGER,
  ticket_medio NUMERIC(12,2),
  nrr NUMERIC(5,2),
  assessoria_valor NUMERIC(12,2),
  stack_digital_valor NUMERIC(12,2),
  onetime_valor NUMERIC(12,2),
  variavel_assessoria_valor NUMERIC(12,2),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de Churn
CREATE TABLE public.churn (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  mes DATE NOT NULL,
  valor_churn NUMERIC(12,2) NOT NULL DEFAULT 0,
  taxa_churn NUMERIC(5,2),
  clientes_churn INTEGER NOT NULL DEFAULT 0,
  assessoria_churn NUMERIC(12,2) DEFAULT 0,
  onetime_churn NUMERIC(12,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de Equipe
CREATE TABLE public.equipe (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL,
  time TEXT NOT NULL, -- Operação, Receita, Adm
  mes DATE NOT NULL,
  salario NUMERIC(10,2),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de Vendas (para página de monetização)
CREATE TABLE public.vendas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cliente TEXT NOT NULL,
  mes DATE NOT NULL,
  produto TEXT NOT NULL,
  tipo TEXT NOT NULL, -- OneTime, Stack Digital, Assessoria, Variável - Assessoria
  valor NUMERIC(12,2) NOT NULL,
  valor_comissao NUMERIC(12,2),
  origem TEXT, -- Lead Broker, Indicação, Recomendação, etc
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.monetizacao ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.churn ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.equipe ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendas ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins e editores podem gerenciar monetização" 
ON public.monetizacao 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar monetização" 
ON public.monetizacao 
FOR SELECT 
USING (true);

CREATE POLICY "Admins e editores podem gerenciar churn" 
ON public.churn 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar churn" 
ON public.churn 
FOR SELECT 
USING (true);

CREATE POLICY "Admins e editores podem gerenciar equipe" 
ON public.equipe 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar equipe" 
ON public.equipe 
FOR SELECT 
USING (true);

CREATE POLICY "Admins e editores podem gerenciar vendas" 
ON public.vendas 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar vendas" 
ON public.vendas 
FOR SELECT 
USING (true);

-- Triggers para updated_at
CREATE TRIGGER update_monetizacao_updated_at
BEFORE UPDATE ON public.monetizacao
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_churn_updated_at
BEFORE UPDATE ON public.churn
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_equipe_updated_at
BEFORE UPDATE ON public.equipe
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_vendas_updated_at
BEFORE UPDATE ON public.vendas
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();