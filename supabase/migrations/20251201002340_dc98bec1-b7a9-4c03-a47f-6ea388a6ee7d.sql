-- Adicionar valores faltantes ao enum produto_tipo
ALTER TYPE produto_tipo ADD VALUE IF NOT EXISTS 'Alavancagem Comercial';
ALTER TYPE produto_tipo ADD VALUE IF NOT EXISTS 'Soluções Comerciais';