import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ChatRequest {
  client_id?: string;
  lead_id?: string;
  prompt: string;
  mode: 'summary' | 'transcription' | 'perplexity_search';
  provider?: 'openai' | 'anthropic' | 'google' | 'perplexity';
  model?: string;
  user_id: string;
}

async function getClientContext(supabase: any, clientId: string) {
  const { data: client } = await supabase
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .single();

  if (!client) return '';

  return `
Cliente: ${client.name}
Tipo: ${client.type}
Status: ${client.status}
Gestor: ${client.manager || 'N/A'}
Metas: ${client.metas || 'N/A'}
O que vende: ${client.vende || 'N/A'}
Diferenciais: ${client.diferenciais || 'N/A'}
Informações gerais: ${client.info_gerais || 'N/A'}
Público alvo: ${client.publico_alvo || 'N/A'}
ICP: ${client.icp || 'N/A'}
Dores: ${client.dores || 'N/A'}
Desejos: ${client.desejos || 'N/A'}
Persona: ${client.persona || 'N/A'}
Forças: ${client.forcas || 'N/A'}
Fraquezas: ${client.fraquezas || 'N/A'}
Oportunidades: ${client.oportunidades || 'N/A'}
Ameaças: ${client.ameacas || 'N/A'}
Resultados esperados: ${client.resultados_esperados || 'N/A'}
  `.trim();
}

async function generateQueryEmbedding(text: string, openAIKey: string): Promise<number[]> {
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
    throw new Error('Failed to generate embedding');
  }

  const data = await response.json();
  return data.data[0].embedding;
}

async function searchTranscriptions(supabase: any, entityId: string, queryEmbedding: number[], type: 'client' | 'lead') {
  // Usar RPC com vetores para ambos (client e lead)
  const rpcName = type === 'lead' ? 'match_lead_transcription_chunks' : 'match_transcription_chunks';
  const matchIdParam = type === 'lead' ? 'match_lead_id' : 'match_client_id';
  
  console.log(`Searching ${type} transcriptions via RPC ${rpcName} for entity:`, entityId);

  const { data, error } = await supabase.rpc(rpcName, {
    query_embedding: JSON.stringify(queryEmbedding),
    [matchIdParam]: entityId,
    match_threshold: 0.3, // Reduzido de 0.5 para capturar mais resultados
    match_count: 30, // Aumentado de 10 para buscar mais chunks
  });

  if (error) {
    console.error(`Error searching ${type} transcriptions via RPC:`, error);
    
    // Fallback: busca direta se RPC falhar (ex: tabela vazia, extensão não habilitada)
    if (type === 'lead') {
      console.log('Fallback: fetching ALL lead transcriptions directly...');
      const { data: fallbackData, error: fallbackError } = await supabase
        .from('lead_transcriptions')
        .select('id, title, transcript_text, meeting_date')
        .eq('lead_id', entityId)
        .order('meeting_date', { ascending: false })
        .limit(20); // Aumentado de 5 para 20

      if (fallbackError) {
        console.error('Fallback error:', fallbackError);
        return [];
      }

      console.log(`Fallback found ${fallbackData?.length || 0} transcriptions`);
      
      // Log detalhado das transcrições encontradas
      (fallbackData || []).forEach((t: any, i: number) => {
        console.log(`  [${i}] ${t.title}: ${(t.transcript_text || '').length} chars`);
      });
      
      return (fallbackData || []).map((t: any) => ({
        chunk_content: `[${t.title || 'Transcrição'}]\n${t.transcript_text || ''}`
      }));
    }
    return [];
  }

  console.log(`RPC found ${data?.length || 0} chunks`);
  return data || [];
}

async function getLeadContext(supabase: any, leadId: string) {
  const { data: lead } = await supabase
    .from('leads')
    .select('*')
    .eq('id', leadId)
    .single();

  if (!lead) return '';

  return `
Lead: ${lead.nome}
Empresa: ${lead.empresa || 'N/A'}
Email: ${lead.email || 'N/A'}
Telefone: ${lead.telefone || 'N/A'}
Status: ${lead.status || 'N/A'}
Origem: ${lead.origin || 'N/A'}
Closer: ${lead.closer || 'N/A'}
SDR: ${lead.sdr || 'N/A'}
BDR: ${lead.bdr || 'N/A'}
Ticket: ${lead.ticket || 'N/A'}
BANT: ${lead.bant || 'N/A'}
Resumo: ${lead.resumo_cliente || 'N/A'}
  `.trim();
}

