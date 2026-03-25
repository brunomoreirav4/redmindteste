-- Modificar trigger para validar email APÓS inserir role
DROP TRIGGER IF EXISTS validate_v4_email_trigger ON auth.users;

-- Criar função que valida email com base na role
CREATE OR REPLACE FUNCTION public.validate_v4_email_after_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Aguardar um pouco para role ser inserida
  PERFORM pg_sleep(0.1);
  
  -- Verificar se o usuário tem role de cliente
  IF EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = NEW.id AND role = 'cliente'
  ) THEN
    -- Clientes podem usar qualquer email
    RETURN NEW;
  END IF;
  
  -- Para outros usuários, validar domínio @v4company.com
  IF NEW.email NOT LIKE '%@v4company.com' THEN
    RAISE EXCEPTION 'Apenas emails do domínio @v4company.com são permitidos';
  END IF;
  
  RETURN NEW;
END;
$$;

-- Recriar o trigger para executar DEPOIS da inserção
CREATE TRIGGER validate_v4_email_trigger
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_v4_email_after_role();