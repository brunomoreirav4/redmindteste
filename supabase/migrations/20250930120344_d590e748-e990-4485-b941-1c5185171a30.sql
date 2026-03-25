-- Corrigir todas as funções que ainda não têm search_path definido
CREATE OR REPLACE FUNCTION public.validate_v4_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Verificar se o email termina com @v4company.com
  IF NEW.email NOT LIKE '%@v4company.com' THEN
    RAISE EXCEPTION 'Apenas emails do domínio @v4company.com são permitidos';
  END IF;
  
  RETURN NEW;
END;
$$;