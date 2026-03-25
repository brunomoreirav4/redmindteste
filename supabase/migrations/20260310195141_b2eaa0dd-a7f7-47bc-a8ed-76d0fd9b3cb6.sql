
-- Create a temporary function to reset all passwords using pgcrypto
CREATE OR REPLACE FUNCTION public.temp_reset_all_passwords()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth, extensions, public
AS $$
DECLARE
  user_record RECORD;
BEGIN
  FOR user_record IN SELECT id FROM auth.users
  LOOP
    UPDATE auth.users 
    SET encrypted_password = crypt('RedMind2025!', gen_salt('bf'))
    WHERE id = user_record.id;
  END LOOP;
  
  -- Set must_change_password for all profiles
  UPDATE public.profiles SET must_change_password = true;
END;
$$;

-- Execute
SELECT public.temp_reset_all_passwords();

-- Drop the function
DROP FUNCTION public.temp_reset_all_passwords();
