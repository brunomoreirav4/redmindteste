-- Criar tabela de colunas personalizáveis do CRM de recrutamento
CREATE TABLE public.recruitment_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text NOT NULL DEFAULT '#6366f1',
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar tabela de candidatos
CREATE TABLE public.recruitment_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text,
  phone text,
  position text,
  salary_expectation numeric,
  column_id uuid REFERENCES public.recruitment_columns(id) ON DELETE SET NULL,
  notes text,
  linkedin_url text,
  portfolio_url text,
  drive_url text,
  custom_data jsonb DEFAULT '{}'::jsonb,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar tabela de campos personalizados
CREATE TABLE public.recruitment_custom_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  field_name text NOT NULL,
  field_type text NOT NULL DEFAULT 'text',
  field_options jsonb,
  order_index integer NOT NULL DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar tabela de arquivos
CREATE TABLE public.recruitment_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES public.recruitment_leads(id) ON DELETE CASCADE NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size bigint,
  uploaded_by uuid REFERENCES auth.users(id),
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.recruitment_columns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_custom_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recruitment_files ENABLE ROW LEVEL SECURITY;

-- RLS Policies para recruitment_columns
CREATE POLICY "Admins e coordenadores adm podem gerenciar colunas"
ON public.recruitment_columns
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
);

-- RLS Policies para recruitment_leads
CREATE POLICY "Admins e coordenadores adm podem gerenciar candidatos"
ON public.recruitment_leads
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
);

-- RLS Policies para recruitment_custom_fields
CREATE POLICY "Admins e coordenadores adm podem gerenciar campos personalizados"
ON public.recruitment_custom_fields
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
);

-- RLS Policies para recruitment_files
CREATE POLICY "Admins e coordenadores adm podem gerenciar arquivos"
ON public.recruitment_files
FOR ALL
USING (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
)
WITH CHECK (
  has_role(auth.uid(), 'admin'::app_role) OR 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
  )
);

-- Criar storage bucket para arquivos de recrutamento
INSERT INTO storage.buckets (id, name, public) 
VALUES ('recruitment-files', 'recruitment-files', true);

-- RLS para storage
CREATE POLICY "Admins e coordenadores adm podem ver arquivos"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'recruitment-files' AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
    )
  )
);

CREATE POLICY "Admins e coordenadores adm podem fazer upload"
ON storage.objects
FOR INSERT
WITH CHECK (
  bucket_id = 'recruitment-files' AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
    )
  )
);

CREATE POLICY "Admins e coordenadores adm podem deletar arquivos"
ON storage.objects
FOR DELETE
USING (
  bucket_id = 'recruitment-files' AND (
    has_role(auth.uid(), 'admin'::app_role) OR 
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE user_id = auth.uid() AND cargo = 'coordenador' AND setor = 'administrativo'
    )
  )
);

-- Inserir colunas padrão
INSERT INTO public.recruitment_columns (name, color, order_index) VALUES
  ('Cadastro', '#10b981', 0),
  ('Conexão', '#3b82f6', 1),
  ('Entrevista', '#f59e0b', 2),
  ('Ganho', '#22c55e', 3),
  ('Perdido', '#ef4444', 4);

-- Trigger para atualizar updated_at
CREATE OR REPLACE FUNCTION update_recruitment_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_recruitment_columns_updated_at
  BEFORE UPDATE ON public.recruitment_columns
  FOR EACH ROW
  EXECUTE FUNCTION update_recruitment_updated_at();

CREATE TRIGGER update_recruitment_leads_updated_at
  BEFORE UPDATE ON public.recruitment_leads
  FOR EACH ROW
  EXECUTE FUNCTION update_recruitment_updated_at();

CREATE TRIGGER update_recruitment_custom_fields_updated_at
  BEFORE UPDATE ON public.recruitment_custom_fields
  FOR EACH ROW
  EXECUTE FUNCTION update_recruitment_updated_at();