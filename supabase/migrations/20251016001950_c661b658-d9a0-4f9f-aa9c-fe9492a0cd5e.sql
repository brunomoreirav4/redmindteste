-- Funções seguras para checar vínculo de cliente
create or replace function public.get_user_client_id_secure(_user_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select client_id
  from public.client_users
  where user_id = _user_id
  limit 1
$$;

create or replace function public.is_client_user_secure(_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.client_users where user_id = _user_id
  )
$$;

-- Substitui a política para usar as funções seguras
DROP POLICY IF EXISTS "Controle de acesso a cursos v3" ON public.courses;
CREATE POLICY "Controle de acesso a cursos v4"
ON public.courses
FOR SELECT
USING (
  is_active = true AND (
    -- Staff só se NÃO estiver vinculado a cliente
    ((has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
      AND NOT public.is_client_user_secure(auth.uid()))
    OR (
      -- Usuário interno leitor (sem vínculo)
      public.get_user_client_id_secure(auth.uid()) IS NULL AND has_role(auth.uid(), 'leitor'::app_role)
    )
    OR (
      -- Cliente vinculado: somente cursos concedidos
      public.get_user_client_id_secure(auth.uid()) IS NOT NULL AND EXISTS (
        SELECT 1
        FROM public.client_course_access cca
        WHERE cca.course_id = courses.id
          AND cca.client_id = public.get_user_client_id_secure(auth.uid())
      )
    )
  )
);
