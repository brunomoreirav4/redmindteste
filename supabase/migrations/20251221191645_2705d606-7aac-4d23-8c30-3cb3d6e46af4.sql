-- Create function to search lead transcription chunks by vector similarity
CREATE OR REPLACE FUNCTION match_lead_transcription_chunks(
  query_embedding text,
  match_lead_id uuid,
  match_threshold float DEFAULT 0.5,
  match_count int DEFAULT 10
)
RETURNS TABLE (
  id uuid,
  lead_id uuid,
  origin_transcription_id uuid,
  chunk_content text,
  chunk_index int,
  similarity float
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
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
END;
$$;