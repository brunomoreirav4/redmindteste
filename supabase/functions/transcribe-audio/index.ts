import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Custo Whisper: $0.006 por minuto
const WHISPER_COST_PER_MINUTE = 0.006;

const BANT_PROMPT = `A partir da transcrição da conversa entre o SDR e o potencial cliente, extraia e organize as informações no seguinte modelo. Interprete a conversa com inteligência comercial — vá além das respostas diretas, identifique entrelinhas e demonstre domínio de marketing e vendas de alta performance. A estrutura deve conter:

👤 Informações Iniciais
Nome do SDR:
Nome da Empresa (Lead):
Nome da Pessoa da Empresa e Cargo:

🧩 Resumo BANT

💰 Budget:
Qual o faturamento aproximado?
Qual o orçamento atual de marketing/mídia?
Qual o ticket médio, número de vendas ou CAC estimado?

👤 Authority:
Quem é o decisor?
Há outros influenciadores ou participantes envolvidos?
Alguém será convidado para a próxima reunião?

📌 Need:
Quais são os desafios explícitos e implícitos?
O que a empresa deseja resolver com marketing e vendas?

⏰ Timing:
Existe senso de urgência?
Há uma janela clara de início do projeto?
Mencionaram mês de decisão ou algo que indica timing?

📣 Recado para o Closer
Escreva um texto motivacional e estratégico para quem vai conduzir a próxima reunião. Destaque se o lead é quente, se já entendeu os produtos, se está no timing certo e se há espaço para venda. Use um tom direto e empolgante, com leitura rápida.

🏢 Demais Informações
Resuma aqui o que for relevante sobre o segmento, modelo de negócio, diferenciais, geografia, tipo de público-alvo, se a empresa já trabalhou com agência ou time interno, histórico de marketing e vendas, etc.

🎯 Objetivos Desejados
O que o lead busca atingir? Pode ser escalar vendas, estruturação digital, previsibilidade, redução de dependência de canais, expansão territorial, etc.

📢 Cenário Atual de Marketing
Time interno ou agência?
Canais utilizados (Google, Meta, Social, SEO, etc.)
Verba de mídia paga
Métricas de sucesso (se mencionadas)
Nível de autonomia e controle da operação atual

💼 Cenário Atual de Vendas
Estrutura (representantes, inside sales, SDRs, closers, etc.)
Volume de vendas atual
Utilizam CRM? Como acompanham o funil?
Como chegam os leads? Algum processo já validado?

😖 Principais Desafios / Dores
Liste de forma clara e objetiva as dores relatadas (ou percebidas): falta de previsibilidade, não escalam, agência passiva, leads ruins, baixa conversão, ausência de processos, etc.

🚧 Possíveis Objeções e Como Quebrar
Organize em formato de tabela:
Objeção Provável | Como Quebrar com Argumento Consultivo

📊 Avaliação da Qualificação (Nota + Feedback)
Dê uma nota de 0 a 10 para a qualificação feita pelo SDR, considerando os seguintes critérios:
- Profundidade e quantidade das informações extraídas
- Clareza na explicação dos produtos da V4
- Tentativa de trazer o decisor ou outros stakeholders
- Quebra de objeções e condução da conversa
- Linguagem, rapport e conexão com o lead
- Senso de urgência gerado

Formato de resposta:
Nota: X.X / 10
Pontos fortes: (liste os principais acertos)
Pontos de melhoria: (liste onde poderia ter evoluído)

A informações devem ser geradas exatamente na ordem acima.`;

