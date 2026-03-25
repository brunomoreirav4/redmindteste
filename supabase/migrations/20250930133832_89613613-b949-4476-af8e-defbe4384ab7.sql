-- Atualizar função para permitir clientes via metadata ou role já cadastrada
CREATE OR REPLACE FUNCTION public.validate_v4_email_after_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Permitir se o metadata já marcar como cliente
  IF COALESCE(NEW.raw_user_meta_data->>'role','') = 'cliente' THEN
    RETURN NEW;
  END IF;

  -- Permitir se já existir role de cliente vinculada
  IF EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = NEW.id AND role = 'cliente'
  ) THEN
    RETURN NEW;
  END IF;
  
  -- Para outros usuários, validar domínio @v4company.com
  IF NEW.email NOT LIKE '%@v4company.com' THEN
    RAISE EXCEPTION 'Apenas emails do domínio @v4company.com são permitidos';
  END IF;
  
  RETURN NEW;
END;
$$;