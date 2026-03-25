-- Adicionar campo para vincular lead ao cliente criado
ALTER TABLE public.leads 
ADD COLUMN client_id UUID REFERENCES public.clients(id);

-- Criar índice para melhor performance
CREATE INDEX idx_leads_client_id ON public.leads(client_id);

-- Comentário explicativo
COMMENT ON COLUMN public.leads.client_id IS 'Referência ao cliente criado quando o lead é convertido (status Ganho)';