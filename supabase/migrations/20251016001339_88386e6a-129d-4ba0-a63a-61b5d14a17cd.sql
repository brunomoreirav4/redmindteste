-- Reforça a RLS para impedir que usuários vinculados a cliente vejam todos os cursos mesmo que tenham papel de editor/admin
-- Remove políticas antigas se existirem
DROP POLICY IF EXISTS "Controle de acesso a cursos v2" ON public.courses;
DROP POLICY IF EXISTS "Controle de acesso a cursos" ON public.courses;

-- Nova política v3
CREATE POLICY "Controle de acesso a cursos v3"
ON public.courses
FOR SELECT
USING (
  is_active = true AND (
    -- Staff (admin/editor) somente se NÃO for usuário vinculado a cliente
    ( (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
      AND NOT is_client_user(auth.uid()) )
    OR (
      -- Usuário interno leitor (sem vínculo de cliente)
      get_user_client_id(auth.uid()) IS NULL AND has_role(auth.uid(), 'leitor'::app_role)
    )
    OR (
      -- Cliente vinculado: apenas cursos explicitamente concedidos
      get_user_client_id(auth.uid()) IS NOT NULL AND EXISTS (
        SELECT 1
        FROM public.client_course_access cca
        WHERE cca.course_id = courses.id
          AND cca.client_id = get_user_client_id(auth.uid())
      )
    )
  )
);
