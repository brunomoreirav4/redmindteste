-- Remover o trigger problemático de validação de email
DROP TRIGGER IF EXISTS validate_user_email_trigger ON auth.users;
DROP FUNCTION IF EXISTS public.validate_user_email();

-- Criar nova função de validação que verifica user_metadata
CREATE OR REPLACE FUNCTION public.validate_user_email()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Se o user_metadata contém role='cliente', permitir qualquer email
  IF (NEW.raw_user_meta_data->>'role') = 'cliente' THEN
    RETURN NEW;
  END IF;
  
  -- Para outros usuários (admin, editor, leitor), validar domínio @v4company.com
  IF NEW.email NOT LIKE '%@v4company.com' THEN
    RAISE EXCEPTION 'Apenas emails do domínio @v4company.com são permitidos';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recriar o trigger
CREATE TRIGGER validate_user_email_trigger
  BEFORE INSERT OR UPDATE ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_user_email();