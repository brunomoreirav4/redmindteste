ALTER TABLE public.monetizacao_deals
  ADD COLUMN IF NOT EXISTS data_proposta_enviada date,
  ADD COLUMN IF NOT EXISTS data_finalizacao_ot date,
  ADD COLUMN IF NOT EXISTS motivo_perda text;