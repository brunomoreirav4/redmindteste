import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Bot, Send, Loader2, Trash2, Sparkles, FileText, Search } from 'lucide-react';
import { useAIChat } from '@/hooks/useAIChat';
import { useCurrentUserAILimits } from '@/hooks/useAIUsage';
import { AIProvider, AIChatMode, PROVIDER_DISPLAY_NAMES, formatBRL, convertUsdToBrl } from '@/types/ai';
import { cn } from '@/lib/utils';

interface ClientAIChatProps {
  clientId: string;
  clientName: string;
}

export function ClientAIChat({ clientId, clientName }: ClientAIChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<AIChatMode>('summary');
  const [selectedProvider, setSelectedProvider] = useState<AIProvider>('google');
  const [inputValue, setInputValue] = useState('');

  const { data: limits } = useCurrentUserAILimits();

  const {
    messages: summaryMessages,
    isLoading: summaryLoading,
    streamingContent: summaryStreaming,
    sendMessage: sendSummary,
    clearMessages: clearSummary,
  } = useAIChat({ clientId, mode: 'summary', provider: selectedProvider });

  const {
    messages: transcriptionMessages,
    isLoading: transcriptionLoading,
    streamingContent: transcriptionStreaming,
    sendMessage: sendTranscription,
    clearMessages: clearTranscription,
  } = useAIChat({ clientId, mode: 'transcription' });

  const {
    messages: searchMessages,
    isLoading: searchLoading,
    streamingContent: searchStreaming,
    sendMessage: sendSearch,
    clearMessages: clearSearch,
  } = useAIChat({ clientId, mode: 'perplexity_search' });

  const currentMessages = activeTab === 'summary' ? summaryMessages : activeTab === 'transcription' ? transcriptionMessages : searchMessages;
  const currentLoading = activeTab === 'summary' ? summaryLoading : activeTab === 'transcription' ? transcriptionLoading : searchLoading;
  const currentStreaming = activeTab === 'summary' ? summaryStreaming : activeTab === 'transcription' ? transcriptionStreaming : searchStreaming;
  const clearCurrent = activeTab === 'summary' ? clearSummary : activeTab === 'transcription' ? clearTranscription : clearSearch;

  const handleSend = () => {
    if (!inputValue.trim() || currentLoading) return;

    if (activeTab === 'summary') {
      sendSummary(inputValue);
    } else if (activeTab === 'transcription') {
      sendTranscription(inputValue);
    } else {
      sendSearch(inputValue);
    }

    setInputValue('');
  };

  // Converter tokens para R$ estimado
  const tokensToEstimatedBrl = (tokens: number): number => {
    const costUsd = (tokens / 1000) * 0.002;
    return convertUsdToBrl(costUsd);
  };

  const usagePercentage = limits ? (limits.current_month_usage / limits.monthly_token_limit) * 100 : 0;
  const usageBrl = limits ? formatBRL(tokensToEstimatedBrl(limits.current_month_usage)) : 'R$ 0,00';
  const limitBrl = limits ? formatBRL(tokensToEstimatedBrl(limits.monthly_token_limit)) : 'R$ 1,20';

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <Bot className="h-4 w-4" />
          Chat IA
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:w-[540px] sm:max-w-xl p-0 flex flex-col">
        <SheetHeader className="p-4 border-b">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2">
              <Bot className="h-5 w-5 text-primary" />
              Chat IA - {clientName}
            </SheetTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {usageBrl} / {limitBrl}
              </Badge>
            </div>
          </div>
          <Progress value={usagePercentage} className="h-1" />
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as AIChatMode)} className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid grid-cols-3 mx-4 mt-2">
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
              <div className="px-4 py-2 border-b">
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
                  Responde com base nos dados do cliente
                </p>
              </div>
            </TabsContent>

            <TabsContent value="transcription" className="flex flex-col m-0 data-[state=inactive]:hidden">
              <div className="px-4 py-2 border-b">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">Gemini Flash (RAG)</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Busca nas transcrições de reuniões
                </p>
              </div>
            </TabsContent>

            <TabsContent value="perplexity_search" className="flex flex-col m-0 data-[state=inactive]:hidden">
              <div className="px-4 py-2 border-b">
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
                <div className="flex flex-col justify-start p-4 space-y-4 min-h-full">
                  {currentMessages.length === 0 && !currentStreaming ? (
                    <div className="text-center text-muted-foreground py-8">
                      <Bot className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p className="text-sm">
                        {activeTab === 'summary' && 'Faça perguntas sobre o cliente'}
                        {activeTab === 'transcription' && 'Pergunte sobre as transcrições'}
                        {activeTab === 'perplexity_search' && 'Pesquise informações na web'}
                      </p>
                    </div>
                  ) : null}

                {currentMessages.map((msg, idx) => (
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

                {currentStreaming && (
                  <div className="flex justify-start">
                    <div className="max-w-[85%] rounded-lg px-3 py-2 text-sm bg-muted">
                      <p className="whitespace-pre-wrap">{currentStreaming}</p>
                      <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-1" />
                    </div>
                  </div>
                )}

                  {currentLoading && !currentStreaming && (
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
            <div className="p-4 border-t">
              <div className="flex gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearCurrent}
                  disabled={currentMessages.length === 0}
                  className="shrink-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <Textarea
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={
                    activeTab === 'summary' ? 'Pergunte sobre o cliente...' :
                    activeTab === 'transcription' ? 'Pergunte sobre as reuniões...' :
                    'Pesquise na web...'
                  }
                  className="min-h-[60px] max-h-[120px] resize-none"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSend();
                    }
                  }}
                />
                <Button
                  onClick={handleSend}
                  disabled={!inputValue.trim() || currentLoading}
                  className="shrink-0"
                >
                  {currentLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </div>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}
