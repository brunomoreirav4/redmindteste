-- Drop the restrictive insert policy and create one that allows service role
DROP POLICY IF EXISTS "Users can insert their own usage logs" ON public.ai_usage_logs;

-- Create policy that allows inserts (service role bypasses RLS anyway, but let's be explicit)
CREATE POLICY "Allow insert usage logs"
ON public.ai_usage_logs
FOR INSERT
WITH CHECK (true);

-- Admins can see all usage logs
CREATE POLICY "Admins can view all usage logs"
ON public.ai_usage_logs
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_roles.user_id = auth.uid()
    AND user_roles.role = 'admin'
  )
);