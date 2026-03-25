import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AIChatMessage, AIChatMode, AIProvider, AIModel } from '@/types/ai';
import { toast } from 'sonner';

interface UseAIChatOptions {
  clientId: string;
  mode: AIChatMode;
  provider?: AIProvider;
  model?: AIModel;
}

export const useAIChat = ({ clientId, mode, provider, model }: UseAIChatOptions) => {
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');

  const sendMessage = useCallback(async (prompt: string) => {
    if (!prompt.trim()) return;

    const userMessage: AIChatMessage = { role: 'user', content: prompt };
    setMessages(prev => [...prev, userMessage]);
    setIsLoading(true);
    setStreamingContent('');

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Usuário não autenticado');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-chat-proxy`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            client_id: clientId,
            prompt,
            mode,
            provider,
            model,
            user_id: user.id,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        if (response.status === 429) {
          toast.error('Limite de uso excedido. Tente novamente mais tarde.');
        } else if (response.status === 402) {
          toast.error('Limite mensal de tokens atingido.');
        } else {
          toast.error(errorData.error || 'Erro ao processar solicitação');
        }
        setIsLoading(false);
        return;
      }

      // Handle streaming response
      if (response.body) {
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let accumulatedContent = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') continue;

              try {
                const parsed = JSON.parse(data);
                if (parsed.content) {
                  accumulatedContent += parsed.content;
                  setStreamingContent(accumulatedContent);
                }
                if (parsed.error) {
                  toast.error(parsed.error);
                }
              } catch (e) {
                // Partial JSON, continue accumulating
              }
            }
          }
        }

        if (accumulatedContent) {
          const assistantMessage: AIChatMessage = {
            role: 'assistant',
            content: accumulatedContent,
          };
          setMessages(prev => [...prev, assistantMessage]);
        }
      }
    } catch (error) {
      console.error('AI Chat error:', error);
      toast.error('Erro ao conectar com a IA');
    } finally {
      setIsLoading(false);
      setStreamingContent('');
    }
  }, [clientId, mode, provider, model]);

  const clearMessages = useCallback(() => {
    setMessages([]);
  }, []);

  return {
    messages,
    isLoading,
    streamingContent,
    sendMessage,
    clearMessages,
  };
};
