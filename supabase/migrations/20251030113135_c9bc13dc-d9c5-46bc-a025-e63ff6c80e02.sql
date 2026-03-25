-- Fix approver_id foreign key to reference profiles.user_id instead of auth.users(id)
ALTER TABLE public.optimization_submissions
DROP CONSTRAINT IF EXISTS optimization_submissions_approver_id_fkey;

ALTER TABLE public.optimization_submissions
ADD CONSTRAINT optimization_submissions_approver_fk
FOREIGN KEY (approver_id) REFERENCES public.profiles(user_id) ON DELETE SET NULL;