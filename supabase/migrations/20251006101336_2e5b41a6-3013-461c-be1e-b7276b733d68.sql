-- Adicionar campos de data de início e fim do cliente
ALTER TABLE public.clients 
ADD COLUMN client_start_date date,
ADD COLUMN client_end_date date;