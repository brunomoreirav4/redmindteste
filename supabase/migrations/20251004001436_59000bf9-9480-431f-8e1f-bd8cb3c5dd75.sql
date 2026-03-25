-- Adicionar coluna modulos_contratados na tabela clients
ALTER TABLE public.clients
ADD COLUMN modulos_contratados TEXT[];