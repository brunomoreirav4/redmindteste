-- Adicionar coluna status à tabela monetizacao_deals
ALTER TABLE public.monetizacao_deals 
ADD COLUMN status text;

-- Popular status inicial baseado no mapeamento atual com a coluna
UPDATE public.monetizacao_deals md
SET status = (
  SELECT mc.title 
  FROM public.monetizacao_deal_columns mdc
  JOIN public.monetizacao_columns mc ON mc.id = mdc.column_id
  WHERE mdc.deal_id = md.id
  LIMIT 1
);

-- Definir status padrão como primeira coluna para deals sem mapeamento
UPDATE public.monetizacao_deals
SET status = (SELECT title FROM public.monetizacao_columns ORDER BY order_index ASC LIMIT 1)
WHERE status IS NULL;