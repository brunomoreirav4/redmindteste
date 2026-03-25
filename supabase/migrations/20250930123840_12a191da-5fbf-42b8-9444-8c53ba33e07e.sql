-- Permitir acesso público aos dados dos clientes apenas para visualização via token
CREATE POLICY "Acesso público aos clientes via token válido" 
ON public.clients 
FOR SELECT 
USING (
  -- Permitir se for um usuário autenticado OU se o cliente tem um token ativo
  auth.uid() IS NOT NULL OR 
  EXISTS (
    SELECT 1
    FROM public.calendar_shares cs 
    WHERE cs.client_id = clients.id 
    AND cs.is_active = true 
    AND (cs.expires_at IS NULL OR cs.expires_at > now())
  )
);