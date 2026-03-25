-- Remover política antiga de cursos
DROP POLICY IF EXISTS "Usuários veem cursos ativos ou autorizados" ON public.courses;

-- Criar nova política mais restritiva para clientes
-- Admins e editores veem todos os cursos ativos
-- Clientes veem APENAS cursos para os quais têm acesso explícito concedido
CREATE POLICY "Controle de acesso a cursos"
ON public.courses
FOR SELECT
USING (
  is_active = true AND (
    -- Se for admin ou editor, pode ver todos os cursos ativos
    (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
    OR
    -- Se for leitor (nem admin, nem editor, nem cliente), pode ver todos os cursos ativos
    (NOT is_client_user(auth.uid()) AND has_role(auth.uid(), 'leitor'::app_role))
    OR
    -- Se for cliente, só pode ver cursos que têm acesso explícito
    (is_client_user(auth.uid()) AND EXISTS (
      SELECT 1
      FROM public.client_course_access cca
      WHERE cca.course_id = courses.id
        AND cca.client_id = get_user_client_id(auth.uid())
    ))
  )
);