-- Verificar e criar role de admin para o usuário bruno.gomes@v4company.com
INSERT INTO public.user_roles (user_id, role)
VALUES ('484ac402-1be3-496f-a7a8-93f4e4aa8ab7', 'admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- Atualizar a política da tabela equipe para permitir que editores também vejam
DROP POLICY IF EXISTS "Admins e editores podem gerenciar equipe" ON public.equipe;
DROP POLICY IF EXISTS "Todos podem visualizar equipe" ON public.equipe;

-- Recriar políticas para equipe
CREATE POLICY "Admins e editores podem gerenciar equipe" 
ON public.equipe 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar equipe" 
ON public.equipe 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role) OR has_role(auth.uid(), 'leitor'::app_role));