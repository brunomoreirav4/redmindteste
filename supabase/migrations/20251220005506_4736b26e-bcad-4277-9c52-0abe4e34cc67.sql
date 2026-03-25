-- =====================================================
-- SISTEMA DE GESTÃO DE PDI v2.0 - PARTE 1: Base
-- =====================================================

-- Enum para roles de usuário
DO $$ BEGIN
  CREATE TYPE app_role AS ENUM ('admin', 'coordenador', 'colaborador');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- TABELA: User Roles (CRIAR PRIMEIRO)
-- =====================================================
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role)
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Função security definer para verificar roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

CREATE POLICY "Usuários veem próprias roles" ON user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid());

CREATE POLICY "Admins gerenciam roles" ON user_roles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Pilares
-- =====================================================
CREATE TABLE IF NOT EXISTS pilares (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  descricao TEXT,
  icone TEXT,
  ordem INT NOT NULL DEFAULT 0,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE pilares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Pilares visíveis para autenticados" ON pilares
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar pilares" ON pilares
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Cargos
-- =====================================================
CREATE TABLE IF NOT EXISTS cargos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  senioridade_minima TEXT DEFAULT 'junior' CHECK (senioridade_minima IN ('junior', 'pleno', 'senior', 'especialista')),
  formato_okr TEXT DEFAULT 'categorias' CHECK (formato_okr IN ('categorias', 'lista', 'key_results')),
  modo_cumulatividade TEXT DEFAULT 'implicito' CHECK (modo_cumulatividade IN ('explicito', 'implicito', 'nenhum')),
  tem_trilhas BOOLEAN DEFAULT FALSE,
  tem_matriz_desenvolvimento BOOLEAN DEFAULT FALSE,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE cargos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Cargos visíveis para autenticados" ON cargos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar cargos" ON cargos
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Níveis
-- =====================================================
CREATE TABLE IF NOT EXISTS niveis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cargo_id UUID REFERENCES cargos(id) ON DELETE CASCADE,
  senioridade TEXT NOT NULL CHECK (senioridade IN ('junior', 'pleno', 'senior', 'especialista')),
  level INT NOT NULL CHECK (level BETWEEN 1 AND 4),
  ordem INT NOT NULL,
  percentual_minimo_progressao INT DEFAULT 80,
  descricao TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cargo_id, senioridade, level)
);

ALTER TABLE niveis ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Níveis visíveis para autenticados" ON niveis
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar níveis" ON niveis
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Descrições por Senioridade
-- =====================================================
CREATE TABLE IF NOT EXISTS descricoes_senioridade (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cargo_id UUID REFERENCES cargos(id) ON DELETE CASCADE,
  senioridade TEXT NOT NULL CHECK (senioridade IN ('junior', 'pleno', 'senior', 'especialista')),
  descricao TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cargo_id, senioridade)
);