async function callOpenAI(prompt: string, systemPrompt: string, model: string, apiKey: string) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      stream: true,
    }),
  });

  return response;
}

async function callAnthropic(prompt: string, systemPrompt: string, model: string, apiKey: string) {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'claude-sonnet-4-5-20250514',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: prompt }],
      stream: true,
    }),
  });

  return response;
}

async function callGemini(prompt: string, systemPrompt: string, model: string, apiKey: string) {
  // Usar Google AI Studio API diretamente
  const modelName = model?.replace('google/', '') || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:streamGenerateContent?key=${apiKey}&alt=sse`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        { role: 'user', parts: [{ text: prompt }] }
      ],
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      generationConfig: {
        maxOutputTokens: 4096,
      }
    }),
  });

  return response;
}

async function callPerplexity(prompt: string, systemPrompt: string, model: string, apiKey: string) {
  const response = await fetch('https://api.perplexity.ai/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'sonar-pro',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      stream: true,
    }),
  });

  return response;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { client_id, lead_id, prompt, mode, provider, model, user_id }: ChatRequest = await req.json();

    // Verificar se temos pelo menos um ID (client ou lead)
    const entityId = client_id || lead_id;
    const entityType: 'client' | 'lead' = lead_id ? 'lead' : 'client';

    if (!entityId || !prompt || !mode || !user_id) {
      return new Response(
        JSON.stringify({ error: 'Parâmetros obrigatórios faltando (client_id ou lead_id, prompt, mode, user_id)' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    console.log(`Connecting to main Supabase for ${entityType}:`, entityId);

    // Verificar limite de tokens do usuário
    const { data: userProfile } = await supabase
      .from('profiles')
      .select('monthly_token_limit, current_month_usage')
      .eq('id', user_id)
      .single();

    if (userProfile) {
      const limit = userProfile.monthly_token_limit || 100000;
      const usage = userProfile.current_month_usage || 0;

      if (usage >= limit) {
        return new Response(
          JSON.stringify({ error: 'Limite mensal de tokens atingido' }),
          { status: 402, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    let systemPrompt = '';
    let finalPrompt = prompt;
    let selectedProvider = provider || 'google';
    let selectedModel = model;

    // Buscar contexto baseado no tipo de entidade
    const entityContext = entityType === 'lead' 
      ? await getLeadContext(supabase, entityId)
      : await getClientContext(supabase, entityId);

    const entityLabel = entityType === 'lead' ? 'LEAD' : 'CLIENTE';

    if (mode === 'summary') {
      systemPrompt = `Você é um assistente especializado em análise de ${entityType === 'lead' ? 'leads' : 'clientes'} para a V4 Company.
Use as informações abaixo para responder de forma precisa e útil.
Seja objetivo e direto nas respostas.

DADOS DO ${entityLabel}:
${entityContext}`;
    } else if (mode === 'transcription') {
      // Para transcrições, sempre usar Gemini
      selectedProvider = 'google';
      selectedModel = 'gemini-2.0-flash';

      // Usar embeddings para busca semântica (tanto para leads quanto clientes)
      const openAIKey = Deno.env.get('OPENAI_API_KEY')!;
      console.log(`Generating embedding for ${entityType} query:`, prompt.substring(0, 100));
      const queryEmbedding = await generateQueryEmbedding(prompt, openAIKey);
      const relevantChunks = await searchTranscriptions(supabase, entityId, queryEmbedding, entityType);

      const transcriptionContext = relevantChunks
        .map((chunk: any) => chunk.chunk_content)
        .join('\n\n---\n\n');

      systemPrompt = `Você é um assistente especializado em análise de transcrições de reuniões da V4 Company.
Use APENAS as transcrições fornecidas abaixo para responder. Se a informação não estiver nas transcrições, diga que não encontrou.
Cite trechos relevantes quando apropriado.

TRANSCRIÇÕES RELEVANTES:
${transcriptionContext || `Nenhuma transcrição encontrada para este ${entityType}.`}

DADOS DO ${entityLabel}:
${entityContext}`;
    } else if (mode === 'perplexity_search') {
      // Para busca web, sempre usar Perplexity
      selectedProvider = 'perplexity';
      selectedModel = 'sonar-pro';

      systemPrompt = `Você é um assistente de pesquisa especializado em marketing digital e vendas.
Busque informações atualizadas e relevantes para ajudar.
Forneça fontes quando possível.

CONTEXTO DO ${entityLabel}:
${entityContext}`;
    }

    // Selecionar API key e fazer chamada
    let apiKey: string;
    let response: Response;

    switch (selectedProvider) {
      case 'openai':
        apiKey = Deno.env.get('OPENAI_API_KEY')!;
        response = await callOpenAI(finalPrompt, systemPrompt, selectedModel || 'gpt-4o-mini', apiKey);
        break;
      case 'anthropic':
        apiKey = Deno.env.get('ANTHROPIC_API_KEY')!;
        response = await callAnthropic(finalPrompt, systemPrompt, selectedModel || 'claude-sonnet-4-5-20250514', apiKey);
        break;
      case 'perplexity':
        apiKey = Deno.env.get('PERPLEXITY_API_KEY')!;
        response = await callPerplexity(finalPrompt, systemPrompt, selectedModel || 'sonar-pro', apiKey);
        break;
      case 'google':
      default:
        apiKey = Deno.env.get('GOOGLE_API_KEY')!;
        response = await callGemini(finalPrompt, systemPrompt, selectedModel || 'gemini-2.0-flash', apiKey);
        break;
    }

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${selectedProvider} API error:`, errorText);
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: 'Rate limit excedido. Tente novamente em alguns segundos.' }),
          { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ error: `Erro na API ${selectedProvider}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Stream response back to client
    const encoder = new TextEncoder();
    let totalTokens = 0;
    let fullContent = '';

    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') continue;

                try {
                  const parsed = JSON.parse(data);
                  let content = '';

                  // Handle different API response formats
                  if (selectedProvider === 'anthropic') {
                    if (parsed.type === 'content_block_delta') {
                      content = parsed.delta?.text || '';
                    }
                  } else if (selectedProvider === 'google') {
                    // Google AI Studio format
                    content = parsed.candidates?.[0]?.content?.parts?.[0]?.text || '';
                  } else {
                    // OpenAI/Perplexity format
                    content = parsed.choices?.[0]?.delta?.content || '';
                  }

                  if (content) {
                    fullContent += content;
                    totalTokens += Math.ceil(content.length / 4);
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify({ content })}\n\n`));
                  }
                } catch (e) {
                  // Ignore parsing errors
                }
              }
            }
          }

          // Log usage after completion
          const estimatedInputTokens = Math.ceil((systemPrompt.length + finalPrompt.length) / 4);
          const estimatedOutputTokens = Math.ceil(fullContent.length / 4);
          const totalUsedTokens = estimatedInputTokens + estimatedOutputTokens;

          // Calculate cost estimate
          const costRates: Record<string, { input: number; output: number }> = {
            'gpt-4o': { input: 0.005, output: 0.015 },
            'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
            'claude-sonnet-4-5-20250514': { input: 0.003, output: 0.015 },
            'sonar-pro': { input: 0.003, output: 0.015 },
            'gemini-2.0-flash': { input: 0.000075, output: 0.0003 },
          };

          const modelKey = selectedModel || (selectedProvider === 'google' ? 'gemini-2.0-flash' : 'gpt-4o-mini');
          const rates = costRates[modelKey] || { input: 0.001, output: 0.002 };
          const costEstimate = (estimatedInputTokens / 1000) * rates.input + (estimatedOutputTokens / 1000) * rates.output;

          // Insert usage log
          console.log(`Logging AI usage for user ${user_id}, tokens: ${totalUsedTokens}, cost: $${costEstimate.toFixed(6)}`);
          
          const { error: logError } = await supabase.from('ai_usage_logs').insert({
            user_id,
            client_id: entityType === 'client' ? entityId : null,
            lead_id: entityType === 'lead' ? entityId : null,
            feature_used: mode,
            model_used: selectedModel || modelKey,
            provider: selectedProvider,
            input_tokens: estimatedInputTokens,
            output_tokens: estimatedOutputTokens,
            total_tokens: totalUsedTokens,
            cost_estimate: costEstimate,
          });

          if (logError) {
            console.error('Error inserting ai_usage_logs:', logError);
          } else {
            console.log('AI usage log inserted successfully');
          }

          // Update user's monthly usage
          const { error: updateError } = await supabase
            .from('profiles')
            .update({
              current_month_usage: (userProfile?.current_month_usage || 0) + totalUsedTokens,
            })
            .eq('id', user_id);
          
          if (updateError) {
            console.error('Error updating user monthly usage:', updateError);
          } else {
            console.log('User monthly usage updated successfully');
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          console.error('Stream error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error: unknown) {
    console.error('Error in ai-chat-proxy:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
