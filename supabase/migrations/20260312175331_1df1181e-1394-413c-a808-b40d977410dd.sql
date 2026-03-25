ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS ramal_3c integer;
NOTIFY pgrst, 'reload schema';