
ALTER TABLE public.ekyte_users ADD COLUMN monthly_salary numeric NOT NULL DEFAULT 0.00;
ALTER TABLE public.ekyte_users ADD COLUMN planned_monthly_hours integer NOT NULL DEFAULT 160;
ALTER TABLE public.ekyte_users DROP COLUMN hourly_rate;
