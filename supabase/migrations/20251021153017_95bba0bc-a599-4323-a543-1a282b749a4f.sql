-- Adicionar campo de senioridade separado do nível na tabela profiles
ALTER TABLE public.profiles 
ADD COLUMN seniority TEXT CHECK (seniority IN ('trainee', 'junior', 'pleno', 'senior', 'especialista'));

-- Renomear a coluna current_seniority_level_id para current_level_id para maior clareza
ALTER TABLE public.profiles 
RENAME COLUMN current_seniority_level_id TO current_level_id;

-- Atualizar a tabela seniority_levels para refletir que ela armazena níveis (L1, L2, L3, L4)
COMMENT ON TABLE public.seniority_levels IS 'Armazena os níveis (L1, L2, L3, L4) dentro de cada senioridade';