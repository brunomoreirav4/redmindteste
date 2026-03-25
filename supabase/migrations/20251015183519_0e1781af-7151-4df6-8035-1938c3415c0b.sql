-- Adicionar campo client_id na tabela monetizacao_deals
ALTER TABLE public.monetizacao_deals
ADD COLUMN client_id UUID REFERENCES public.clients(id);

-- Criar índice para performance
CREATE INDEX idx_monetizacao_deals_client_id ON public.monetizacao_deals(client_id);