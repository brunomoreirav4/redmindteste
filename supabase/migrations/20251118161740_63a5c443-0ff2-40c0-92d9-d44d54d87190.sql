-- Adicionar novos campos ao plano de mídia
ALTER TABLE public.clients
ADD COLUMN investimento_google_ads numeric,
ADD COLUMN investimento_meta_ads numeric,
ADD COLUMN id_google_ads text,
ADD COLUMN traffic_manager_id uuid REFERENCES auth.users(id);

-- Migrar dados existentes de traffic_manager_name para traffic_manager_id se possível
-- (opcional, caso queira tentar fazer match por nome)

-- Remover campo saldo_minimo_meta_ads
ALTER TABLE public.clients
DROP COLUMN saldo_minimo_meta_ads;

-- Comentário explicativo
COMMENT ON COLUMN public.clients.investimento_google_ads IS 'Investimento mensal em Google Ads';
COMMENT ON COLUMN public.clients.investimento_meta_ads IS 'Investimento mensal em Meta Ads';
COMMENT ON COLUMN public.clients.id_google_ads IS 'ID da conta Google Ads';
COMMENT ON COLUMN public.clients.traffic_manager_id IS 'Referência ao usuário gestor de tráfego';