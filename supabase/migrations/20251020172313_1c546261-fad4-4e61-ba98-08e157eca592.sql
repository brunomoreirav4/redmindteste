-- Criação das tabelas para o módulo de Trilha de Treinamento e PDI

-- 1. Tabela de Cargos
CREATE TABLE IF NOT EXISTS public.roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 2. Tabela de Níveis de Senioridade
CREATE TABLE IF NOT EXISTS public.seniority_levels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  level_name TEXT NOT NULL,
  description TEXT,
  required_credits INTEGER NOT NULL DEFAULT 0,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 3. Tabela de Configuração de Conteúdo (Pilares)
CREATE TABLE IF NOT EXISTS public.onboarding_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pillar TEXT NOT NULL,
  content_json JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 4. Enum para contexto da trilha
CREATE TYPE public.trilha_context_type AS ENUM ('ONBOARDING', 'PDI_GERAL', 'PE_G', 'GERAL');

-- 5. Enum para tipo de conteúdo
CREATE TYPE public.content_type AS ENUM ('Texto', 'Video', 'Quiz', 'Curso_ID', 'PDI_Item');

-- 6. Tabela Principal da Trilha
CREATE TABLE IF NOT EXISTS public.onboarding_trilha_master (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_number INTEGER NOT NULL,
  step_title TEXT NOT NULL,
  content_type content_type NOT NULL,
  resource_id UUID,
  trilha_context trilha_context_type NOT NULL DEFAULT 'GERAL',
  seniority_level_id UUID REFERENCES public.seniority_levels(id) ON DELETE SET NULL,
  role_id UUID REFERENCES public.roles(id) ON DELETE SET NULL,
  description TEXT,
  credits_value INTEGER DEFAULT 0,
  requires_evidence BOOLEAN DEFAULT false,
  evidence_type TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 7. Tabela de Caminho de PDI por Usuário
CREATE TABLE IF NOT EXISTS public.user_pdi_path (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  role_id UUID NOT NULL REFERENCES public.roles(id) ON DELETE CASCADE,
  current_seniority_level_id UUID REFERENCES public.seniority_levels(id) ON DELETE SET NULL,
  target_seniority_level_id UUID REFERENCES public.seniority_levels(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id)
);

-- 8. Enum para status de passos do PDI
CREATE TYPE public.pdi_step_status AS ENUM ('Pendente', 'Em Progresso', 'Aguardando Validação', 'Concluído', 'Rejeitado');

-- 9. Tabela de Passos do PDI Individual
CREATE TABLE IF NOT EXISTS public.user_pdi_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_pdi_path_id UUID NOT NULL REFERENCES public.user_pdi_path(id) ON DELETE CASCADE,
  trilha_step_id UUID NOT NULL REFERENCES public.onboarding_trilha_master(id) ON DELETE CASCADE,
  status pdi_step_status DEFAULT 'Pendente',
  completion_date TIMESTAMP WITH TIME ZONE,
  evidence_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 10. Tabela de Aprovações de PDI
CREATE TABLE IF NOT EXISTS public.user_pdi_approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_pdi_step_id UUID NOT NULL REFERENCES public.user_pdi_steps(id) ON DELETE CASCADE,
  approver_user_id UUID NOT NULL,
  approval_date TIMESTAMP WITH TIME ZONE DEFAULT now(),
  comments TEXT,
  approved BOOLEAN NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 11. Tabela de Créditos de PDI por Usuário
CREATE TABLE IF NOT EXISTS public.user_pdi_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  seniority_level_id UUID NOT NULL REFERENCES public.seniority_levels(id) ON DELETE CASCADE,
  credits_earned INTEGER NOT NULL DEFAULT 0,
  last_updated TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, seniority_level_id)
);

-- 12. Tabela de Passos de Onboarding (Checklist)
CREATE TABLE IF NOT EXISTS public.onboarding_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  step_title TEXT NOT NULL,
  step_description TEXT,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- 13. Tabela de Progresso de Onboarding por Usuário
CREATE TABLE IF NOT EXISTS public.user_onboarding_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  onboarding_step_id UUID NOT NULL REFERENCES public.onboarding_steps(id) ON DELETE CASCADE,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, onboarding_step_id)
);