async function generateBANT(transcription: string, googleApiKey: string): Promise<string> {
  console.log('Generating BANT analysis...');
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${googleApiKey}`;
  
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        { 
          role: 'user', 
          parts: [{ text: `${BANT_PROMPT}\n\n--- TRANSCRIÇÃO DA CONVERSA ---\n\n${transcription}` }] 
        }
      ],
      generationConfig: {
        maxOutputTokens: 8192,
        temperature: 0.7,
      }
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const data = await response.json();
  const bantAnalysis = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  
  console.log(`BANT generated: ${bantAnalysis.length} characters`);
  return bantAnalysis;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { audio_url, lead_id, user_id, file_name } = await req.json();

    if (!audio_url || !lead_id || !user_id) {
      return new Response(
        JSON.stringify({ error: 'audio_url, lead_id e user_id são obrigatórios' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const openAIKey = Deno.env.get('OPENAI_API_KEY')!;
    const googleApiKey = Deno.env.get('GOOGLE_API_KEY')!;

    console.log(`Transcribing audio for lead ${lead_id}, user ${user_id}`);

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Baixar o áudio
    console.log('Downloading audio from:', audio_url);
    const audioResponse = await fetch(audio_url);
    if (!audioResponse.ok) {
      throw new Error(`Failed to download audio: ${audioResponse.status}`);
    }

    const audioBlob = await audioResponse.blob();
    const audioSize = audioBlob.size;
    console.log(`Audio size: ${audioSize} bytes`);

    // Estimar duração (aproximado: 1MB = ~1 minuto para áudio comprimido)
    const estimatedMinutes = Math.max(1, Math.ceil(audioSize / (1024 * 1024)));
    console.log(`Estimated duration: ${estimatedMinutes} minutes`);

    // Criar FormData para enviar ao Whisper
    const formData = new FormData();
    formData.append('file', audioBlob, file_name || 'audio.mp3');
    formData.append('model', 'whisper-1');
    formData.append('language', 'pt');
    formData.append('response_format', 'text');

    // Enviar para OpenAI Whisper
    console.log('Sending to Whisper API...');
    const whisperResponse = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIKey}`,
      },
      body: formData,
    });

    if (!whisperResponse.ok) {
      const errorText = await whisperResponse.text();
      console.error('Whisper API error:', errorText);
      throw new Error(`Whisper API error: ${whisperResponse.status}`);
    }

    const transcriptionText = await whisperResponse.text();
    console.log(`Transcription received: ${transcriptionText.length} characters`);

    // Calcular custo Whisper
    const whisperCost = estimatedMinutes * WHISPER_COST_PER_MINUTE;
    const tokensEstimate = Math.ceil(transcriptionText.length / 4);

    // Registrar uso de IA para transcrição
    console.log(`Logging AI usage for transcription: ${estimatedMinutes} min, cost: $${whisperCost.toFixed(4)}`);
    await supabase
      .from('ai_usage_logs')
      .insert({
        user_id,
        lead_id,
        feature_used: 'transcription',
        model_used: 'whisper-1',
        provider: 'openai',
        input_tokens: tokensEstimate,
        output_tokens: 0,
        cost_estimate: whisperCost,
      });

    // Atualizar uso mensal do usuário
    await supabase.rpc('increment_user_token_usage', {
      p_user_id: user_id,
      p_tokens: tokensEstimate,
    });

    // ========== GERAR BANT AUTOMATICAMENTE ==========
    let bantAnalysis = '';
    let bantCost = 0;
    
    try {
      bantAnalysis = await generateBANT(transcriptionText, googleApiKey);
      
      // Calcular custo estimado Gemini (muito barato)
      const bantInputTokens = Math.ceil((BANT_PROMPT.length + transcriptionText.length) / 4);
      const bantOutputTokens = Math.ceil(bantAnalysis.length / 4);
      bantCost = (bantInputTokens / 1000) * 0.000075 + (bantOutputTokens / 1000) * 0.0003;

      // Registrar uso de IA para BANT
      await supabase
        .from('ai_usage_logs')
        .insert({
          user_id,
          lead_id,
          feature_used: 'bant_generation',
          model_used: 'gemini-2.0-flash',
          provider: 'google',
          input_tokens: bantInputTokens,
          output_tokens: bantOutputTokens,
          cost_estimate: bantCost,
        });

      // Atualizar campo BANT no lead
      const { error: updateError } = await supabase
        .from('leads')
        .update({ bant: bantAnalysis })
        .eq('id', lead_id);

      if (updateError) {
        console.error('Error updating lead BANT:', updateError);
      } else {
        console.log('Lead BANT updated successfully');
      }

      // Atualizar uso mensal
      await supabase.rpc('increment_user_token_usage', {
        p_user_id: user_id,
        p_tokens: bantInputTokens + bantOutputTokens,
      });

    } catch (bantError) {
      console.error('Error generating BANT:', bantError);
      // Não falhar toda a operação se BANT falhar
    }

    console.log('Transcription and BANT completed successfully');

    return new Response(
      JSON.stringify({
        success: true,
        transcription: transcriptionText,
        bant: bantAnalysis,
        estimated_minutes: estimatedMinutes,
        cost_estimate: whisperCost + bantCost,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in transcribe-audio:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro interno';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
