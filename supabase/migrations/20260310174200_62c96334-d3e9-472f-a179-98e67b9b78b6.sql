ALTER TABLE public.clients
  ADD COLUMN meta_tipo text,
  ADD COLUMN meta_valor numeric,
  ADD COLUMN objetivo_smart_tipo text,
  ADD COLUMN objetivo_smart_valor numeric,
  ADD COLUMN kpi_1_tipo text,
  ADD COLUMN kpi_1_valor numeric,
  ADD COLUMN kpi_2_tipo text,
  ADD COLUMN kpi_2_valor numeric,
  ADD COLUMN kpi_3_tipo text,
  ADD COLUMN kpi_3_valor numeric;