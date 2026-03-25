ALTER TABLE public.sales DROP COLUMN IF EXISTS total_value;
ALTER TABLE public.sales ADD COLUMN total_value numeric DEFAULT 0;