-- Limpar dados antigos da tabela de mapeamento
TRUNCATE TABLE monetizacao_deal_columns;

-- Remover constraints antigas
ALTER TABLE monetizacao_deal_columns 
DROP CONSTRAINT IF EXISTS monetizacao_client_columns_client_id_fkey;

ALTER TABLE monetizacao_deal_columns 
DROP CONSTRAINT IF EXISTS monetizacao_client_columns_column_id_fkey;

-- Adicionar constraints corretas
ALTER TABLE monetizacao_deal_columns
ADD CONSTRAINT monetizacao_deal_columns_deal_id_fkey 
FOREIGN KEY (deal_id) REFERENCES monetizacao_deals(id) ON DELETE CASCADE;

ALTER TABLE monetizacao_deal_columns
ADD CONSTRAINT monetizacao_deal_columns_column_id_fkey 
FOREIGN KEY (column_id) REFERENCES monetizacao_columns(id) ON DELETE CASCADE;

-- Mapear todos os deals existentes para a primeira coluna
INSERT INTO monetizacao_deal_columns (deal_id, column_id)
SELECT id, '69acfc32-829e-4dd0-a95b-f77b42a626ed'
FROM monetizacao_deals
ON CONFLICT DO NOTHING;