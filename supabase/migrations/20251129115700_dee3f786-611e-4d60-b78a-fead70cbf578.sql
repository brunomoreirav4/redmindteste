-- Create enum for MHS
CREATE TYPE public.mhs_type AS ENUM ('muito_desapontado', 'pouco_desapontado', 'nada_desapontado', 'indiferente');

-- Create client_satisfaction table
CREATE TABLE public.client_satisfaction (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  survey_date DATE NOT NULL,
  nps INTEGER NOT NULL CHECK (nps >= 0 AND nps <= 10),
  mhs public.mhs_type NOT NULL,
  csat_atendimento INTEGER NOT NULL CHECK (csat_atendimento >= 0 AND csat_atendimento <= 5),
  csat_campanhas INTEGER NOT NULL CHECK (csat_campanhas >= 0 AND csat_campanhas <= 5),
  csat_copys INTEGER NOT NULL CHECK (csat_copys >= 0 AND csat_copys <= 5),
  csat_designs INTEGER NOT NULL CHECK (csat_designs >= 0 AND csat_designs <= 5),
  csat_prazos INTEGER NOT NULL CHECK (csat_prazos >= 0 AND csat_prazos <= 5),
  csat_resultados INTEGER NOT NULL CHECK (csat_resultados >= 0 AND csat_resultados <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.client_satisfaction ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Admins e editores podem gerenciar satisfação"
  ON public.client_satisfaction
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

CREATE POLICY "Todos podem visualizar satisfação"
  ON public.client_satisfaction
  FOR SELECT
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_client_satisfaction_updated_at
  BEFORE UPDATE ON public.client_satisfaction
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();