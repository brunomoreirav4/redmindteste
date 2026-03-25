import { useState, useMemo } from "react";
import { useMetaAdsInsights } from "@/hooks/useMetaAdsInsights";
import { useClients } from "@/hooks/useClients";
import { MetaAdsFilters } from "@/types/metaAds";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileDown, Filter, BarChart3, RefreshCw, X, ChevronDown, ChevronUp } from "lucide-react";
import { format, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { MetaAdsMetrics } from "@/components/MetaAdsMetrics";
import { MetaAdsCharts } from "@/components/MetaAdsCharts";

export default function MetaAds() {
  // Filtros unificados para sincronização entre abas
  const defaultDates = useMemo(() => {
    const today = new Date();
    today.setHours(today.getHours() - 3); // UTC-3
    const endDate = today.toISOString().split('T')[0];
    
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - 6);
    const startDate = startDateObj.toISOString().split('T')[0];
    
    return { startDate, endDate };
  }, []);
  
  // Estados de filtros
  const [commonFilters, setCommonFilters] = useState<{
    startDate?: string;
    endDate?: string;
    client_id?: string;
  }>(defaultDates);

  const [metaSpecificFilters, setMetaSpecificFilters] = useState<{
    campaign_name?: string;
    adset_name?: string;
    ad_name?: string;
  }>({});
  
  // Aplicar filtros
  const metaFilters: MetaAdsFilters = {
    ...commonFilters,
    ...metaSpecificFilters,
  };
  
  const [showFilters, setShowFilters] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  // Calcular período expandido para incluir período anterior (para comparação)
  const expandedMetaFilters: MetaAdsFilters = useMemo(() => {
    if (!commonFilters.startDate || !commonFilters.endDate) {
      return { ...commonFilters, ...metaSpecificFilters };
    }

    const start = new Date(commonFilters.startDate);
    const end = new Date(commonFilters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Calcular data de início do período anterior
    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - daysDiff);
    const expandedStartDate = prevStart.toISOString().split('T')[0];

    return {
      ...commonFilters,
      ...metaSpecificFilters,
      startDate: expandedStartDate, // Buscar desde o início do período anterior
      endDate: commonFilters.endDate, // Até o fim do período atual
    };
  }, [commonFilters, metaSpecificFilters]);
  
  const { data: metaInsights, isLoading: metaLoading, refetch: refetchMeta } = useMetaAdsInsights(expandedMetaFilters);
  const { data: clients } = useClients();

  const insights = metaInsights;
  const isLoading = metaLoading;
  const filters = commonFilters;
  const setFilters = setCommonFilters;
  
  const sortedClients = clients?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];

  const formatCurrency = (value: number | null) => {
    if (value === null) return "-";
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatNumber = (value: number | null, decimals = 2) => {
    if (value === null) return "-";
    return value.toFixed(decimals);
  };

  const formatPercentage = (value: number | null) => {
    if (value === null) return "-";
    return `${value.toFixed(2)}%`;
  };

  const handleSync = async () => {
    if (!filters.startDate || !filters.endDate) {
      toast.error("Por favor, selecione as datas para sincronização");
      return;
    }

    const clientsWithAds = sortedClients?.filter(c => c.ca_meta_ads) || [];
    
    if (clientsWithAds.length === 0) {
      toast.error(`Nenhum cliente com Meta Ads configurado. Configure o campo 'CA Meta Ads' nos clientes.`);
      return;
    }

    setIsSyncing(true);
    
    try {
      const accountIds = clientsWithAds.map(c => c.ca_meta_ads!.toString());
      
      console.log(`Sincronizando ${accountIds.length} contas Meta:`, accountIds);
      
      // Process one account at a time to avoid timeout
      let totalInserted = 0;
      
      for (let i = 0; i < accountIds.length; i++) {
        const currentAccountId = accountIds[i];
        const accountNum = i + 1;
        
        console.log(`Processando conta ${accountNum}/${accountIds.length}: ${currentAccountId}`);
        toast.info(`Processando conta ${accountNum}/${accountIds.length}...`);
        
        const requestBody = {
          startDate: filters.startDate,
          endDate: filters.endDate,
          accountIds: [currentAccountId],
        };
        
        console.log('Enviando para edge function:', JSON.stringify(requestBody));
        
        const { data, error } = await supabase.functions.invoke('sync-meta-ads', {
          body: requestBody,
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (error) {
          console.error(`Erro na conta ${accountNum}:`, error);
          toast.error(`Erro na conta ${accountNum}: ${error.message}`);
          continue;
        }

        const inserted = data?.data?.length || 0;
        totalInserted += inserted;
        console.log(`Conta ${accountNum}: ${inserted} insights inseridos`);
      }

      toast.success(`Sincronização concluída! Total: ${totalInserted} registros`);
      
      await refetchMeta();
    } catch (error: any) {
      console.error('Sync error:', error);
      toast.error(error.message || "Erro ao sincronizar dados");
    } finally {
      setIsSyncing(false);
    }
  };

  const setQuickDateFilter = (type: string) => {
    // Trabalhar em UTC-3 (horário de Brasília)
    const now = new Date();
    const utcMinus3 = new Date(now.getTime() - (3 * 60 * 60 * 1000));
    
    let startDate = '';
    let endDate = utcMinus3.toISOString().split('T')[0];

    switch (type) {
      case 'yesterday':
        const yesterday = new Date(utcMinus3);
        yesterday.setDate(yesterday.getDate() - 1);
        startDate = yesterday.toISOString().split('T')[0];
        endDate = startDate;
        break;
      case 'last7days':
        const last7 = new Date(utcMinus3);
        last7.setDate(last7.getDate() - 6); // 6 dias atrás + hoje = 7 dias
        startDate = last7.toISOString().split('T')[0];
        break;
      case 'last30days':
        const last30 = new Date(utcMinus3);
        last30.setDate(last30.getDate() - 29); // 29 dias atrás + hoje = 30 dias
        startDate = last30.toISOString().split('T')[0];
        break;
      case 'thisMonth':
        startDate = new Date(utcMinus3.getFullYear(), utcMinus3.getMonth(), 1).toISOString().split('T')[0];
        break;
      case 'lastMonth':
        const firstDayLastMonth = new Date(utcMinus3.getFullYear(), utcMinus3.getMonth() - 1, 1);
        const lastDayLastMonth = new Date(utcMinus3.getFullYear(), utcMinus3.getMonth(), 0);
        startDate = firstDayLastMonth.toISOString().split('T')[0];
        endDate = lastDayLastMonth.toISOString().split('T')[0];
        break;
    }

    setFilters({ ...filters, startDate, endDate });
  };

  const exportToCSV = () => {
    if (!insights || insights.length === 0) return;

    const headers = ["Data", "Cliente", "Campanha", "Conjunto", "Anúncio", "Impressões", "Alcance", "Frequência", "Clicks", "Gasto", "Leads", "Mensagens"];

    const rows = insights.map((insight) => {
      return [
        insight.date ? format(parseISO(insight.date), "dd/MM/yyyy") : "-",
        insight.client_name || "-",
        insight.campaign_name || "-",
        (insight as any).adset_name || "-",
        (insight as any).ad_name || "-",
        (insight as any).impressions || 0,
        (insight as any).reach || 0,
        formatNumber((insight as any).frequency),
        (insight as any).clicks || 0,
        formatCurrency((insight as any).spend),
        (insight as any).conversions_leads || 0,
        (insight as any).conversions_messaging || 0,
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.join(",")),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", `meta-ads-report-${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.click();
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header */}
      <div className="flex-shrink-0 bg-background p-8 pb-4">
        <div className="space-y-1 mb-4">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Tráfego</p>
          <div className="flex items-center gap-3">
            <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Relatórios Meta Ads</h1>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex-1 overflow-auto">
        <Tabs defaultValue="table" className="h-full flex flex-col">
          <div className="flex-shrink-0 px-8">
            <TabsList>
              <TabsTrigger value="table">Tabela</TabsTrigger>
              <TabsTrigger value="metrics">Métricas</TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="table" className="flex-1 overflow-auto p-8 mt-0">
            <div className="space-y-6">
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="h-4 w-4 mr-2" />
                  Filtros
                  {showFilters ? <ChevronUp className="h-4 w-4 ml-2" /> : <ChevronDown className="h-4 w-4 ml-2" />}
                </Button>
                <Button 
                  onClick={handleSync}
                  disabled={isSyncing}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'Sincronizando...' : `Sincronizar Meta Ads`}
                </Button>
                <Button onClick={exportToCSV} disabled={!insights || insights.length === 0}>
                  <FileDown className="h-4 w-4 mr-2" />
                  Exportar CSV
                </Button>
              </div>

              {showFilters && (
                <Card className="p-4">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-medium">Filtros</h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setFilters({})}
                      className="h-8 px-2 text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-4 w-4 mr-1" />
                      Limpar filtros
                    </Button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>Cliente</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            className="w-full justify-between"
                          >
                            {filters.client_id
                              ? sortedClients?.find((client) => client.id === filters.client_id)?.name
                              : "Todos os clientes"}
                            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                          <Command>
                            <CommandInput placeholder="Buscar cliente..." />
                            <CommandList>
                              <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                              <CommandGroup>
                                {sortedClients?.map((client) => (
                                  <CommandItem
                                    key={client.id}
                                    value={client.name}
                                    onSelect={() => {
                                      setFilters({ ...filters, client_id: client.id });
                                    }}
                                  >
                                    {client.name}
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                    </div>
                    <div>
                      <Label>Data Início</Label>
                      <Input
                        type="date"
                        value={filters.startDate || ""}
                        onChange={(e) =>
                          setFilters({ ...filters, startDate: e.target.value || undefined })
                        }
                      />
                    </div>
                    <div>
                      <Label>Data Fim</Label>
                      <Input
                        type="date"
                        value={filters.endDate || ""}
                        onChange={(e) =>
                          setFilters({ ...filters, endDate: e.target.value || undefined })
                        }
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 mt-4">
                    <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('yesterday')}>
                      Ontem
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('last7days')}>
                      Últimos 7 dias
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('last30days')}>
                      Últimos 30 dias
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('thisMonth')}>
                      Este mês
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('lastMonth')}>
                      Último mês
                    </Button>
                  </div>
                </Card>
              )}

              {isLoading ? (
                <div className="text-center py-8">Carregando...</div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Campanha</TableHead>
                        <TableHead>Conjunto</TableHead>
                        <TableHead>Anúncio</TableHead>
                        <TableHead className="text-right">Impressões</TableHead>
                        <TableHead className="text-right">Alcance</TableHead>
                        <TableHead className="text-right">Frequência</TableHead>
                        <TableHead className="text-right">Clicks</TableHead>
                        <TableHead className="text-right">Gasto</TableHead>
                        <TableHead className="text-right">Leads</TableHead>
                        <TableHead className="text-right">Mensagens</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {insights?.map((insight) => (
                        <TableRow key={insight.id}>
                          <TableCell>
                            {insight.date
                              ? format(parseISO(insight.date), "dd/MM/yyyy")
                              : "-"}
                          </TableCell>
                          <TableCell>{insight.client_name || "-"}</TableCell>
                          <TableCell>{insight.campaign_name || "-"}</TableCell>
                          <TableCell>{(insight as any).adset_name || "-"}</TableCell>
                          <TableCell>{(insight as any).ad_name || "-"}</TableCell>
                          <TableCell className="text-right">
                            {(insight as any).impressions?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {(insight as any).reach?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatNumber((insight as any).frequency)}
                          </TableCell>
                          <TableCell className="text-right">
                            {(insight as any).clicks?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency((insight as any).spend)}
                          </TableCell>
                          <TableCell className="text-right">
                            {(insight as any).conversions_leads || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {(insight as any).conversions_messaging || 0}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="flex-1 overflow-auto p-8 mt-0">
            <Tabs defaultValue="metrics-view" className="h-full">
              <TabsList>
                <TabsTrigger value="metrics-view">Métricas</TabsTrigger>
                <TabsTrigger value="charts-view">Gráficos</TabsTrigger>
              </TabsList>
              <TabsContent value="metrics-view" className="mt-4">
                <MetaAdsMetrics
                  insights={metaInsights || []}
                  clients={sortedClients}
                  filters={commonFilters}
                  onFiltersChange={setCommonFilters}
                />
              </TabsContent>
              <TabsContent value="charts-view" className="mt-4">
                <MetaAdsCharts
                  insights={metaInsights || []}
                  clients={sortedClients}
                />
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
