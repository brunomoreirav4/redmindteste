-- Restringir acesso à tabela equipe apenas para admins
DROP POLICY IF EXISTS "Todos podem visualizar equipe" ON public.equipe;

CREATE POLICY "Somente admins podem visualizar equipe" 
ON public.equipe 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));