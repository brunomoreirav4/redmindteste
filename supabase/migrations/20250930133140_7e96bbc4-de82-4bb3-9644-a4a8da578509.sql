-- Modificar validação de email para permitir qualquer domínio para clientes
CREATE OR REPLACE FUNCTION public.validate_v4_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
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