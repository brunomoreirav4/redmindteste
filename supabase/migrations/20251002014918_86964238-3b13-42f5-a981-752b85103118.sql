-- Adicionar novos campos à tabela features
ALTER TABLE public.features
ADD COLUMN IF NOT EXISTS solicitante_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS responsavel_execucao_id uuid REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS motivo_rejeicao text,
ADD COLUMN IF NOT EXISTS anexo_url text;

-- Criar tabela de comentários de features
CREATE TABLE IF NOT EXISTS public.feature_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  feature_id uuid NOT NULL REFERENCES public.features(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  comment_text text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Criar índices para melhor performance
CREATE INDEX IF NOT EXISTS idx_feature_comments_feature_id ON public.feature_comments(feature_id);
CREATE INDEX IF NOT EXISTS idx_feature_comments_user_id ON public.feature_comments(user_id);
CREATE INDEX IF NOT EXISTS idx_features_solicitante_id ON public.features(solicitante_id);
CREATE INDEX IF NOT EXISTS idx_features_responsavel_execucao_id ON public.features(responsavel_execucao_id);

-- Habilitar RLS na tabela de comentários
ALTER TABLE public.feature_comments ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para feature_comments
CREATE POLICY "Todos podem visualizar comentários de features"
  ON public.feature_comments
  FOR SELECT
  USING (true);

CREATE POLICY "Usuários autenticados podem criar comentários"
  ON public.feature_comments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Usuários podem atualizar próprios comentários"
  ON public.feature_comments
  FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins podem deletar comentários"
  ON public.feature_comments
  FOR DELETE
  USING (has_role(auth.uid(), 'admin'::app_role));

-- Criar bucket de storage para anexos de features
INSERT INTO storage.buckets (id, name, public)
VALUES ('feature-attachments', 'feature-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de storage para anexos
CREATE POLICY "Anexos de features são públicos"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'feature-attachments');

CREATE POLICY "Usuários autenticados podem fazer upload de anexos"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'feature-attachments' 
    AND auth.role() = 'authenticated'
  );

CREATE POLICY "Usuários podem atualizar próprios anexos"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'feature-attachments' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Admins podem deletar anexos"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'feature-attachments' 
    AND has_role(auth.uid(), 'admin'::app_role)
  );