-- Criação das tabelas para o sistema de otimizações dinâmicas

-- Tabela de configuração dos formulários (estrutura dinâmica)
CREATE TABLE public.optimization_form_config (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  platform TEXT NOT NULL, -- 'Meta' ou 'Google'
  title TEXT NOT NULL,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(platform)
);

-- Tabela de submissões (respostas dos formulários)
CREATE TABLE public.optimization_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id UUID REFERENCES public.clients(id) ON DELETE CASCADE,
  platform TEXT NOT NULL, -- 'Meta' ou 'Google'
  optimization_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  responsible_user_id UUID,
  submission_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Habilitar RLS
ALTER TABLE public.optimization_form_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.optimization_submissions ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para optimization_form_config
CREATE POLICY "Admins e editores podem gerenciar configs"
  ON public.optimization_form_config
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar configs ativas"
  ON public.optimization_form_config
  FOR SELECT
  USING (is_active = true);

-- Políticas RLS para optimization_submissions
CREATE POLICY "Admins e editores podem gerenciar submissões"
  ON public.optimization_submissions
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar submissões"
  ON public.optimization_submissions
  FOR SELECT
  USING (true);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_optimization_form_config_updated_at
  BEFORE UPDATE ON public.optimization_form_config
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_optimization_submissions_updated_at
  BEFORE UPDATE ON public.optimization_submissions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Inserir configurações padrão para Meta e Google
INSERT INTO public.optimization_form_config (platform, title, config_json) VALUES
('Meta', 'Formulário de Otimização Meta Ads', '{
  "steps": [
    {
      "id": "budget_optimization",
      "title": "Otimização de Orçamento",
      "questions": [
        {
          "id": "budget_increased",
          "label": "O orçamento foi aumentado?",
          "type": "radio",
          "options": ["Sim", "Não"],
          "required": true
        },
        {
          "id": "budget_value",
          "label": "Qual foi o valor do aumento?",
          "type": "number",
          "required": true,
          "condition": {
            "field": "budget_increased",
            "value": "Sim"
          }
        }
      ]
    },
    {
      "id": "targeting_optimization",
      "title": "Otimização de Segmentação",
      "questions": [
        {
          "id": "audience_changed",
          "label": "A segmentação foi alterada?",
          "type": "radio",
          "options": ["Sim", "Não"],
          "required": true
        },
        {
          "id": "audience_details",
          "label": "Descreva as alterações na segmentação",
          "type": "textarea",
          "required": true,
          "condition": {
            "field": "audience_changed",
            "value": "Sim"
          }
        }
      ]
    },
    {
      "id": "creative_optimization",
      "title": "Otimização de Criativos",
      "questions": [
        {
          "id": "creative_updated",
          "label": "Novos criativos foram adicionados?",
          "type": "radio",
          "options": ["Sim", "Não"],
          "required": true
        },
        {
          "id": "creative_count",
          "label": "Quantos criativos foram adicionados?",
          "type": "number",
          "required": true,
          "condition": {
            "field": "creative_updated",
            "value": "Sim"
          }
        }
      ]
    }
  ]
}'::jsonb),
('Google', 'Formulário de Otimização Google Ads', '{
  "steps": [
    {
      "id": "keyword_optimization",
      "title": "Otimização de Palavras-Chave",
      "questions": [
        {
          "id": "keywords_added",
          "label": "Novas palavras-chave foram adicionadas?",
          "type": "radio",
          "options": ["Sim", "Não"],
          "required": true
        },
        {
          "id": "keyword_list",
          "label": "Liste as palavras-chave adicionadas",
          "type": "textarea",
          "required": true,
          "condition": {
            "field": "keywords_added",
            "value": "Sim"
          }
        }
      ]
    },
    {
      "id": "bid_optimization",
      "title": "Otimização de Lances",
      "questions": [
        {
          "id": "bid_strategy_changed",
          "label": "A estratégia de lance foi alterada?",
          "type": "radio",
          "options": ["Sim", "Não"],
          "required": true
        },
        {
          "id": "bid_strategy_details",
          "label": "Descreva a nova estratégia de lance",
          "type": "textarea",
          "required": true,
          "condition": {
            "field": "bid_strategy_changed",
            "value": "Sim"
          }
        }
      ]
    },
    {
      "id": "ad_optimization",
      "title": "Otimização de Anúncios",
      "questions": [
        {
          "id": "ad_copy_updated",
          "label": "Novos textos de anúncio foram criados?",
          "type": "radio",
          "options": ["Sim", "Não"],
          "required": true
        },
        {
          "id": "ad_copy_count",
          "label": "Quantos anúncios foram criados?",
          "type": "number",
          "required": true,
          "condition": {
            "field": "ad_copy_updated",
            "value": "Sim"
          }
        }
      ]
    }
  ]
}'::jsonb);