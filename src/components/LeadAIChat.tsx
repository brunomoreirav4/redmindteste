import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Bot, Send, Loader2, Trash2, Sparkles, FileText, Search, Brain } from 'lucide-react';
import { useCurrentUserAILimits } from '@/hooks/useAIUsage';
import { AIProvider, AIChatMode } from '@/types/ai';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface LeadAIChatProps {
  leadId: string;
  leadName: string;
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function LeadAIChat({ leadId, leadName }: LeadAIChatProps) {
  const [activeTab, setActiveTab] = useState<AIChatMode>('summary');
  const [selectedProvider, setSelectedProvider] = useState<AIProvider>('google');
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const { data: limits } = useCurrentUserAILimits();

  const handleSend = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    try {
      // Obter user_id para enviar junto
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Usuário não autenticado');
        setIsLoading(false);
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
            lead_id: leadId,
            prompt: userMessage,
            mode: activeTab,
            provider: activeTab === 'perplexity_search' ? 'perplexity' : selectedProvider,
            user_id: user.id,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro na API');
      }

      // Streaming response
      const reader = response.body?.getReader();
      if (!reader) throw new Error('Stream não disponível');

      const decoder = new TextDecoder();
      let assistantContent = '';

      // Adicionar mensagem vazia do assistente
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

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
                assistantContent += parsed.content;
                setMessages(prev => {
                  const newMessages = [...prev];
                  newMessages[newMessages.length - 1] = {
                    role: 'assistant',
                    content: assistantContent,
                  };
                  return newMessages;
                });
              }
            } catch (e) {
              // Ignorar erros de parsing
            }
          }
        }
      }
    } catch (error: any) {
      console.error('Erro ao enviar mensagem:', error);
      toast.error(error.message || 'Erro ao processar mensagem');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Erro ao processar sua mensagem. Tente novamente.' }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearMessages = () => setMessages([]);

  const usagePercentage = limits ? (limits.current_month_usage / limits.monthly_token_limit) * 100 : 0;
  const formattedUsage = limits ? `${(limits.current_month_usage / 1000).toFixed(1)}k` : '0';
  const formattedLimit = limits ? `${(limits.monthly_token_limit / 1000).toFixed(0)}k` : '100k';

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-3 border-b">
        <div className="flex items-center gap-2">
          <Bot className="h-5 w-5 text-primary" />
          <span className="font-medium">Chat IA - {leadName}</span>
        </div>
        <Badge variant="outline" className="text-xs">
          {formattedUsage} / {formattedLimit}
        </Badge>
      </div>
      <Progress value={usagePercentage} className="h-1" />

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as AIChatMode)} className="flex-1 flex flex-col min-h-0">
        <TabsList className="grid grid-cols-3 mx-3 mt-2">
          <TabsTrigger value="summary" className="gap-1 text-xs">
            <Sparkles className="h-3 w-3" />
            Resumo
          </TabsTrigger>
          <TabsTrigger value="transcription" className="gap-1 text-xs">
            <FileText className="h-3 w-3" />
            Transcrições
          </TabsTrigger>
          <TabsTrigger value="perplexity_search" className="gap-1 text-xs">
            <Search className="h-3 w-3" />
            Pesquisa
          </TabsTrigger>
        </TabsList>

        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <TabsContent value="summary" className="flex flex-col m-0 data-[state=inactive]:hidden">
            <div className="px-3 py-2 border-b">
              <Select value={selectedProvider} onValueChange={(v) => setSelectedProvider(v as AIProvider)}>
                <SelectTrigger className="h-8">
                  <SelectValue placeholder="Selecione o modelo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="openai">OpenAI (GPT-4o)</SelectItem>
                  <SelectItem value="anthropic">Claude Sonnet</SelectItem>
                  <SelectItem value="google">Gemini Flash</SelectItem>
                  <SelectItem value="perplexity">Perplexity Sonar</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">
                Responde com base nos dados do lead
              </p>
            </div>
          </TabsContent>

          <TabsContent value="transcription" className="flex flex-col m-0 data-[state=inactive]:hidden">
            <div className="px-3 py-2 border-b">
              <div className="flex items-center gap-2">
                <Brain className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Gemini Flash (RAG)</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Busca nas transcrições de ligações
              </p>
            </div>
          </TabsContent>

          <TabsContent value="perplexity_search" className="flex flex-col m-0 data-[state=inactive]:hidden">
            <div className="px-3 py-2 border-b">
              <div className="flex items-center gap-2">
                <Search className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">Perplexity Sonar Pro</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Pesquisa informações na web em tempo real
              </p>
            </div>
          </TabsContent>

          {/* Messages Area */}
          <div className="flex-1 h-0 min-h-0 overflow-hidden">
            <ScrollArea className="h-full">
              <div className="flex flex-col justify-start p-3 space-y-3 min-h-full">
                {messages.length === 0 ? (
                  <div className="text-center text-muted-foreground py-8">
                    <Bot className="h-12 w-12 mx-auto mb-2 opacity-20" />
                    <p className="text-sm">
                      {activeTab === 'summary' && 'Faça perguntas sobre o lead'}
                      {activeTab === 'transcription' && 'Pergunte sobre as ligações'}
                      {activeTab === 'perplexity_search' && 'Pesquise informações na web'}
                    </p>
                  </div>
                ) : null}

              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={cn(
                    'flex',
                    msg.role === 'user' ? 'justify-end' : 'justify-start'
                  )}
                >
                  <div
                    className={cn(
                      'max-w-[85%] rounded-lg px-3 py-2 text-sm',
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                  </div>
                </div>
              ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-2 bg-muted rounded-lg px-3 py-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span className="text-sm text-muted-foreground">Pensando...</span>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          </div>

          {/* Input Area */}
          <div className="p-3 border-t">
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={clearMessages}
                disabled={messages.length === 0}
                className="shrink-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <Textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  activeTab === 'summary' ? 'Pergunte sobre o lead...' :
                  activeTab === 'transcription' ? 'Pergunte sobre as ligações...' :
                  'Pesquise na web...'
                }
                className="min-h-[50px] max-h-[100px] resize-none"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
              />
              <Button
                onClick={handleSend}
                disabled={!inputValue.trim() || isLoading}
                className="shrink-0"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </Tabs>
    </div>
  );
}