import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const CHUNK_SIZE = 500; // tokens aproximados por chunk

function chunkText(text: string, maxChunkSize: number = CHUNK_SIZE): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let currentChunk = '';
  let currentTokens = 0;

  for (const sentence of sentences) {
    const sentenceTokens = Math.ceil(sentence.length / 4); // estimativa: 4 chars = 1 token
    
    if (currentTokens + sentenceTokens > maxChunkSize && currentChunk) {
      chunks.push(currentChunk.trim());
      currentChunk = sentence;
      currentTokens = sentenceTokens;
    } else {
      currentChunk += (currentChunk ? ' ' : '') + sentence;
      currentTokens += sentenceTokens;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

async function generateEmbedding(text: string, openAIKey: string): Promise<number[]> {
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openAIKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: text,
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    console.error('OpenAI Embedding error:', error);
    throw new Error(`OpenAI API error: ${response.status}`);
  }

  const data = await response.json();
  return data.data[0].embedding;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { transcription_id, user_id, type = 'client' } = await req.json();

    if (!transcription_id) {
      return new Response(
        JSON.stringify({ error: 'transcription_id é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const openAIKey = Deno.env.get('OPENAI_API_KEY')!;

    console.log(`Processing ${type} transcription ${transcription_id}`);
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Determinar tabelas baseado no tipo
    const transcriptionsTable = type === 'lead' ? 'lead_transcriptions' : 'client_transcriptions';
    const chunksTable = type === 'lead' ? 'lead_transcription_chunks' : 'transcription_chunks';
    const idField = type === 'lead' ? 'lead_id' : 'client_id';

    // Buscar transcrição
    const { data: transcription, error: fetchError } = await supabase
      .from(transcriptionsTable)
      .select('*')
      .eq('id', transcription_id)
      .single();

    if (fetchError || !transcription) {
      console.error('Error fetching transcription:', fetchError);
      return new Response(
        JSON.stringify({ error: 'Transcrição não encontrada' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verificar se já foi processada
    if (transcription.is_vectorized) {
      return new Response(
        JSON.stringify({ message: 'Transcrição já foi vetorizada', already_processed: true }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const entityId = type === 'lead' ? transcription.lead_id : transcription.client_id;
    console.log(`Processing transcription for ${type} ${entityId}`);

    // Quebrar texto em chunks
    const chunks = chunkText(transcription.transcript_text);
    console.log(`Created ${chunks.length} chunks`);

    let totalTokensUsed = 0;

    // Processar cada chunk
    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const estimatedTokens = Math.ceil(chunk.length / 4);
      totalTokensUsed += estimatedTokens;

      // Gerar embedding
      const embedding = await generateEmbedding(chunk, openAIKey);

      // Inserir chunk com embedding
      const insertData: Record<string, unknown> = {
        [idField]: entityId,
        origin_transcription_id: transcription_id,
        chunk_content: chunk,
        chunk_index: i,
        embedding: JSON.stringify(embedding),
      };

      const { error: insertError } = await supabase
        .from(chunksTable)
        .insert(insertData);

      if (insertError) {
        console.error(`Error inserting chunk ${i}:`, insertError);
        throw insertError;
      }
    }

    // Marcar transcrição como vetorizada
    const { error: updateError } = await supabase
      .from(transcriptionsTable)
      .update({ is_vectorized: true })
      .eq('id', transcription_id);

    if (updateError) {
      console.error('Error updating transcription:', updateError);
      throw updateError;
    }

    // Registrar uso de tokens
    const costEstimate = (totalTokensUsed / 1000) * 0.00002; // text-embedding-3-small cost

    // Usar user_id passado ou created_by da transcrição como fallback
    const effectiveUserId = user_id || transcription.created_by;

    if (effectiveUserId) {
      console.log(`Logging AI usage for user: ${effectiveUserId}`);
      
      const logData: Record<string, unknown> = {
        user_id: effectiveUserId,
        feature_used: 'embedding',
        model_used: 'text-embedding-3-small',
        provider: 'openai',
        input_tokens: totalTokensUsed,
        output_tokens: 0,
        cost_estimate: costEstimate,
      };

      // Adicionar referência ao cliente ou lead
      if (type === 'lead') {
        logData.lead_id = entityId;
      } else {
        logData.client_id = entityId;
      }

      const { error: logError } = await supabase
        .from('ai_usage_logs')
        .insert(logData);

      if (logError) {
        console.error('Error logging AI usage:', logError);
      }

      // Atualizar uso mensal do usuário
      const { error: rpcError } = await supabase.rpc('increment_user_token_usage', {
        p_user_id: effectiveUserId,
        p_tokens: totalTokensUsed,
      });

      if (rpcError) {
        console.error('Error updating user token usage:', rpcError);
      }
    } else {
      console.log('No user_id available, skipping usage logging');
    }

    console.log(`Successfully processed ${chunks.length} chunks, ${totalTokensUsed} tokens used`);

    return new Response(
      JSON.stringify({
        success: true,
        chunks_created: chunks.length,
        tokens_used: totalTokensUsed,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in process-transcription:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
