-- Adicionar campos faltantes na tabela leads
ALTER TABLE public.leads
ADD COLUMN IF NOT EXISTS bdr text,
ADD COLUMN IF NOT EXISTS origem_evento text;

-- Atualizar comentários para documentar os campos
COMMENT ON COLUMN public.leads.bdr IS 'BDR responsável pelo lead (Outbound e Eventos)';
COMMENT ON COLUMN public.leads.origem_evento IS 'Origem específica para leads de Eventos';