ALTER TABLE descricoes_senioridade ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Descrições visíveis para autenticados" ON descricoes_senioridade
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar descrições" ON descricoes_senioridade
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Trilhas
-- =====================================================
CREATE TABLE IF NOT EXISTS trilhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cargo_id UUID REFERENCES cargos(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  descricao TEXT,
  eh_obrigatoria BOOLEAN DEFAULT FALSE,
  ordem INT DEFAULT 0,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE trilhas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Trilhas visíveis para autenticados" ON trilhas
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar trilhas" ON trilhas
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Competências
-- =====================================================
CREATE TABLE IF NOT EXISTS competencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cargo_id UUID REFERENCES cargos(id) ON DELETE CASCADE,
  pilar_id UUID REFERENCES pilares(id) ON DELETE CASCADE,
  nivel_id UUID REFERENCES niveis(id) ON DELETE CASCADE,
  trilha_id UUID REFERENCES trilhas(id) ON DELETE SET NULL,
  numero INT,
  descricao TEXT NOT NULL,
  eh_cumulativo BOOLEAN DEFAULT TRUE,
  requer_evidencia BOOLEAN DEFAULT TRUE,
  tipo_evidencia TEXT DEFAULT 'arquivo_ou_link',
  peso INT DEFAULT 1,
  tags TEXT[],
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE competencias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Competências visíveis para autenticados" ON competencias
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar competências" ON competencias
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Critérios Habilitadores
-- =====================================================
CREATE TABLE IF NOT EXISTS criterios_habilitadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nivel_id UUID REFERENCES niveis(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  descricao TEXT,
  tipo_validacao TEXT NOT NULL CHECK (tipo_validacao IN ('manual', 'tempo', 'percentual', 'numerico')),
  config_validacao JSONB DEFAULT '{}',
  eh_bloqueante BOOLEAN DEFAULT TRUE,
  ordem INT DEFAULT 0,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE criterios_habilitadores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Critérios visíveis para autenticados" ON criterios_habilitadores
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar critérios" ON criterios_habilitadores
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Objetivos
-- =====================================================
CREATE TABLE IF NOT EXISTS objetivos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nivel_id UUID REFERENCES niveis(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('primario', 'secundario')),
  descricao TEXT NOT NULL,
  prazo_padrao TEXT,
  metricas JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE objetivos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Objetivos visíveis para autenticados" ON objetivos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar objetivos" ON objetivos
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Categorias de OKR
-- =====================================================
CREATE TABLE IF NOT EXISTS okr_categorias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  ordem INT DEFAULT 0,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE okr_categorias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "OKR categorias visíveis para autenticados" ON okr_categorias
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar OKR categorias" ON okr_categorias
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: OKRs
-- =====================================================
CREATE TABLE IF NOT EXISTS okrs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nivel_id UUID REFERENCES niveis(id) ON DELETE CASCADE,
  categoria_id UUID REFERENCES okr_categorias(id) ON DELETE SET NULL,
  codigo TEXT,
  numero INT,
  descricao TEXT NOT NULL,
  operador TEXT,
  valor_meta DECIMAL,
  unidade TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE okrs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "OKRs visíveis para autenticados" ON okrs
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar OKRs" ON okrs
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Elementos da Matriz de Desenvolvimento
-- =====================================================
CREATE TABLE IF NOT EXISTS matriz_elementos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cargo_id UUID REFERENCES cargos(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  ordem INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(cargo_id, nome)
);

ALTER TABLE matriz_elementos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Matriz elementos visíveis para autenticados" ON matriz_elementos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar matriz elementos" ON matriz_elementos
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Valores da Matriz
-- =====================================================
CREATE TABLE IF NOT EXISTS matriz_valores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  elemento_id UUID REFERENCES matriz_elementos(id) ON DELETE CASCADE,
  nivel_id UUID REFERENCES niveis(id) ON DELETE CASCADE,
  valor TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(elemento_id, nivel_id)
);

ALTER TABLE matriz_valores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Matriz valores visíveis para autenticados" ON matriz_valores
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar matriz valores" ON matriz_valores
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Tipos de Crédito
-- =====================================================
CREATE TABLE IF NOT EXISTS credito_tipos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  descricao TEXT,
  pontos INT NOT NULL,
  requer_aprovacao BOOLEAN DEFAULT TRUE,
  frequencia_maxima INT,
  frequencia_periodo TEXT DEFAULT 'trimestre',
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE credito_tipos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Crédito tipos visíveis para autenticados" ON credito_tipos
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar crédito tipos" ON credito_tipos
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Meta de Créditos por Nível
-- =====================================================
CREATE TABLE IF NOT EXISTS credito_metas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nivel_id UUID REFERENCES niveis(id) ON DELETE CASCADE,
  pontos_necessarios INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(nivel_id)
);

ALTER TABLE credito_metas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Crédito metas visíveis para autenticados" ON credito_metas
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins podem gerenciar crédito metas" ON credito_metas
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Perfis de Usuário (PDI)
-- =====================================================
CREATE TABLE IF NOT EXISTS pdi_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL,
  avatar_url TEXT,
  cargo_id UUID REFERENCES cargos(id),
  nivel_atual_id UUID REFERENCES niveis(id),
  coordenador_id UUID,
  data_admissao DATE,
  status TEXT DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'ferias')),
  presenca_monitorias DECIMAL DEFAULT 0,
  mrr DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Adicionar foreign key do coordenador após criar a tabela
ALTER TABLE pdi_profiles ADD CONSTRAINT pdi_profiles_coordenador_fk 
  FOREIGN KEY (coordenador_id) REFERENCES pdi_profiles(id) ON DELETE SET NULL;

