-- Remove papéis desnecessários do usuário brunoagmoreira@gmail.com
-- Mantém apenas o papel 'cliente'
DELETE FROM public.user_roles 
WHERE user_id = 'b1a192b2-be9a-4d8b-bbc5-a2c15b614752' 
  AND role IN ('admin', 'editor', 'leitor');
