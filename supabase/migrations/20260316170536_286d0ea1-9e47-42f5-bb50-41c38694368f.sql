
CREATE TABLE public.ekyte_performance_records (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  task_id text NOT NULL,
  date date NOT NULL,
  squad_id text,
  user_role text,
  logged_hours numeric NOT NULL DEFAULT 0,
  estimated_hours numeric NOT NULL DEFAULT 0,
  task_status text,
  task_category text,
  workflow_step text,
  user_id text,
  user_name text,
  user_email text,
  task_name text,
  step_executions integer NOT NULL DEFAULT 1,
  hourly_rate numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(task_id, date)
);

ALTER TABLE public.ekyte_performance_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage ekyte_performance_records"
  ON public.ekyte_performance_records FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users can view ekyte_performance_records"
  ON public.ekyte_performance_records FOR SELECT
  TO authenticated
  USING (true);
