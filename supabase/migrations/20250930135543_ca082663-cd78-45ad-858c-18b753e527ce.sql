-- Remover todos os triggers e funções de validação de email
DROP TRIGGER IF EXISTS validate_email_domain ON auth.users;
DROP TRIGGER IF EXISTS validate_user_email_trigger ON auth.users;
DROP FUNCTION IF EXISTS public.validate_v4_email() CASCADE;
DROP FUNCTION IF EXISTS public.validate_v4_email_after_role() CASCADE;
DROP FUNCTION IF EXISTS public.validate_user_email() CASCADE;