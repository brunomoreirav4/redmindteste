ALTER TABLE public.client_transcriptions ADD COLUMN recording_url text;

NOTIFY pgrst, 'reload schema';