-- Atualizar políticas RLS para cursos com base no client_course_access

-- Remover política antiga de visualização de cursos
DROP POLICY IF EXISTS "Todos podem visualizar cursos ativos" ON public.courses;

-- Nova política: usuários não-clientes veem cursos ativos, clientes veem apenas autorizados
CREATE POLICY "Usuários veem cursos ativos ou autorizados"
ON public.courses
FOR SELECT
USING (
  is_active = true AND (
    -- Clientes veem apenas cursos com acesso concedido
    (is_client_user(auth.uid()) AND EXISTS (
      SELECT 1 FROM public.client_course_access cca
      WHERE cca.course_id = courses.id
        AND cca.client_id = get_user_client_id(auth.uid())
    ))
    -- Não-clientes veem todos os cursos ativos
    OR NOT is_client_user(auth.uid())
  )
);

-- Atualizar política de módulos para respeitar acesso do cliente
DROP POLICY IF EXISTS "Todos podem visualizar módulos de cursos ativos" ON public.course_modules;

CREATE POLICY "Usuários veem módulos de cursos autorizados"
ON public.course_modules
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.courses c
    WHERE c.id = course_modules.course_id
      AND c.is_active = true
      AND (
        -- Clientes veem apenas módulos de cursos autorizados
        (is_client_user(auth.uid()) AND EXISTS (
          SELECT 1 FROM public.client_course_access cca
          WHERE cca.course_id = c.id
            AND cca.client_id = get_user_client_id(auth.uid())
        ))
        -- Não-clientes veem todos os módulos de cursos ativos
        OR NOT is_client_user(auth.uid())
      )
  )
);

-- Atualizar política de aulas para respeitar acesso do cliente
DROP POLICY IF EXISTS "Todos podem visualizar aulas de cursos ativos" ON public.lessons;

CREATE POLICY "Usuários veem aulas de cursos autorizados"
ON public.lessons
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.course_modules cm
    JOIN public.courses c ON c.id = cm.course_id
    WHERE cm.id = lessons.module_id
      AND c.is_active = true
      AND (
        -- Clientes veem apenas aulas de cursos autorizados
        (is_client_user(auth.uid()) AND EXISTS (
          SELECT 1 FROM public.client_course_access cca
          WHERE cca.course_id = c.id
            AND cca.client_id = get_user_client_id(auth.uid())
        ))
        -- Não-clientes veem todas as aulas de cursos ativos
        OR NOT is_client_user(auth.uid())
      )
  )
);

-- Atualizar política de arquivos de aulas
DROP POLICY IF EXISTS "Todos podem visualizar arquivos de aulas" ON public.lesson_files;

CREATE POLICY "Usuários veem arquivos de cursos autorizados"
ON public.lesson_files
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.lessons l
    JOIN public.course_modules cm ON cm.id = l.module_id
    JOIN public.courses c ON c.id = cm.course_id
    WHERE l.id = lesson_files.lesson_id
      AND c.is_active = true
      AND (
        -- Clientes veem apenas arquivos de cursos autorizados
        (is_client_user(auth.uid()) AND EXISTS (
          SELECT 1 FROM public.client_course_access cca
          WHERE cca.course_id = c.id
            AND cca.client_id = get_user_client_id(auth.uid())
        ))
        -- Não-clientes veem todos os arquivos de cursos ativos
        OR NOT is_client_user(auth.uid())
      )
  )
);