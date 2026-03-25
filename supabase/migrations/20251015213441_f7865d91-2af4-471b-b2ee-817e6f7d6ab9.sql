-- Criar bucket para capas de cursos
INSERT INTO storage.buckets (id, name, public)
VALUES ('course-covers', 'course-covers', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas RLS para capas de cursos
CREATE POLICY "Imagens de capas são publicamente acessíveis"
ON storage.objects FOR SELECT
USING (bucket_id = 'course-covers');

CREATE POLICY "Admins e editores podem fazer upload de capas"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'course-covers' AND
  (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  )
);

CREATE POLICY "Admins e editores podem atualizar capas"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'course-covers' AND
  (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  )
);

CREATE POLICY "Admins e editores podem deletar capas"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'course-covers' AND
  (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid()
      AND role IN ('admin', 'editor')
    )
  )
);