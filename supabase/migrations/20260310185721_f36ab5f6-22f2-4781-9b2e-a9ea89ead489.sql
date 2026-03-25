ALTER TABLE public.sales DROP COLUMN IF EXISTS total_value;
ALTER TABLE public.sales ADD COLUMN total_value numeric GENERATED ALWAYS AS (COALESCE(escopo_value, 0) + COALESCE(fee_value, 0)) STORED;