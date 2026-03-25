-- Adicionar campo de aprovação na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN approved BOOLEAN DEFAULT false,
ADD COLUMN approved_by UUID REFERENCES auth.users(id),
ADD COLUMN approved_at TIMESTAMP WITH TIME ZONE;

-- Atualizar todos os usuários existentes como aprovados
UPDATE public.profiles SET approved = true, approved_at = now();

-- Adicionar comentários para documentar os campos
COMMENT ON COLUMN public.profiles.approved IS 'Indica se o usuário foi aprovado por um administrador';
COMMENT ON COLUMN public.profiles.approved_by IS 'ID do administrador que aprovou o usuário';
COMMENT ON COLUMN public.profiles.approved_at IS 'Data e hora da aprovação do usuário';