
CREATE TABLE public.ekyte_users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  ekyte_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  hourly_rate NUMERIC NOT NULL DEFAULT 0.00,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ekyte_users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view ekyte_users"
  ON public.ekyte_users FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Admins can manage ekyte_users"
  ON public.ekyte_users FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));
