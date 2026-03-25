-- Adicionar campos de saúde do cliente à tabela clients
ALTER TABLE public.clients
ADD COLUMN IF NOT EXISTS teve_primeiro_checkin boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS pilar_relacionamento integer CHECK (pilar_relacionamento IN (0, 5, 10)),
ADD COLUMN IF NOT EXISTS pilar_vendas integer CHECK (pilar_vendas IN (0, 3, 6, 10)),
ADD COLUMN IF NOT EXISTS pilar_entregas_prazo integer CHECK (pilar_entregas_prazo IN (0, 10)),
ADD COLUMN IF NOT EXISTS pilar_entregas_qualidade integer CHECK (pilar_entregas_qualidade IN (0, 10)),
ADD COLUMN IF NOT EXISTS nota_final numeric(4, 2),
ADD COLUMN IF NOT EXISTS flag_saude text CHECK (flag_saude IN ('Onboarding', 'Critical', 'Danger', 'Care', 'Safe'));

-- Criar tabela de histórico de mudanças de flag
CREATE TABLE IF NOT EXISTS public.client_flag_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  change_date timestamp with time zone NOT NULL DEFAULT now(),
  new_flag text NOT NULL CHECK (new_flag IN ('Onboarding', 'Critical', 'Danger', 'Care', 'Safe')),
  created_at timestamp with time zone DEFAULT now()
);

-- Criar índice para performance
CREATE INDEX IF NOT EXISTS idx_client_flag_history_client_id ON public.client_flag_history(client_id);
CREATE INDEX IF NOT EXISTS idx_client_flag_history_change_date ON public.client_flag_history(change_date DESC);

-- RLS para client_flag_history
ALTER TABLE public.client_flag_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins e editores podem gerenciar histórico de flags"
ON public.client_flag_history
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Leitores podem visualizar histórico de flags"
ON public.client_flag_history
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role) OR has_role(auth.uid(), 'leitor'::app_role));

-- Função para calcular nota final e flag
CREATE OR REPLACE FUNCTION public.calculate_client_health(
  p_teve_primeiro_checkin boolean,
  p_relacionamento integer,
  p_vendas integer,
  p_prazo integer,
  p_qualidade integer
)
RETURNS TABLE(nota_final numeric, flag_saude text) AS $$
BEGIN
  -- Se não teve primeiro check-in, é Onboarding
  IF NOT p_teve_primeiro_checkin THEN
    RETURN QUERY SELECT NULL::numeric, 'Onboarding'::text;
    RETURN;
  END IF;

  -- Calcular nota final: (Rel * 0.30) + (Vnd * 0.40) + (Prz * 0.15) + (Ql * 0.15)
  nota_final := (COALESCE(p_relacionamento, 0) * 0.30) + 
                (COALESCE(p_vendas, 0) * 0.40) + 
                (COALESCE(p_prazo, 0) * 0.15) + 
                (COALESCE(p_qualidade, 0) * 0.15);

  -- Determinar flag baseada na nota
  IF nota_final >= 9.1 THEN
    flag_saude := 'Safe';
  ELSIF nota_final >= 6.1 THEN
    flag_saude := 'Care';
  ELSIF nota_final >= 3.1 THEN
    flag_saude := 'Danger';
  ELSE
    flag_saude := 'Critical';
  END IF;

  RETURN QUERY SELECT nota_final, flag_saude;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Trigger para atualizar nota e flag automaticamente e registrar histórico
CREATE OR REPLACE FUNCTION public.update_client_health()
RETURNS TRIGGER AS $$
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

  -- Registrar no histórico se a flag mudou
  IF TG_OP = 'UPDATE' THEN
    v_old_flag := OLD.flag_saude;
    
    -- Se a flag mudou, registrar no histórico
    IF v_old_flag IS DISTINCT FROM NEW.flag_saude THEN
      INSERT INTO public.client_flag_history (client_id, new_flag, change_date)
      VALUES (NEW.id, NEW.flag_saude, now());
    END IF;
  ELSIF TG_OP = 'INSERT' AND NEW.flag_saude IS NOT NULL THEN
    -- Registrar flag inicial se não for NULL
    INSERT INTO public.client_flag_history (client_id, new_flag, change_date)
    VALUES (NEW.id, NEW.flag_saude, now());
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Criar trigger
DROP TRIGGER IF EXISTS trigger_update_client_health ON public.clients;
CREATE TRIGGER trigger_update_client_health
BEFORE INSERT OR UPDATE OF teve_primeiro_checkin, pilar_relacionamento, pilar_vendas, pilar_entregas_prazo, pilar_entregas_qualidade
ON public.clients
FOR EACH ROW
EXECUTE FUNCTION public.update_client_health();