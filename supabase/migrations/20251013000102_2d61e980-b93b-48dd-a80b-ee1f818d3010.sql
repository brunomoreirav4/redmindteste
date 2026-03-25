-- Criar tabela para gerenciar acesso de clientes aos cursos
CREATE TABLE IF NOT EXISTS public.client_course_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  granted_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(client_id, course_id)
);

-- Habilitar RLS
ALTER TABLE public.client_course_access ENABLE ROW LEVEL SECURITY;

-- Políticas de acesso
CREATE POLICY "Admins e editores podem gerenciar acessos de curso"
  ON public.client_course_access
  FOR ALL
  USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'editor'));

CREATE POLICY "Clientes podem ver próprios acessos de curso"
  ON public.client_course_access
  FOR SELECT
  USING (
    has_role(auth.uid(), 'cliente') 
    AND client_id = get_user_client_id(auth.uid())
  );

-- Adicionar trigger para updated_at
CREATE TRIGGER update_client_course_access_updated_at
  BEFORE UPDATE ON public.client_course_access
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();