-- Criar tabela para respostas do formulário de kickoff
CREATE TABLE public.client_kickoff_answers (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  submission_date timestamp with time zone NOT NULL DEFAULT now(),
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar tabela para transcrições de reuniões
CREATE TABLE public.client_transcriptions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  meeting_date timestamp with time zone NOT NULL,
  title text NOT NULL,
  transcript_text text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Ativar RLS
ALTER TABLE public.client_kickoff_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_transcriptions ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para client_kickoff_answers
CREATE POLICY "Admins e editores podem gerenciar kickoff answers"
ON public.client_kickoff_answers
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Clientes podem ver próprias respostas de kickoff"
ON public.client_kickoff_answers
FOR SELECT
USING (
  has_role(auth.uid(), 'cliente'::app_role) 
  AND client_id = get_user_client_id(auth.uid())
);

-- Políticas RLS para client_transcriptions
CREATE POLICY "Admins e editores podem gerenciar transcrições"
ON public.client_transcriptions
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Clientes podem ver próprias transcrições"
ON public.client_transcriptions
FOR SELECT
USING (
  has_role(auth.uid(), 'cliente'::app_role) 
  AND client_id = get_user_client_id(auth.uid())
);

-- Trigger para atualizar updated_at
CREATE TRIGGER update_client_kickoff_answers_updated_at
BEFORE UPDATE ON public.client_kickoff_answers
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_client_transcriptions_updated_at
BEFORE UPDATE ON public.client_transcriptions
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();