-- Triggers para atualizar updated_at
CREATE TRIGGER update_roles_updated_at
  BEFORE UPDATE ON public.roles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_seniority_levels_updated_at
  BEFORE UPDATE ON public.seniority_levels
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_onboarding_config_updated_at
  BEFORE UPDATE ON public.onboarding_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_onboarding_trilha_master_updated_at
  BEFORE UPDATE ON public.onboarding_trilha_master
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_pdi_path_updated_at
  BEFORE UPDATE ON public.user_pdi_path
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_pdi_steps_updated_at
  BEFORE UPDATE ON public.user_pdi_steps
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_onboarding_steps_updated_at
  BEFORE UPDATE ON public.onboarding_steps
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_user_onboarding_progress_updated_at
  BEFORE UPDATE ON public.user_onboarding_progress
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- RLS Policies

-- roles
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos podem visualizar cargos"
  ON public.roles FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar cargos"
  ON public.roles FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- seniority_levels
ALTER TABLE public.seniority_levels ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos podem visualizar níveis de senioridade"
  ON public.seniority_levels FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar níveis de senioridade"
  ON public.seniority_levels FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- onboarding_config
ALTER TABLE public.onboarding_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos podem visualizar configuração de onboarding"
  ON public.onboarding_config FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar configuração de onboarding"
  ON public.onboarding_config FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- onboarding_trilha_master
ALTER TABLE public.onboarding_trilha_master ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos podem visualizar trilha master"
  ON public.onboarding_trilha_master FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar trilha master"
  ON public.onboarding_trilha_master FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- user_pdi_path
ALTER TABLE public.user_pdi_path ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver seu próprio PDI path"
  ON public.user_pdi_path FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Admins e editores podem gerenciar PDI path"
  ON public.user_pdi_path FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- user_pdi_steps
ALTER TABLE public.user_pdi_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver seus próprios passos de PDI"
  ON public.user_pdi_steps FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_pdi_path
      WHERE user_pdi_path.id = user_pdi_steps.user_pdi_path_id
      AND user_pdi_path.user_id = auth.uid()
    )
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'editor'::app_role)
  );

CREATE POLICY "Usuários podem atualizar seus próprios passos de PDI"
  ON public.user_pdi_steps FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.user_pdi_path
      WHERE user_pdi_path.id = user_pdi_steps.user_pdi_path_id
      AND user_pdi_path.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins e editores podem gerenciar passos de PDI"
  ON public.user_pdi_steps FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- user_pdi_approvals
ALTER TABLE public.user_pdi_approvals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver aprovações de seus PDIs"
  ON public.user_pdi_approvals FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_pdi_steps ups
      JOIN public.user_pdi_path upp ON upp.id = ups.user_pdi_path_id
      WHERE ups.id = user_pdi_approvals.user_pdi_step_id
      AND upp.user_id = auth.uid()
    )
    OR has_role(auth.uid(), 'admin'::app_role)
    OR has_role(auth.uid(), 'editor'::app_role)
  );

CREATE POLICY "Admins e editores podem gerenciar aprovações"
  ON public.user_pdi_approvals FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- user_pdi_credits
ALTER TABLE public.user_pdi_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver seus próprios créditos"
  ON public.user_pdi_credits FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Admins e editores podem gerenciar créditos"
  ON public.user_pdi_credits FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- onboarding_steps
ALTER TABLE public.onboarding_steps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Todos podem visualizar passos de onboarding"
  ON public.onboarding_steps FOR SELECT
  USING (true);

CREATE POLICY "Admins e editores podem gerenciar passos de onboarding"
  ON public.onboarding_steps FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- user_onboarding_progress
ALTER TABLE public.user_onboarding_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários podem ver seu próprio progresso de onboarding"
  ON public.user_onboarding_progress FOR SELECT
  USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Usuários podem atualizar seu próprio progresso de onboarding"
  ON public.user_onboarding_progress FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins e editores podem gerenciar progresso de onboarding"
  ON public.user_onboarding_progress FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));