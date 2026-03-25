-- Criar enum para tipo de venda
CREATE TYPE public.sale_type AS ENUM ('Saber', 'Ter', 'Executar', 'Potencializar');

-- Adicionar tipo de venda na tabela sales
ALTER TABLE public.sales 
ADD COLUMN sale_type sale_type NOT NULL DEFAULT 'Saber';

-- Adicionar campos de valor na tabela clients
ALTER TABLE public.clients 
ADD COLUMN fee_value DECIMAL(10,2),
ADD COLUMN escopo_value DECIMAL(10,2);

-- Atualizar o tipo do cliente para usar os novos valores
ALTER TABLE public.clients 
ALTER COLUMN type TYPE text;

-- Comentário: O campo type agora pode ser 'Saber', 'Ter', 'Executar', 'Potencializar'