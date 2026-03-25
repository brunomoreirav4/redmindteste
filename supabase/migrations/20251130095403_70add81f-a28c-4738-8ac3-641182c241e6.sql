-- Adicionar coluna tipo_monetizacao à tabela monetizacao_deals
ALTER TABLE public.monetizacao_deals 
ADD COLUMN tipo_monetizacao text;

-- Adicionar constraint para validar valores permitidos
ALTER TABLE public.monetizacao_deals
ADD CONSTRAINT check_tipo_monetizacao CHECK (tipo_monetizacao IN ('Variável', 'Stack Digital', 'Recorrente', 'One Time'));