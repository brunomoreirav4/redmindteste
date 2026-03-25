-- Atualizar função de cálculo de saúde do cliente
-- Remover flag "Critical" e ajustar faixas
DROP FUNCTION IF EXISTS public.calculate_client_health(boolean, integer, integer, integer, integer);

CREATE OR REPLACE FUNCTION public.calculate_client_health(
  p_teve_primeiro_checkin boolean,
  p_relacionamento integer,
  p_vendas integer,
  p_prazo integer,
  p_qualidade integer
)
RETURNS TABLE(nota_final numeric, flag_saude text)
LANGUAGE plpgsql
IMMUTABLE SECURITY DEFINER
SET search_path = 'public'
AS $function$
BEGIN
  -- Se não teve primeiro check-in, é Onboarding
  IF NOT p_teve_primeiro_checkin THEN
    RETURN QUERY SELECT NULL::numeric, 'Onboarding'::text;
    RETURN;
  END IF;

  -- Calcular nota final: (Rel × 0.30) + (Vnd × 0.40) + (Prz × 0.15) + (Ql × 0.15)
  nota_final := (COALESCE(p_relacionamento, 0) * 0.30) + 
                (COALESCE(p_vendas, 0) * 0.40) + 
                (COALESCE(p_prazo, 0) * 0.15) + 
                (COALESCE(p_qualidade, 0) * 0.15);

  -- Determinar flag baseada na nota (apenas 3 flags + Onboarding)
  IF nota_final >= 9.1 THEN
    flag_saude := 'Safe';
  ELSIF nota_final >= 6.1 THEN
    flag_saude := 'Care';
  ELSE
    flag_saude := 'Danger';
  END IF;

  RETURN QUERY SELECT nota_final, flag_saude;
END;
$function$;