ALTER TABLE pdi_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprio perfil" ON pdi_profiles
  FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY "Coordenadores veem liderados" ON pdi_profiles
  FOR SELECT TO authenticated USING (coordenador_id = auth.uid());

CREATE POLICY "Admins veem todos perfis" ON pdi_profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Usuários atualizam próprio perfil" ON pdi_profiles
  FOR UPDATE TO authenticated USING (id = auth.uid());

CREATE POLICY "Admins gerenciam todos perfis" ON pdi_profiles
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Trilhas ativas do usuário
-- =====================================================
CREATE TABLE IF NOT EXISTS usuario_trilhas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  trilha_id UUID REFERENCES trilhas(id) ON DELETE CASCADE,
  ativo BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(usuario_id, trilha_id)
);

ALTER TABLE usuario_trilhas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprias trilhas" ON usuario_trilhas
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Admins gerenciam trilhas usuários" ON usuario_trilhas
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Progresso das Competências
-- =====================================================
CREATE TABLE IF NOT EXISTS progresso_competencias (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  competencia_id UUID REFERENCES competencias(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'solicitado', 'aprovado', 'reprovado', 'devolvido')),
  descricao_evidencia TEXT,
  evidencia_url TEXT,
  evidencia_tipo TEXT,
  data_conclusao DATE,
  data_solicitacao TIMESTAMPTZ,
  data_resposta TIMESTAMPTZ,
  aprovado_por UUID REFERENCES pdi_profiles(id),
  feedback TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(usuario_id, competencia_id)
);

ALTER TABLE progresso_competencias ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprio progresso" ON progresso_competencias
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Usuários atualizam próprio progresso" ON progresso_competencias
  FOR UPDATE TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Usuários inserem próprio progresso" ON progresso_competencias
  FOR INSERT TO authenticated WITH CHECK (usuario_id = auth.uid());

CREATE POLICY "Coordenadores veem progresso liderados" ON progresso_competencias
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = progresso_competencias.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Coordenadores atualizam progresso liderados" ON progresso_competencias
  FOR UPDATE TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = progresso_competencias.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todo progresso" ON progresso_competencias
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Status dos Critérios Habilitadores por Usuário
-- =====================================================
CREATE TABLE IF NOT EXISTS usuario_criterios_habilitadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  criterio_id UUID REFERENCES criterios_habilitadores(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'atendido', 'nao_atendido')),
  valor_atual DECIMAL,
  validado_por UUID REFERENCES pdi_profiles(id),
  data_atendimento TIMESTAMPTZ,
  observacao TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(usuario_id, criterio_id)
);

ALTER TABLE usuario_criterios_habilitadores ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprios critérios" ON usuario_criterios_habilitadores
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Coordenadores gerenciam critérios liderados" ON usuario_criterios_habilitadores
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = usuario_criterios_habilitadores.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todos critérios" ON usuario_criterios_habilitadores
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Progresso dos OKRs
-- =====================================================
CREATE TABLE IF NOT EXISTS progresso_okrs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  okr_id UUID REFERENCES okrs(id) ON DELETE CASCADE,
  valor_atual DECIMAL,
  descricao_progresso TEXT,
  status TEXT DEFAULT 'nao_iniciado' CHECK (status IN ('nao_iniciado', 'em_progresso', 'atingido', 'nao_atingido')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(usuario_id, okr_id)
);

ALTER TABLE progresso_okrs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprios OKRs" ON progresso_okrs
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Usuários atualizam próprios OKRs" ON progresso_okrs
  FOR ALL TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Coordenadores veem OKRs liderados" ON progresso_okrs
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = progresso_okrs.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todos OKRs" ON progresso_okrs
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Créditos dos Colaboradores
-- =====================================================
CREATE TABLE IF NOT EXISTS creditos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  tipo_id UUID REFERENCES credito_tipos(id) ON DELETE CASCADE,
  descricao TEXT,
  evidencia_url TEXT,
  data_atividade DATE,
  pontos INT NOT NULL,
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'aprovado', 'reprovado')),
  aprovado_por UUID REFERENCES pdi_profiles(id),
  feedback TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE creditos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprios créditos" ON creditos
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Usuários inserem próprios créditos" ON creditos
  FOR INSERT TO authenticated WITH CHECK (usuario_id = auth.uid());

