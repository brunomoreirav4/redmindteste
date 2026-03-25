-- Adicionar campo principais_concorrentes na tabela clients
ALTER TABLE public.clients 
ADD COLUMN principais_concorrentes text;