-- Aplicar política RLS para admin poder atualizar profiles (para aprovação)
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

-- Criar nova política que permite admin atualizar qualquer profile e usuários atualizarem próprio perfil
CREATE POLICY "Users can update own profile or admins can update any" 
ON public.profiles 
FOR UPDATE 
USING (
  auth.uid() = user_id OR 
  has_role(auth.uid(), 'admin'::app_role)
);