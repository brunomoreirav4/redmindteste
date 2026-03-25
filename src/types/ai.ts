export type AIProvider = 'openai' | 'anthropic' | 'google' | 'perplexity';

export type AIChatMode = 'summary' | 'transcription' | 'perplexity_search';

export type AIModel = 
  | 'gpt-4o' 
  | 'gpt-4o-mini'
  | 'claude-sonnet-4-5' 
  | 'claude-3-5-haiku'
  | 'gemini-2.0-flash' 
  | 'gemini-2.5-pro'
  | 'sonar' 
  | 'sonar-pro';

export interface AIUsageLog {
  id: string;
  user_id: string;
  client_id?: string;
  feature_used: string;
  model_used: string;
  provider: AIProvider;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cost_estimate: number;
  created_at: string;
}

export interface UserAILimits {
  monthly_token_limit: number;
  current_month_usage: number;
  usage_reset_date: string;
}

export interface TranscriptionChunk {
  id: string;
  client_id: string;
  origin_transcription_id: string;
  chunk_content: string;
  chunk_index: number;
  created_at: string;
}

export interface AIChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AIChatRequest {
  client_id: string;
  prompt: string;
  mode: AIChatMode;
  provider?: AIProvider;
  model?: AIModel;
}

export interface AIChatResponse {
  content: string;
  tokens_used: number;
  provider: AIProvider;
  model: AIModel;
}

export const PROVIDER_MODELS: Record<AIProvider, AIModel[]> = {
  openai: ['gpt-4o', 'gpt-4o-mini'],
  anthropic: ['claude-sonnet-4-5', 'claude-3-5-haiku'],
  google: ['gemini-2.0-flash', 'gemini-2.5-pro'],
  perplexity: ['sonar', 'sonar-pro'],
};

export const MODEL_DISPLAY_NAMES: Record<AIModel, string> = {
  'gpt-4o': 'GPT-4o',
  'gpt-4o-mini': 'GPT-4o Mini',
  'claude-sonnet-4-5': 'Claude Sonnet 4.5',
  'claude-3-5-haiku': 'Claude 3.5 Haiku',
  'gemini-2.0-flash': 'Gemini 2.0 Flash',
  'gemini-2.5-pro': 'Gemini 2.5 Pro',
  'sonar': 'Sonar',
  'sonar-pro': 'Sonar Pro',
};

export const PROVIDER_DISPLAY_NAMES: Record<AIProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  google: 'Google',
  perplexity: 'Perplexity',
};

// Cost estimates per 1000 tokens (in USD)
export const MODEL_COSTS: Record<AIModel, { input: number; output: number }> = {
  'gpt-4o': { input: 0.005, output: 0.015 },
  'gpt-4o-mini': { input: 0.00015, output: 0.0006 },
  'claude-sonnet-4-5': { input: 0.003, output: 0.015 },
  'claude-3-5-haiku': { input: 0.00025, output: 0.00125 },
  'gemini-2.0-flash': { input: 0.000075, output: 0.0003 },
  'gemini-2.5-pro': { input: 0.00125, output: 0.005 },
  'sonar': { input: 0.001, output: 0.001 },
  'sonar-pro': { input: 0.003, output: 0.015 },
};

// Conversão USD para BRL
export const USD_TO_BRL = 6.0;

// Custo Whisper (transcrição de áudio) - USD por minuto
export const WHISPER_COST_PER_MINUTE = 0.006;

// Helper para converter USD para BRL
export const convertUsdToBrl = (usd: number): number => usd * USD_TO_BRL;

// Formatar valor em R$
export const formatBRL = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};
