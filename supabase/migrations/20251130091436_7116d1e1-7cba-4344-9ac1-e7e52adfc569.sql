-- Drop existing trigger and function
DROP TRIGGER IF EXISTS update_client_on_churn_finalization_trigger ON churn_records;
DROP FUNCTION IF EXISTS public.update_client_on_churn_finalization();

-- Updated function to check if client already has end date
CREATE OR REPLACE FUNCTION public.update_client_on_churn_finalization()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_current_end_date date;
  v_current_status text;
BEGIN
  -- Se o churn tem data de finalização
  IF NEW.data_finalizacao IS NOT NULL THEN
    -- Buscar data de fim e status atual do cliente
    SELECT client_end_date, status
    INTO v_current_end_date, v_current_status
    FROM public.clients
    WHERE id = NEW.client_id;
    
    -- Só atualizar se o cliente ainda não tiver data de fim OU se for diferente da nova data
    IF v_current_end_date IS NULL OR v_current_end_date != NEW.data_finalizacao THEN
      UPDATE public.clients
      SET 
        client_end_date = NEW.data_finalizacao,
        status = 'Inativo'
      WHERE id = NEW.client_id;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Recreate trigger
CREATE TRIGGER update_client_on_churn_finalization_trigger
  AFTER INSERT OR UPDATE ON churn_records
  FOR EACH ROW
  EXECUTE FUNCTION update_client_on_churn_finalization();