-- Create the RPC function for client transcription chunks search (used by ai-chat-proxy)
DROP FUNCTION IF EXISTS public.match_transcription_chunks(text, uuid, double precision, integer);

CREATE OR REPLACE FUNCTION public.match_transcription_chunks(
  query_embedding text,
  match_client_id uuid,
  match_threshold double precision DEFAULT 0.3,
  match_count integer DEFAULT 30
)
RETURNS TABLE (
  id uuid,
  client_id uuid,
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
  -- Prefer vector chunks table if present
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' AND table_name = 'transcription_chunks'
  ) THEN
    RETURN QUERY
    SELECT
      tc.id,
      tc.client_id,
      tc.origin_transcription_id,
      tc.chunk_content,
      tc.chunk_index,
      1 - (tc.embedding::vector <=> query_embedding::vector) as similarity
    FROM transcription_chunks tc
    WHERE tc.client_id = match_client_id
      AND 1 - (tc.embedding::vector <=> query_embedding::vector) > match_threshold
    ORDER BY similarity DESC
    LIMIT match_count;
  ELSE
    -- Fallback: return whole transcriptions
    RETURN QUERY
    SELECT
      ct.id,
      ct.client_id,
      ct.id as origin_transcription_id,
      CONCAT('[', ct.title, '] ', ct.transcript_text) as chunk_content,
      0 as chunk_index,
      1.0::double precision as similarity
    FROM client_transcriptions ct
    WHERE ct.client_id = match_client_id
    ORDER BY ct.meeting_date DESC
    LIMIT match_count;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.match_transcription_chunks TO authenticated;

-- Reload schema cache
NOTIFY pgrst, 'reload schema';