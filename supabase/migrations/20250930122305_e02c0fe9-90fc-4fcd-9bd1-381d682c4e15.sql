-- Atualizar política para permitir que todos os usuários autenticados visualizem a equipe
DROP POLICY IF EXISTS "Todos podem visualizar equipe" ON public.equipe;

CREATE POLICY "Todos podem visualizar equipe" 
ON public.equipe 
FOR SELECT 
USING (true);