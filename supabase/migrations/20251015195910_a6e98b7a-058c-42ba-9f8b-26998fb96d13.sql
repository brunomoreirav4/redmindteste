-- Adicionar campo step à tabela monetizacao_deals
ALTER TABLE monetizacao_deals 
ADD COLUMN step text CHECK (step IN ('Saber', 'Ter', 'Executar', 'Potencializar'));