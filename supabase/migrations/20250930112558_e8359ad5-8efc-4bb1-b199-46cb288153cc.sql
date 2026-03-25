-- Criar tabelas para features e histórico da plataforma

-- Tabela de Features/Releases
CREATE TABLE public.features (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  descricao TEXT,
  tipo TEXT NOT NULL, -- 'feature', 'melhoria', 'bugfix'
  status TEXT NOT NULL DEFAULT 'em_analise', -- 'em_analise', 'em_desenvolvimento', 'testando', 'lancado'
  prioridade TEXT DEFAULT 'media', -- 'baixa', 'media', 'alta', 'critica'
  responsavel TEXT,
  data_criacao TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  data_lancamento TIMESTAMP WITH TIME ZONE,
  versao TEXT,
  impacto TEXT, -- 'baixo', 'medio', 'alto'
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Tabela de Histórico da Plataforma
CREATE TABLE public.historico_plataforma (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  evento TEXT NOT NULL,
  tipo TEXT NOT NULL, -- 'login', 'logout', 'criacao', 'edicao', 'exclusao', 'acesso'
  tabela_afetada TEXT,
  registro_id TEXT,
  usuario_id UUID REFERENCES auth.users(id),
  usuario_nome TEXT,
  detalhes JSONB,
  ip_address TEXT,
  user_agent TEXT,
  timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.features ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.historico_plataforma ENABLE ROW LEVEL SECURITY;

-- RLS Policies para Features
CREATE POLICY "Todos podem visualizar features" 
ON public.features 
FOR SELECT 
USING (true);

CREATE POLICY "Admins e editores podem gerenciar features" 
ON public.features 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- RLS Policies para Histórico (somente admins)
CREATE POLICY "Somente admins podem visualizar histórico" 
ON public.historico_plataforma 
FOR SELECT 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Somente admins podem gerenciar histórico" 
ON public.historico_plataforma 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- Triggers para updated_at
CREATE TRIGGER update_features_updated_at
BEFORE UPDATE ON public.features
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Inserir alguns dados de exemplo para features
INSERT INTO public.features (titulo, descricao, tipo, status, prioridade, responsavel, versao, impacto) VALUES
('Dashboard Analítico Avançado', 'Implementar dashboard com métricas avançadas e gráficos interativos', 'feature', 'em_desenvolvimento', 'alta', 'Equipe de Desenvolvimento', '2.1.0', 'alto'),
('Sistema de Notificações Push', 'Adicionar notificações em tempo real para eventos importantes', 'feature', 'em_analise', 'media', 'Equipe de Backend', '2.2.0', 'medio'),
('Otimização de Performance', 'Melhorar velocidade de carregamento das páginas', 'melhoria', 'testando', 'alta', 'Equipe de Frontend', '2.0.1', 'alto'),
('Correção Bug Login Social', 'Corrigir problema com login via Google', 'bugfix', 'lancado', 'critica', 'Equipe de Segurança', '2.0.0', 'alto'),
('Exportação de Relatórios PDF', 'Permitir exportar dados em formato PDF', 'feature', 'em_analise', 'media', 'Equipe de Reports', '2.3.0', 'medio');

-- Inserir alguns dados de exemplo para histórico
INSERT INTO public.historico_plataforma (evento, tipo, tabela_afetada, usuario_nome, detalhes) VALUES
('Sistema iniciado', 'acesso', 'sistema', 'Sistema', '{"versao": "2.0.0", "ambiente": "producao"}'),
('Usuário logou no sistema', 'login', 'auth', 'Bruno Moreira', '{"ip": "192.168.1.100", "dispositivo": "Desktop"}'),
('Cliente criado', 'criacao', 'clients', 'Bruno Moreira', '{"cliente": "Auto Posto Nilo", "tipo": "Saber"}'),
('Lead convertido em cliente', 'edicao', 'leads', 'Bruno Moreira', '{"lead_id": "123", "cliente_id": "456"}'),
('Relatório de churn gerado', 'acesso', 'churn', 'Bruno Moreira', '{"periodo": "2025-09", "taxa": "5.2%"}');