import { useState, useMemo } from "react";
import { MetaAdsInsightWithClient } from "@/types/metaAds";
import { GoogleAdsInsightWithClient } from "@/types/googleAds";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { X, TrendingUp, TrendingDown, Target, DollarSign, Minus, ChevronDown, Wallet } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

interface GeralAdsMetricsProps {
  metaInsights: MetaAdsInsightWithClient[];
  googleInsights?: GoogleAdsInsightWithClient[];
  clients: any[];
  filters?: {
    startDate?: string;
    endDate?: string;
    client_id?: string;
  };
  onFiltersChange?: (filters: any) => void;
}

export function GeralAdsMetrics({ metaInsights, googleInsights = [], clients, filters: externalFilters, onFiltersChange }: GeralAdsMetricsProps) {
  const [showFilters, setShowFilters] = useState(true);
  
  const defaultDates = useMemo(() => {
    const today = new Date();
    today.setHours(today.getHours() - 3);
    const endDate = today.toISOString().split('T')[0];
    
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - 6);
    const startDate = startDateObj.toISOString().split('T')[0];
    
    return { startDate, endDate, client_id: undefined };
  }, []);

  const filters = externalFilters ? { ...defaultDates, ...externalFilters } : defaultDates;
  const setFilters = onFiltersChange || (() => {});

  // Filter Meta insights for current period
  const filteredMetaInsights = useMemo(() => {
    return metaInsights.filter(insight => {
      if (filters.startDate && insight.date && insight.date < filters.startDate) return false;
      if (filters.endDate && insight.date && insight.date > filters.endDate) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      return true;
    });
  }, [metaInsights, filters]);

  // Filter Google insights for current period
  const filteredGoogleInsights = useMemo(() => {
    return googleInsights.filter(insight => {
      if (filters.startDate && insight.date && insight.date < filters.startDate) return false;
      if (filters.endDate && insight.date && insight.date > filters.endDate) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      return true;
    });
  }, [googleInsights, filters]);

  // Previous period Meta insights
  const previousPeriodMetaInsights = useMemo(() => {
    if (!filters.startDate || !filters.endDate) return [];

    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - daysDiff + 1);

    const prevStartStr = prevStart.toISOString().split('T')[0];
    const prevEndStr = prevEnd.toISOString().split('T')[0];

    return metaInsights.filter(insight => {
      if (!insight.date) return false;
      if (insight.date < prevStartStr || insight.date > prevEndStr) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      return true;
    });
  }, [metaInsights, filters]);

  // Previous period Google insights
  const previousPeriodGoogleInsights = useMemo(() => {
    if (!filters.startDate || !filters.endDate) return [];

    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - daysDiff + 1);

    const prevStartStr = prevStart.toISOString().split('T')[0];
    const prevEndStr = prevEnd.toISOString().split('T')[0];

    return googleInsights.filter(insight => {
      if (!insight.date) return false;
      if (insight.date < prevStartStr || insight.date > prevEndStr) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      return true;
    });
  }, [googleInsights, filters]);

  // Current period metrics
  const metrics = useMemo(() => {
    const metaSpend = filteredMetaInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const googleSpend = filteredGoogleInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const totalSpend = metaSpend + googleSpend;

    const metaMessages = filteredMetaInsights.reduce((sum, i) => sum + (i.conversions_messaging || 0), 0);
    const metaLeads = filteredMetaInsights.reduce((sum, i) => sum + (i.conversions_leads || 0), 0);
    const googleConversions = filteredGoogleInsights.reduce((sum, i) => sum + (i.conversions || 0), 0);
    const totalConversions = metaMessages + metaLeads + googleConversions;

    return {
      investimento: totalSpend,
      metaSpend,
      googleSpend,
      conversoes: totalConversions,
      metaConversoes: metaMessages + metaLeads,
      googleConversoes: googleConversions,
      custoPorConversao: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }, [filteredMetaInsights, filteredGoogleInsights]);

  // Previous period metrics
  const previousMetrics = useMemo(() => {
    const metaSpend = previousPeriodMetaInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const googleSpend = previousPeriodGoogleInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const totalSpend = metaSpend + googleSpend;

    const metaMessages = previousPeriodMetaInsights.reduce((sum, i) => sum + (i.conversions_messaging || 0), 0);
    const metaLeads = previousPeriodMetaInsights.reduce((sum, i) => sum + (i.conversions_leads || 0), 0);
    const googleConversions = previousPeriodGoogleInsights.reduce((sum, i) => sum + (i.conversions || 0), 0);
    const totalConversions = metaMessages + metaLeads + googleConversions;

    return {
      investimento: totalSpend,
      conversoes: totalConversions,
      custoPorConversao: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }, [previousPeriodMetaInsights, previousPeriodGoogleInsights]);

  // Chart data - daily combined
  const dailyChartData = useMemo(() => {
    const grouped: Record<string, { metaSpend: number; googleSpend: number; metaConversions: number; googleConversions: number }> = {};

    filteredMetaInsights.forEach(d => {
      if (!d.date) return;
      const dateKey = d.date.split('T')[0];
      if (!grouped[dateKey]) {
        grouped[dateKey] = { metaSpend: 0, googleSpend: 0, metaConversions: 0, googleConversions: 0 };
      }
      grouped[dateKey].metaSpend += d.spend || 0;
      grouped[dateKey].metaConversions += (d.conversions_messaging || 0) + (d.conversions_leads || 0);
    });

    filteredGoogleInsights.forEach(d => {
      if (!d.date) return;
      const dateKey = d.date.split('T')[0];
      if (!grouped[dateKey]) {
        grouped[dateKey] = { metaSpend: 0, googleSpend: 0, metaConversions: 0, googleConversions: 0 };
      }
      grouped[dateKey].googleSpend += d.spend || 0;
      grouped[dateKey].googleConversions += d.conversions || 0;
    });

    return Object.entries(grouped)
      .map(([date, values]) => ({
        date,
        dateFormatted: format(parseISO(date), "dd/MM/yy", { locale: ptBR }),
        totalSpend: values.metaSpend + values.googleSpend,
        metaSpend: values.metaSpend,
        googleSpend: values.googleSpend,
        totalConversions: values.metaConversions + values.googleConversions,
        metaConversions: values.metaConversions,
        googleConversions: values.googleConversions,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredMetaInsights, filteredGoogleInsights]);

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
    if (previous === 0 && current === 0) {
      return { percent: 0, isPositive: false, isNeutral: true };
    }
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

    if (variation.percent === null) {
      return (
        <Badge variant="secondary" className="ml-2 text-xs">
          Sem dados anteriores
        </Badge>
      );
    }

    let isImprovement = false;
    let showUpArrow = false;
    
    if (type === 'higher_is_better') {
      isImprovement = variation.isPositive;
      showUpArrow = variation.isPositive;
    } else if (type === 'lower_is_better') {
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
        last7.setDate(last7.getDate() - 6);
        startDate = last7.toISOString().split('T')[0];
        break;
      case 'last30days':
        const last30 = new Date(utcMinus3);
        last30.setDate(last30.getDate() - 29);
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

  const showComparison = filters.startDate && filters.endDate;

  const selectedClient = useMemo(() => {
    if (!filters.client_id) return null;
    return clients?.find(c => c.id === filters.client_id);
  }, [filters.client_id, clients]);

  const metaAdsBudget = selectedClient?.investimento_meta_ads || 0;
  const googleAdsBudget = selectedClient?.investimento_google_ads || 0;
  const totalBudget = metaAdsBudget + googleAdsBudget;

  const proportionalBudget = useMemo(() => {
    if (!filters.startDate || !filters.endDate || !totalBudget) return totalBudget;
    
    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    return (totalBudget / 30) * daysDiff;
  }, [filters.startDate, filters.endDate, totalBudget]);

  const FiltersSection = () => (
    <>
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
                onClick={() => setFilters(defaultDates)}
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
                          <CommandItem
                            value=""
                            onSelect={() => {
                              setFilters({ ...filters, client_id: undefined });
                            }}
                          >
                            Todos os clientes
                          </CommandItem>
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
            </div>
            <div className="flex flex-wrap gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('yesterday')}>Ontem</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('last7days')}>Últimos 7 dias</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('last30days')}>Últimos 30 dias</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('thisMonth')}>Este mês</Button>
              <Button variant="outline" size="sm" onClick={() => setQuickDateFilter('lastMonth')}>Último mês</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );

  return (
    <Tabs defaultValue="resumo" className="space-y-6">
      <TabsList>
        <TabsTrigger value="resumo">Resumo</TabsTrigger>
        <TabsTrigger value="graficos">Gráficos</TabsTrigger>
      </TabsList>

      <TabsContent value="resumo" className="space-y-6">
        <FiltersSection />

        <div className="space-y-6">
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
                  <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                    <span>Meta: {formatCurrency(metrics.metaSpend)}</span>
                    <span>Google: {formatCurrency(metrics.googleSpend)}</span>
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

          <div>
            <h3 className="text-lg font-semibold mb-4">Conversões</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total de Conversões</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="flex items-center">
                    <div className="text-2xl font-bold">{formatNumber(metrics.conversoes)}</div>
                    {showComparison && (
                      <VariationBadge current={metrics.conversoes} previous={previousMetrics.conversoes} type="higher_is_better" />
                    )}
                  </div>
                  <div className="flex gap-4 mt-2 text-sm text-muted-foreground">
                    <span>Meta: {formatNumber(metrics.metaConversoes)}</span>
                    <span>Google: {formatNumber(metrics.googleConversoes)}</span>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Custo por Conversão</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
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
      </TabsContent>

      <TabsContent value="graficos" className="space-y-6">
        <FiltersSection />

        {/* Investimento Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Investimento Diário</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={dailyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="dateFormatted" 
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis 
                  tickFormatter={(value) => formatCurrency(value)} 
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <Tooltip 
                  formatter={(value: number, name: string) => [formatCurrency(value), name]}
                  labelFormatter={(label) => `Data: ${label}`}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="metaSpend" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  name="Meta Ads"
                  dot={{ fill: '#3b82f6' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="googleSpend" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  name="Google Ads"
                  dot={{ fill: '#ef4444' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="totalSpend" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Total"
                  dot={{ fill: '#10b981' }}
                  strokeDasharray="5 5"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Conversões Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Conversões Diárias</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dailyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="dateFormatted" 
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))"
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <Tooltip 
                  formatter={(value: number, name: string) => [formatNumber(value), name]}
                  labelFormatter={(label) => `Data: ${label}`}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                  }}
                />
                <Legend />
                <Bar 
                  dataKey="metaConversions" 
                  fill="#3b82f6" 
                  name="Meta Ads"
                  radius={[4, 4, 0, 0]}
                  stackId="stack"
                />
                <Bar 
                  dataKey="googleConversions" 
                  fill="#ef4444" 
                  name="Google Ads"
                  radius={[4, 4, 0, 0]}
                  stackId="stack"
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
