-- Adicionar campo attachment_url à tabela ideas
ALTER TABLE public.ideas ADD COLUMN IF NOT EXISTS attachment_url text;

-- Criar bucket para anexos de ideias
INSERT INTO storage.buckets (id, name, public)
VALUES ('idea-attachments', 'idea-attachments', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas RLS para o bucket idea-attachments
CREATE POLICY "Usuários autenticados podem fazer upload de anexos de ideias"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'idea-attachments');

CREATE POLICY "Usuários autenticados podem visualizar anexos de ideias"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'idea-attachments');

CREATE POLICY "Usuários autenticados podem atualizar seus anexos de ideias"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'idea-attachments');

CREATE POLICY "Usuários autenticados podem deletar seus anexos de ideias"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'idea-attachments');