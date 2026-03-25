-- Create table for storing Kommo leads
CREATE TABLE public.kommo_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  kommo_id BIGINT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  price INTEGER DEFAULT 0,
  responsible_user_id INTEGER,
  group_id INTEGER,
  status_id INTEGER,
  pipeline_id INTEGER,
  loss_reason_id INTEGER,
  created_by INTEGER,
  updated_by INTEGER,
  created_at_kommo INTEGER,
  updated_at_kommo INTEGER,
  closed_at INTEGER,
  closest_task_at INTEGER,
  score INTEGER,
  account_id INTEGER,
  labor_cost INTEGER,
  contacts JSONB,
  companies JSONB,
  tags JSONB,
  custom_fields JSONB,
  source_id INTEGER,
  source_name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_sync_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.kommo_leads ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Admins e editores podem gerenciar leads do Kommo"
ON public.kommo_leads
FOR ALL
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'editor'))
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'editor'));

CREATE POLICY "Todos podem visualizar leads do Kommo"
ON public.kommo_leads
FOR SELECT
USING (true);

-- Create indexes for better performance
CREATE INDEX idx_kommo_leads_kommo_id ON public.kommo_leads(kommo_id);
CREATE INDEX idx_kommo_leads_status_id ON public.kommo_leads(status_id);
CREATE INDEX idx_kommo_leads_pipeline_id ON public.kommo_leads(pipeline_id);
CREATE INDEX idx_kommo_leads_created_at_kommo ON public.kommo_leads(created_at_kommo);

-- Add trigger for updated_at
CREATE TRIGGER update_kommo_leads_updated_at
  BEFORE UPDATE ON public.kommo_leads
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();