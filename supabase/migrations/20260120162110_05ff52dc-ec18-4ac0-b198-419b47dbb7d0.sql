-- Create the sales table to persist sales data
CREATE TABLE public.sales (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  lead_id UUID NULL,
  client_id UUID REFERENCES public.clients(id) NULL,
  client_name TEXT NOT NULL,
  cnpj TEXT,
  stakeholder_name TEXT,
  lead_origin TEXT DEFAULT 'Broker',
  sale_type TEXT NOT NULL DEFAULT 'Executar',
  escopo_value NUMERIC DEFAULT 0,
  fee_value NUMERIC DEFAULT 0,
  total_value NUMERIC GENERATED ALWAYS AS (escopo_value + fee_value) STORED,
  valor_venda NUMERIC DEFAULT 0,
  contracted_services TEXT[] DEFAULT '{}',
  produto TEXT[] DEFAULT '{}',
  forma_pagamento TEXT,
  closer_id UUID NULL,
  sdr_id UUID NULL,
  sale_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

-- Create policies for authenticated users
CREATE POLICY "Authenticated users can view all sales" 
ON public.sales 
FOR SELECT 
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can create sales" 
ON public.sales 
FOR INSERT 
TO authenticated
WITH CHECK (true);

CREATE POLICY "Authenticated users can update sales" 
ON public.sales 
FOR UPDATE 
TO authenticated
USING (true);

CREATE POLICY "Authenticated users can delete sales" 
ON public.sales 
FOR DELETE 
TO authenticated
USING (true);

-- Create index for performance
CREATE INDEX idx_sales_sale_date ON public.sales(sale_date);
CREATE INDEX idx_sales_client_id ON public.sales(client_id);
CREATE INDEX idx_sales_lead_id ON public.sales(lead_id);

-- Create trigger for updated_at
CREATE TRIGGER update_sales_updated_at
BEFORE UPDATE ON public.sales
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();