CREATE POLICY "Coordenadores gerenciam créditos liderados" ON creditos
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = creditos.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todos créditos" ON creditos
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Avaliações Trimestrais
-- =====================================================
CREATE TABLE IF NOT EXISTS avaliacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  avaliador_id UUID REFERENCES pdi_profiles(id),
  trimestre TEXT NOT NULL,
  nivel_no_momento_id UUID REFERENCES niveis(id),
  percentual_competencias DECIMAL,
  percentual_okrs DECIMAL,
  total_creditos INT,
  criterios_habilitadores_ok BOOLEAN DEFAULT FALSE,
  feedback_geral TEXT,
  pontos_fortes TEXT,
  pontos_melhoria TEXT,
  decisao TEXT CHECK (decisao IN ('promover', 'manter', 'plano_acao')),
  novo_nivel_id UUID REFERENCES niveis(id),
  status TEXT DEFAULT 'pendente' CHECK (status IN ('pendente', 'concluida')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(usuario_id, trimestre)
);

ALTER TABLE avaliacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprias avaliações" ON avaliacoes
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Coordenadores gerenciam avaliações liderados" ON avaliacoes
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = avaliacoes.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todas avaliações" ON avaliacoes
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Planos de Ação
-- =====================================================
CREATE TABLE IF NOT EXISTS planos_acao (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  avaliacao_id UUID REFERENCES avaliacoes(id) ON DELETE CASCADE,
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  descricao TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE planos_acao ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprios planos" ON planos_acao
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Coordenadores gerenciam planos liderados" ON planos_acao
  FOR ALL TO authenticated USING (
    EXISTS (SELECT 1 FROM pdi_profiles WHERE id = planos_acao.usuario_id AND coordenador_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todos planos" ON planos_acao
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Itens do Plano de Ação
-- =====================================================
CREATE TABLE IF NOT EXISTS plano_acao_itens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plano_id UUID REFERENCES planos_acao(id) ON DELETE CASCADE,
  tipo TEXT DEFAULT 'competencia' CHECK (tipo IN ('competencia', 'criterio', 'okr', 'outro')),
  referencia_id UUID,
  descricao TEXT NOT NULL,
  prazo DATE,
  concluido BOOLEAN DEFAULT FALSE,
  data_conclusao DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE plano_acao_itens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Itens visíveis via plano" ON plano_acao_itens
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM planos_acao WHERE id = plano_acao_itens.plano_id AND usuario_id = auth.uid())
  );

CREATE POLICY "Admins gerenciam todos itens" ON plano_acao_itens
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Histórico de Movimentações
-- =====================================================
CREATE TABLE IF NOT EXISTS historico_movimentacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL CHECK (tipo IN ('promocao', 'transferencia_cargo', 'admissao', 'ajuste_nivel')),
  nivel_anterior_id UUID REFERENCES niveis(id),
  nivel_novo_id UUID REFERENCES niveis(id),
  cargo_anterior_id UUID REFERENCES cargos(id),
  cargo_novo_id UUID REFERENCES cargos(id),
  motivo TEXT,
  realizado_por UUID REFERENCES pdi_profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE historico_movimentacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprio histórico" ON historico_movimentacoes
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Admins gerenciam histórico" ON historico_movimentacoes
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Notificações
-- =====================================================
CREATE TABLE IF NOT EXISTS pdi_notificacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID REFERENCES pdi_profiles(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  mensagem TEXT,
  link TEXT,
  lida BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE pdi_notificacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem próprias notificações" ON pdi_notificacoes
  FOR SELECT TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Usuários atualizam próprias notificações" ON pdi_notificacoes
  FOR UPDATE TO authenticated USING (usuario_id = auth.uid());

CREATE POLICY "Admins gerenciam notificações" ON pdi_notificacoes
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- TABELA: Configurações do Sistema
-- =====================================================
CREATE TABLE IF NOT EXISTS pdi_configuracoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave TEXT UNIQUE NOT NULL,
  valor JSONB NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE pdi_configuracoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Configurações visíveis para autenticados" ON pdi_configuracoes
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "Admins gerenciam configurações" ON pdi_configuracoes
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- =====================================================
-- FUNÇÃO: Verificar elegibilidade para promoção
-- =====================================================
CREATE OR REPLACE FUNCTION verificar_elegibilidade_promocao(p_usuario_id UUID)
RETURNS TABLE (
  elegivel BOOLEAN,
  percentual_competencias DECIMAL,
  percentual_minimo INT,
  criterios_ok BOOLEAN,
  criterios_pendentes TEXT[]
) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_nivel_id UUID;
  v_cargo_id UUID;
  v_percentual_minimo INT;
  v_percentual_atual DECIMAL;
  v_criterios_pendentes TEXT[];
  v_criterios_ok BOOLEAN;
BEGIN
  SELECT nivel_atual_id, cargo_id INTO v_nivel_id, v_cargo_id
  FROM pdi_profiles WHERE id = p_usuario_id;

  SELECT percentual_minimo_progressao INTO v_percentual_minimo
  FROM niveis WHERE id = v_nivel_id;

  SELECT ROUND(
    COUNT(*) FILTER (WHERE pc.status = 'aprovado')::DECIMAL /
    NULLIF(COUNT(*), 0) * 100, 2
  ) INTO v_percentual_atual
  FROM competencias c
  LEFT JOIN progresso_competencias pc ON pc.competencia_id = c.id AND pc.usuario_id = p_usuario_id
  WHERE c.cargo_id = v_cargo_id
  AND c.nivel_id IN (SELECT id FROM niveis WHERE cargo_id = v_cargo_id AND ordem <= (SELECT ordem FROM niveis WHERE id = v_nivel_id));

  SELECT
    ARRAY_AGG(ch.nome) FILTER (WHERE COALESCE(uch.status, 'pendente') != 'atendido'),
    BOOL_AND(COALESCE(uch.status, 'pendente') = 'atendido')
  INTO v_criterios_pendentes, v_criterios_ok
  FROM criterios_habilitadores ch
  LEFT JOIN usuario_criterios_habilitadores uch ON uch.criterio_id = ch.id AND uch.usuario_id = p_usuario_id
  WHERE ch.nivel_id = v_nivel_id AND ch.eh_bloqueante = TRUE;

  RETURN QUERY SELECT
    (COALESCE(v_percentual_atual, 0) >= COALESCE(v_percentual_minimo, 80) AND COALESCE(v_criterios_ok, TRUE)),
    COALESCE(v_percentual_atual, 0),
    COALESCE(v_percentual_minimo, 80),
    COALESCE(v_criterios_ok, TRUE),
    COALESCE(v_criterios_pendentes, ARRAY[]::TEXT[]);
END;
$$;

-- =====================================================
-- DADOS INICIAIS: Pilares padrão
-- =====================================================
INSERT INTO pilares (nome, slug, descricao, icone, ordem) VALUES
  ('Conhecimentos', 'conhecimentos', 'Certificações, cursos, formações técnicas', '📚', 1),
  ('Habilidades', 'habilidades', 'Competências práticas demonstráveis', '🛠', 2),
  ('Atitudes', 'atitudes', 'Comportamentos e soft skills', '💡', 3),
  ('Valor Entregue', 'valor-entregue', 'Entregas esperadas no nível', '📊', 4),
  ('OKRs/Key Results', 'okrs', 'Objetivos e resultados-chave mensuráveis', '🎯', 5),
  ('Créditos', 'creditos', 'Pontuação por atividades extras', '⭐', 6),
  ('Critérios Habilitadores', 'criterios', 'Pré-requisitos obrigatórios para progressão', '🔒', 7)
ON CONFLICT (slug) DO NOTHING;

-- =====================================================
-- DADOS INICIAIS: Tipos de crédito padrão
-- =====================================================
INSERT INTO credito_tipos (nome, descricao, pontos, requer_aprovacao) VALUES
  ('Palestra interna', 'Apresentou palestra interna', 5, true),
  ('Palestra externa', 'Apresentou TED Talk/palestra externa', 10, true),
  ('Mentoria', 'Mentoria de colega júnior', 3, true),
  ('Artigo técnico', 'Publicou artigo técnico', 5, true),
  ('Certificação extra', 'Certificação extra não obrigatória', 3, true),
  ('Hackathon', 'Participou de hackathon', 5, true),
  ('Melhoria implementada', 'Sugeriu melhoria implementada', 2, true)
ON CONFLICT DO NOTHING;