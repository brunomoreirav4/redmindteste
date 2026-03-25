-- Add motivo enum and column to churn_records
CREATE TYPE public.churn_motivo AS ENUM ('resultado', 'relacionamento', 'inadimplencia');

ALTER TABLE public.churn_records
ADD COLUMN motivo public.churn_motivo;