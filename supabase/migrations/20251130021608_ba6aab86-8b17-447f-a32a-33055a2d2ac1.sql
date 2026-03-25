-- Drop the existing trigger
DROP TRIGGER IF EXISTS update_client_health_trigger ON clients;

-- Recreate the function to only update fields on INSERT, not insert history
CREATE OR REPLACE FUNCTION public.update_client_health()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_result RECORD;
  v_old_flag text;
BEGIN
  -- Calcular nova nota e flag
  SELECT * INTO v_result FROM public.calculate_client_health(
    NEW.teve_primeiro_checkin,
    NEW.pilar_relacionamento,
    NEW.pilar_vendas,
    NEW.pilar_entregas_prazo,
    NEW.pilar_entregas_qualidade
  );

  -- Atualizar os campos calculados
  NEW.nota_final := v_result.nota_final;
  NEW.flag_saude := v_result.flag_saude;

  -- Registrar no histórico APENAS se for UPDATE e a flag mudou
  IF TG_OP = 'UPDATE' THEN
    v_old_flag := OLD.flag_saude;
    
    IF v_old_flag IS DISTINCT FROM NEW.flag_saude THEN
      INSERT INTO public.client_flag_history (client_id, new_flag, change_date)
      VALUES (NEW.id, NEW.flag_saude, now());
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Create new AFTER INSERT trigger to handle history on new clients
CREATE OR REPLACE FUNCTION public.insert_client_flag_history()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Registrar flag inicial se não for NULL
  IF NEW.flag_saude IS NOT NULL THEN
    INSERT INTO public.client_flag_history (client_id, new_flag, change_date)
    VALUES (NEW.id, NEW.flag_saude, now());
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Recreate the BEFORE trigger for UPDATE/INSERT (calculation only)
CREATE TRIGGER update_client_health_trigger
  BEFORE INSERT OR UPDATE ON clients
  FOR EACH ROW
  EXECUTE FUNCTION update_client_health();

-- Create new AFTER INSERT trigger for history
CREATE TRIGGER insert_client_flag_history_trigger
  AFTER INSERT ON clients
  FOR EACH ROW
  EXECUTE FUNCTION insert_client_flag_history();