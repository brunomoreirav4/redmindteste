-- Adicionar status ao playbooks para workflow kanban
ALTER TABLE public.playbooks ADD COLUMN status TEXT DEFAULT 'rascunho';

-- Atualizar dados existentes
UPDATE public.playbooks SET status = 'rascunho' WHERE status IS NULL;

-- Adicionar constraint para valores válidos
ALTER TABLE public.playbooks ADD CONSTRAINT playbooks_status_check 
CHECK (status IN ('rascunho', 'em_revisao', 'aprovado', 'publicado', 'arquivado'));

-- Adicionar campos adicionais para workflow
ALTER TABLE public.playbooks ADD COLUMN reviewed_by UUID REFERENCES auth.users(id);
ALTER TABLE public.playbooks ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE public.playbooks ADD COLUMN approved_by UUID REFERENCES auth.users(id);
ALTER TABLE public.playbooks ADD COLUMN approved_at TIMESTAMP WITH TIME ZONE;