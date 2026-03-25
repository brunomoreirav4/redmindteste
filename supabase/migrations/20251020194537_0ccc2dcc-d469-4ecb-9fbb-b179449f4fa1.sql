-- Add current_seniority_level_id column to profiles to store user's current seniority
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS current_seniority_level_id uuid NULL;

-- Add foreign key to seniority_levels
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'profiles_current_seniority_level_id_fkey'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_current_seniority_level_id_fkey
      FOREIGN KEY (current_seniority_level_id)
      REFERENCES public.seniority_levels(id)
      ON UPDATE CASCADE
      ON DELETE SET NULL;
  END IF;
END $$;

-- Helpful index for lookups by seniority level
CREATE INDEX IF NOT EXISTS idx_profiles_current_seniority_level_id
  ON public.profiles(current_seniority_level_id);
