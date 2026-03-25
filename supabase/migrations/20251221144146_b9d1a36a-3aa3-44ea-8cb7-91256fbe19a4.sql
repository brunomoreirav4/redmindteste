-- Função RPC para incrementar uso de tokens do usuário
CREATE OR REPLACE FUNCTION increment_user_token_usage(p_user_id UUID, p_tokens INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE profiles 
  SET current_month_usage = COALESCE(current_month_usage, 0) + p_tokens
  WHERE id = p_user_id;
END;
$$;