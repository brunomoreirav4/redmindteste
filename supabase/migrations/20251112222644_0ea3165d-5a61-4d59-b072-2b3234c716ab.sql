-- Adicionar campo de saldo mínimo Meta Ads
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS saldo_minimo_meta_ads numeric;