
-- Criar enum para produtos
CREATE TYPE produto_venda AS ENUM (
  'Assessoria de Growth',
  'Criativos',
  'CRM',
  'Google ads',
  'Landing Page',
  'Meta ads',
  'Social Media',
  'Estruturação Estratégica',
  'Estruturação Comercial'
);

-- Criar enum para forma de pagamento
CREATE TYPE forma_pagamento AS ENUM (
  'A vista',
  'Parcelado',
  'Entrada + Parcela'
);

-- Adicionar campos na tabela sales
ALTER TABLE sales
ADD COLUMN lead_id uuid REFERENCES leads(id) ON DELETE SET NULL,
ADD COLUMN client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
ADD COLUMN valor_venda numeric,
ADD COLUMN produto produto_venda,
ADD COLUMN forma_pagamento forma_pagamento;

-- Criar índice para melhor performance nas queries
CREATE INDEX idx_sales_lead_id ON sales(lead_id);
CREATE INDEX idx_sales_client_id ON sales(client_id);

-- Comentários para documentação
COMMENT ON COLUMN sales.lead_id IS 'Vinculação ao lead que originou a venda';
COMMENT ON COLUMN sales.client_id IS 'Vinculação ao cliente (pode ser NULL se for um novo cliente ainda não cadastrado)';
COMMENT ON COLUMN sales.valor_venda IS 'Valor total da venda';
COMMENT ON COLUMN sales.produto IS 'Produto/serviço vendido';
COMMENT ON COLUMN sales.forma_pagamento IS 'Forma de pagamento escolhida';
