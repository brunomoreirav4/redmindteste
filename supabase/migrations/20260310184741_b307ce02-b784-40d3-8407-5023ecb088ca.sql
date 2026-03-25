ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'editor';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'leitor';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'cliente';
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_fkey;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_user_id_fkey;
ALTER TABLE public.client_users DROP CONSTRAINT IF EXISTS client_users_user_id_fkey;