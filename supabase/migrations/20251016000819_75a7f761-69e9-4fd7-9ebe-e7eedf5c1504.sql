-- Atualiza política para garantir que usuários vinculados a um cliente vejam apenas cursos concedidos
DROP POLICY IF EXISTS "Controle de acesso a cursos" ON public.courses;

CREATE POLICY "Controle de acesso a cursos v2"
ON public.courses
FOR SELECT
USING (
  is_active = true AND (
    -- Staff
    has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'editor'::app_role)
    OR (
      -- Usuário interno (sem vínculo com cliente) com papel leitor
      get_user_client_id(auth.uid()) IS NULL AND has_role(auth.uid(), 'leitor'::app_role)
    )
    OR (
      -- Cliente vinculado: somente cursos explicitamente concedidos
      get_user_client_id(auth.uid()) IS NOT NULL AND EXISTS (
        SELECT 1
        FROM public.client_course_access cca
        WHERE cca.course_id = courses.id
          AND cca.client_id = get_user_client_id(auth.uid())
      )
    )
  )
);