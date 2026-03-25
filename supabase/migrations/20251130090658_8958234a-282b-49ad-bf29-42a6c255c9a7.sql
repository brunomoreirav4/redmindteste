-- Function to update client when churn has finalization date
CREATE OR REPLACE FUNCTION public.update_client_on_churn_finalization()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Se o churn tem data de finalização, atualizar o cliente
  IF NEW.data_finalizacao IS NOT NULL THEN
    UPDATE public.clients
    SET 
      client_end_date = NEW.data_finalizacao,
      status = 'Inativo'
    WHERE id = NEW.client_id;
  END IF;
  
  RETURN NEW;
END;
$function$;

-- Create trigger to run after insert or update on churn_records
CREATE TRIGGER update_client_on_churn_finalization_trigger
  AFTER INSERT OR UPDATE ON churn_records
  FOR EACH ROW
  EXECUTE FUNCTION update_client_on_churn_finalization();