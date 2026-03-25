-- Create enum types for churn management
CREATE TYPE public.churn_produto AS ENUM ('saber', 'ter', 'executar', 'potencializar');
CREATE TYPE public.churn_tipo AS ENUM ('churn', 'downsell', 'churn_m0', 'reembolso');
CREATE TYPE public.churn_status AS ENUM ('realizado', 'aviso_previo', 'revertido');

-- Create new churn_records table (using new name to avoid conflicts)
CREATE TABLE public.churn_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  data_solicitacao DATE NOT NULL,
  data_ultimo_pagamento DATE,
  data_finalizacao DATE,
  produto public.churn_produto NOT NULL,
  tipo public.churn_tipo NOT NULL,
  valor NUMERIC NOT NULL CHECK (valor >= 0),
  status public.churn_status NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.churn_records ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins e editores podem gerenciar churn records"
  ON public.churn_records
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar churn records"
  ON public.churn_records
  FOR SELECT
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_churn_records_updated_at
  BEFORE UPDATE ON public.churn_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();