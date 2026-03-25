import { useState, useMemo, useEffect } from "react";
import { MetaAdsInsightWithClient, MetaAdsFilters } from "@/types/metaAds";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { X, TrendingUp, TrendingDown, MessageSquare, Target, DollarSign, Minus, ChevronDown, ChevronUp, Wallet } from "lucide-react";

interface MetaAdsMetricsProps {
  insights: MetaAdsInsightWithClient[];
  clients: any[];
  filters?: {
    startDate?: string;
    endDate?: string;
    client_id?: string;
    campaign_name?: string;
    adset_name?: string;
    ad_name?: string;
  };
  onFiltersChange?: (filters: any) => void;
}

export function MetaAdsMetrics({ insights, clients, filters: externalFilters, onFiltersChange }: MetaAdsMetricsProps) {
  const [showFilters, setShowFilters] = useState(true);
  
  // Calcular últimos 7 dias por padrão (em UTC-3)
  const defaultDates = useMemo(() => {
    const today = new Date();
    today.setHours(today.getHours() - 3); // UTC-3
    const endDate = today.toISOString().split('T')[0];
    
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - 6); // 7 dias incluindo hoje
    const startDate = startDateObj.toISOString().split('T')[0];
    
    return { startDate, endDate, client_id: undefined, campaign_name: undefined, adset_name: undefined, ad_name: undefined };
  }, []);

  const filters = externalFilters ? { ...defaultDates, ...externalFilters } : defaultDates;
  const setFilters = onFiltersChange || (() => {});

  // Get unique values for dropdowns
  const uniqueCampaigns = useMemo(() => {
    const campaigns = new Set(insights.map(i => i.campaign_name).filter(Boolean));
    return Array.from(campaigns).sort();
  }, [insights]);

  const uniqueAdsets = useMemo(() => {
    const adsets = new Set(insights.map(i => i.adset_name).filter(Boolean));
    return Array.from(adsets).sort();
  }, [insights]);

  const uniqueAds = useMemo(() => {
    const ads = new Set(insights.map(i => i.ad_name).filter(Boolean));
    return Array.from(ads).sort();
  }, [insights]);

  // Filter insights for current period
  const filteredInsights = useMemo(() => {
    return insights.filter(insight => {
      if (filters.startDate && insight.date && insight.date < filters.startDate) return false;
      if (filters.endDate && insight.date && insight.date > filters.endDate) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      if (filters.campaign_name && insight.campaign_name !== filters.campaign_name) return false;
      if (filters.adset_name && insight.adset_name !== filters.adset_name) return false;
      if (filters.ad_name && insight.ad_name !== filters.ad_name) return false;
      return true;
    });
  }, [insights, filters]);

  // Calculate previous period for comparison
  const previousPeriodInsights = useMemo(() => {
    if (!filters.startDate || !filters.endDate) {
      console.log('No date filters set');
      return [];
    }

    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - daysDiff + 1);

    const prevStartStr = prevStart.toISOString().split('T')[0];
    const prevEndStr = prevEnd.toISOString().split('T')[0];

    console.log('META ADS - Period comparison:', { 
      currentPeriod: `${filters.startDate} to ${filters.endDate} (${daysDiff} days)`,
      previousPeriod: `${prevStartStr} to ${prevEndStr}`,
      totalInsights: insights.length
    });

    const filtered = insights.filter(insight => {
      if (!insight.date) return false;
      if (insight.date < prevStartStr || insight.date > prevEndStr) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      if (filters.campaign_name && insight.campaign_name !== filters.campaign_name) return false;
      if (filters.adset_name && insight.adset_name !== filters.adset_name) return false;
      if (filters.ad_name && insight.ad_name !== filters.ad_name) return false;
      return true;
    });

    console.log('META ADS - Previous period insights:', filtered.length, 'insights found');
    if (filtered.length > 0) {
      const sampleDates = filtered.slice(0, 3).map(i => i.date);
      console.log('Sample dates from previous period:', sampleDates);
    }
    
    return filtered;
  }, [insights, filters]);

  // Calculate metrics for current period
  const metrics = useMemo(() => {
    const totalSpend = filteredInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const totalMessages = filteredInsights.reduce((sum, i) => sum + (i.conversions_messaging || 0), 0);
    const totalLeads = filteredInsights.reduce((sum, i) => sum + (i.conversions_leads || 0), 0);
    const totalConversions = totalMessages + totalLeads;

    const result = {
      investimento: totalSpend,
      mensagens: totalMessages,
      custoPorMensagem: totalMessages > 0 ? totalSpend / totalMessages : 0,
      leads: totalLeads,
      custoPorLead: totalLeads > 0 ? totalSpend / totalLeads : 0,
      custoPorConversao: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };

    console.log('META ADS - Current period metrics:', result);
    console.log('META ADS - Filtered insights count:', filteredInsights.length);

    return result;
  }, [filteredInsights]);

  // Calculate metrics for previous period
  const previousMetrics = useMemo(() => {
    const totalSpend = previousPeriodInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const totalMessages = previousPeriodInsights.reduce((sum, i) => sum + (i.conversions_messaging || 0), 0);
    const totalLeads = previousPeriodInsights.reduce((sum, i) => sum + (i.conversions_leads || 0), 0);
    const totalConversions = totalMessages + totalLeads;

    const result = {
      investimento: totalSpend,
      mensagens: totalMessages,
      custoPorMensagem: totalMessages > 0 ? totalSpend / totalMessages : 0,
      leads: totalLeads,
      custoPorLead: totalLeads > 0 ? totalSpend / totalLeads : 0,
      custoPorConversao: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };

    console.log('META ADS - Previous period metrics:', result);
    
    return result;
  }, [previousPeriodInsights]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return value.toLocaleString("pt-BR");
  };

  const calculateVariation = (current: number, previous: number) => {
    // Se ambos são 0, variação neutra
    if (previous === 0 && current === 0) {
      return { percent: 0, isPositive: false, isNeutral: true };
    }
    // Se anterior é 0 mas atual não é, considerar como crescimento infinito (mostrar como N/A)
    if (previous === 0) {
      return { percent: null, isPositive: current > 0, isNeutral: false };
    }
    const percent = ((current - previous) / previous) * 100;
    return { 
      percent: Math.abs(percent), 
      isPositive: percent > 0,
      isNeutral: percent === 0
    };
  };

  const VariationBadge = ({ 
    current, 
    previous, 
    type = 'higher_is_better' 
  }: { 
    current: number; 
    previous: number; 
    type?: 'higher_is_better' | 'lower_is_better' | 'neutral' 
  }) => {
    const variation = calculateVariation(current, previous);
    
    if (variation.isNeutral) {
      return (
        <Badge variant="secondary" className="ml-2">
          <Minus className="h-3 w-3 mr-1" />
          0%
        </Badge>
      );
    }

    // Se não há dados do período anterior (percent é null)
    if (variation.percent === null) {
      return (
        <Badge variant="secondary" className="ml-2 text-xs">
          Sem dados anteriores
        </Badge>
      );
    }

    // Determinar se melhorou ou piorou
    let isImprovement = false;
    let showUpArrow = false;
    
    if (type === 'higher_is_better') {
      // Maior é melhor: se current > previous = melhorou (verde, seta UP)
      isImprovement = variation.isPositive;
      showUpArrow = variation.isPositive;
    } else if (type === 'lower_is_better') {
      // Menor é melhor: se current < previous = melhorou (verde, seta DOWN)
      isImprovement = !variation.isPositive;
      showUpArrow = variation.isPositive;
    }
    
    return (
      <Badge 
        variant="secondary" 
        className={`ml-2 ${isImprovement ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/20 text-red-700 dark:text-red-400'}`}
      >
        {showUpArrow ? (
          <TrendingUp className="h-3 w-3 mr-1" />
        ) : (
          <TrendingDown className="h-3 w-3 mr-1" />
        )}
        {variation.percent.toFixed(1)}%
      </Badge>
    );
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

    console.log(`Filter type: ${type}, Start: ${startDate}, End: ${endDate}`);
    setFilters({ ...filters, startDate, endDate });
  };

  const showComparison = filters.startDate && filters.endDate;

  // Get Meta Ads investment budget from client
  const selectedClient = useMemo(() => {
    if (!filters.client_id) return null;
    return clients?.find(c => c.id === filters.client_id);
  }, [filters.client_id, clients]);

  const metaAdsBudget = selectedClient?.investimento_meta_ads || 0;

  // Calculate proportional budget based on selected period
  const proportionalBudget = useMemo(() => {
    if (!filters.startDate || !filters.endDate || !metaAdsBudget) return metaAdsBudget;
    
    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end dates
    
    // Budget is for 30 days, calculate proportional for the selected period
    return (metaAdsBudget / 30) * daysDiff;
  }, [filters.startDate, filters.endDate, metaAdsBudget]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
        >
          <ChevronDown className={`h-4 w-4 mr-2 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
          {showFilters ? 'Ocultar' : 'Mostrar'} Filtros
        </Button>
      </div>

      {showFilters && (
        <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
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
        </CardHeader>
        <CardContent>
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
                      ? clients?.find((client) => client.id === filters.client_id)?.name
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
                        {clients?.map((client) => (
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
            <div>
              <Label>Campanha</Label>
              <Select
                value={filters.campaign_name || ""}
                onValueChange={(value) =>
                  setFilters({ ...filters, campaign_name: value || undefined })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todas as campanhas" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueCampaigns.map((campaign) => (
                    <SelectItem key={campaign} value={campaign}>
                      {campaign}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Conjunto</Label>
              <Select
                value={filters.adset_name || ""}
                onValueChange={(value) =>
                  setFilters({ ...filters, adset_name: value || undefined })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos os conjuntos" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueAdsets.map((adset) => (
                    <SelectItem key={adset} value={adset}>
                      {adset}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Anúncio</Label>
              <Select
                value={filters.ad_name || ""}
                onValueChange={(value) =>
                  setFilters({ ...filters, ad_name: value || undefined })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Todos os anúncios" />
                </SelectTrigger>
                <SelectContent>
                  {uniqueAds.map((ad) => (
                    <SelectItem key={ad} value={ad}>
                      {ad}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
        </CardContent>
      </Card>
      )}

      {/* Metrics Grid - Grouped by type */}
      <div className="space-y-6">
        {/* Investimento */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Investimento</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Investimento Realizado</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className="text-2xl font-bold">{formatCurrency(metrics.investimento)}</div>
                  {showComparison && (
                    <VariationBadge current={metrics.investimento} previous={previousMetrics.investimento} type="neutral" />
                  )}
                </div>
              </CardContent>
            </Card>

            {filters.client_id && (
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Investimento Previsto</CardTitle>
                  <Wallet className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="flex items-center">
                    <div className="text-2xl font-bold">{formatCurrency(proportionalBudget)}</div>
                    {proportionalBudget > 0 && metrics.investimento > proportionalBudget && (
                      <Badge variant="destructive" className="ml-2">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        +{(((metrics.investimento - proportionalBudget) / proportionalBudget) * 100).toFixed(1)}%
                      </Badge>
                    )}
                  </div>
                  {proportionalBudget > 0 && metrics.investimento <= proportionalBudget && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Restante: {formatCurrency(proportionalBudget - metrics.investimento)}
                    </p>
                  )}
                  {proportionalBudget > 0 && metrics.investimento > proportionalBudget && (
                    <p className="text-xs text-red-600 dark:text-red-400 mt-1 font-medium">
                      Excedeu em {formatCurrency(metrics.investimento - proportionalBudget)}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <Separator />

        {/* Mensagens */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Mensagens</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Mensagens</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className="text-2xl font-bold">{formatNumber(metrics.mensagens)}</div>
                  {showComparison && (
                    <VariationBadge current={metrics.mensagens} previous={previousMetrics.mensagens} type="higher_is_better" />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Custo por Mensagem</CardTitle>
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className="text-2xl font-bold">{formatCurrency(metrics.custoPorMensagem)}</div>
                  {showComparison && (
                    <VariationBadge current={metrics.custoPorMensagem} previous={previousMetrics.custoPorMensagem} type="lower_is_better" />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Separator />

        {/* Leads */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Leads</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Leads</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className="text-2xl font-bold">{formatNumber(metrics.leads)}</div>
                  {showComparison && (
                    <VariationBadge current={metrics.leads} previous={previousMetrics.leads} type="higher_is_better" />
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Custo por Lead</CardTitle>
                <Target className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className="text-2xl font-bold">{formatCurrency(metrics.custoPorLead)}</div>
                  {showComparison && (
                    <VariationBadge current={metrics.custoPorLead} previous={previousMetrics.custoPorLead} type="lower_is_better" />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Separator />

        {/* Conversões Totais */}
        <div>
          <h3 className="text-lg font-semibold mb-4">Conversões Totais</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total de Conversões</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatNumber(metrics.mensagens + metrics.leads)}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatNumber(metrics.mensagens)} mensagens + {formatNumber(metrics.leads)} leads
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Custo por Conversão</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="flex items-center">
                  <div className="text-2xl font-bold">{formatCurrency(metrics.custoPorConversao)}</div>
                  {showComparison && (
                    <VariationBadge current={metrics.custoPorConversao} previous={previousMetrics.custoPorConversao} type="lower_is_better" />
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
