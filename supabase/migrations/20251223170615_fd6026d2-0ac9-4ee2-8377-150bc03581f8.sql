
-- Create clients table with all necessary columns
CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  type text NOT NULL DEFAULT 'Saber',
  status text NOT NULL DEFAULT 'Ativo',
  manager text,
  logo_url text,
  metas text,
  vende text,
  diferenciais text,
  info_gerais text,
  resultados_esperados text,
  swot_cenario text,
  publico_alvo text,
  verba_midia text,
  boas_praticas_trafego text,
  principais_concorrentes text,
  ekyte_workspace_id text,
  ekyte_workspace_number integer,
  ca_meta_ads numeric,
  investimento_google_ads numeric,
  investimento_meta_ads numeric,
  id_google_ads text,
  traffic_manager_id uuid,
  traffic_manager_name text,
  traffic_manager_email text,
  coordenador_id uuid,
  coordenador_name text,
  coordenador_email text,
  design_id uuid,
  design_name text,
  design_email text,
  social_media_id uuid,
  social_media_name text,
  social_media_email text,
  tech_id uuid,
  tech_name text,
  tech_email text,
  squad_id uuid,
  login_email text,
  manual_boas_praticas text,
  modulos_contratados text[],
  fee_value numeric,
  escopo_value numeric,
  observacoes_precificacao text,
  client_start_date date,
  client_end_date date,
  stakeholder_name text,
  stakeholder_phone text,
  cnpj text,
  company_address text,
  icp text,
  dores text,
  desejos text,
  persona text,
  forcas text,
  fraquezas text,
  oportunidades text,
  ameacas text,
  teve_primeiro_checkin boolean DEFAULT false,
  pilar_relacionamento numeric,
  pilar_vendas numeric,
  pilar_entregas_prazo numeric,
  pilar_entregas_qualidade numeric,
  nota_final numeric,
  flag_saude text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Create client_links table
CREATE TABLE IF NOT EXISTS public.client_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  name text NOT NULL,
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create client_transcriptions table
CREATE TABLE IF NOT EXISTS public.client_transcriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  meeting_date date NOT NULL,
  title text NOT NULL,
  transcript_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create client_kickoff_answers table
CREATE TABLE IF NOT EXISTS public.client_kickoff_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  submission_date date NOT NULL,
  answers jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Create transcription_chunks table for AI semantic search (without vector for now)
CREATE TABLE IF NOT EXISTS public.transcription_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  origin_transcription_id uuid REFERENCES public.client_transcriptions(id) ON DELETE CASCADE,
  chunk_content text NOT NULL,
  chunk_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_transcriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_kickoff_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcription_chunks ENABLE ROW LEVEL SECURITY;

-- RLS policies for clients
CREATE POLICY "Authenticated users can view clients" ON public.clients
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert clients" ON public.clients
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update clients" ON public.clients
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete clients" ON public.clients
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- RLS policies for client_links
CREATE POLICY "Authenticated users can view client_links" ON public.client_links
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert client_links" ON public.client_links
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update client_links" ON public.client_links
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete client_links" ON public.client_links
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- RLS policies for client_transcriptions
CREATE POLICY "Authenticated users can view client_transcriptions" ON public.client_transcriptions
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert client_transcriptions" ON public.client_transcriptions
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update client_transcriptions" ON public.client_transcriptions
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete client_transcriptions" ON public.client_transcriptions
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- RLS policies for client_kickoff_answers
CREATE POLICY "Authenticated users can view client_kickoff_answers" ON public.client_kickoff_answers
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert client_kickoff_answers" ON public.client_kickoff_answers
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update client_kickoff_answers" ON public.client_kickoff_answers
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete client_kickoff_answers" ON public.client_kickoff_answers
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- RLS policies for transcription_chunks
CREATE POLICY "Authenticated users can view transcription_chunks" ON public.transcription_chunks
  FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert transcription_chunks" ON public.transcription_chunks
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update transcription_chunks" ON public.transcription_chunks
  FOR UPDATE USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete transcription_chunks" ON public.transcription_chunks
  FOR DELETE USING (auth.uid() IS NOT NULL);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_client_links_client_id ON public.client_links(client_id);
CREATE INDEX IF NOT EXISTS idx_client_transcriptions_client_id ON public.client_transcriptions(client_id);
CREATE INDEX IF NOT EXISTS idx_client_kickoff_answers_client_id ON public.client_kickoff_answers(client_id);
CREATE INDEX IF NOT EXISTS idx_transcription_chunks_client_id ON public.transcription_chunks(client_id);
CREATE INDEX IF NOT EXISTS idx_transcription_chunks_origin ON public.transcription_chunks(origin_transcription_id);

-- Notify to reload schema cache
NOTIFY pgrst, 'reload schema';
