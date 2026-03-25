-- Drop existing function if exists to recreate with correct signature
DROP FUNCTION IF EXISTS public.match_lead_transcription_chunks(text, uuid, double precision, integer);

-- Create the RPC function for lead transcription search
CREATE OR REPLACE FUNCTION public.match_lead_transcription_chunks(
  query_embedding text,
  match_lead_id uuid,
  match_threshold double precision DEFAULT 0.3,
  match_count integer DEFAULT 30
)
RETURNS TABLE (
  id uuid,
  lead_id uuid,
  origin_transcription_id uuid,
  chunk_content text,
  chunk_index integer,
  similarity double precision
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  -- Check if lead_transcription_chunks table exists and has embeddings
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'lead_transcription_chunks'
  ) THEN
    RETURN QUERY
    SELECT
      ltc.id,
      ltc.lead_id,
      ltc.origin_transcription_id,
      ltc.chunk_content,
      ltc.chunk_index,
      1 - (ltc.embedding::vector <=> query_embedding::vector) as similarity
    FROM lead_transcription_chunks ltc
    WHERE ltc.lead_id = match_lead_id
      AND 1 - (ltc.embedding::vector <=> query_embedding::vector) > match_threshold
    ORDER BY similarity DESC
    LIMIT match_count;
  ELSE
    -- Fallback: return transcriptions directly from lead_transcriptions table
    RETURN QUERY
    SELECT
      lt.id,
      lt.lead_id,
      lt.id as origin_transcription_id,
      CONCAT('[', lt.title, '] ', lt.transcript_text) as chunk_content,
      0 as chunk_index,
      1.0::double precision as similarity
    FROM lead_transcriptions lt
    WHERE lt.lead_id = match_lead_id
    ORDER BY lt.meeting_date DESC
    LIMIT match_count;
  END IF;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.match_lead_transcription_chunks TO authenticated;

-- Fix ai_usage_logs insert policy - drop and recreate with correct permissions
DROP POLICY IF EXISTS "Allow insert usage logs" ON ai_usage_logs;
DROP POLICY IF EXISTS "Service role can insert ai_usage_logs" ON ai_usage_logs;

-- Create policy that allows any authenticated user to insert their own logs
CREATE POLICY "Users can insert their own ai_usage_logs"
  ON ai_usage_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Notify PostgREST to reload schema cache
NOTIFY pgrst, 'reload schema';