import { useState, useMemo } from "react";
import { GoogleAdsInsightWithClient } from "@/types/googleAds";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { X, TrendingUp, TrendingDown, Minus, ChevronDown, ChevronUp, DollarSign, Target } from "lucide-react";

interface GoogleAdsMetricsSimpleProps {
  data: GoogleAdsInsightWithClient[];
  clients: any[];
  filters?: {
    startDate?: string;
    endDate?: string;
    client_id?: string;
    campaign_name?: string;
  };
  onFiltersChange?: (filters: any) => void;
}

export const GoogleAdsMetricsSimple = ({ data, clients, filters: externalFilters, onFiltersChange }: GoogleAdsMetricsSimpleProps) => {
  const [showFilters, setShowFilters] = useState(true);

  const defaultDates = useMemo(() => {
    const today = new Date();
    today.setHours(today.getHours() - 3);
    const endDate = today.toISOString().split('T')[0];
    
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - 6);
    const startDate = startDateObj.toISOString().split('T')[0];
    
    return { startDate, endDate, client_id: undefined, campaign_name: undefined };
  }, []);

  const filters = externalFilters ? { ...defaultDates, ...externalFilters } : defaultDates;
  const setFilters = onFiltersChange || (() => {});

  // Get unique campaigns
  const uniqueCampaigns = useMemo(() => {
    const campaigns = new Set(data.map(i => i.campaign_name).filter(Boolean));
    return Array.from(campaigns).sort() as string[];
  }, [data]);

  // Filter insights for current period
  const filteredInsights = useMemo(() => {
    return data.filter(insight => {
      if (filters.startDate && insight.date && insight.date < filters.startDate) return false;
      if (filters.endDate && insight.date && insight.date > filters.endDate) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      if (filters.campaign_name && insight.campaign_name !== filters.campaign_name) return false;
      return true;
    });
  }, [data, filters]);

  // Calculate previous period for comparison
  const previousPeriodInsights = useMemo(() => {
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

    return data.filter(insight => {
      if (!insight.date) return false;
      if (insight.date < prevStartStr || insight.date > prevEndStr) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      if (filters.campaign_name && insight.campaign_name !== filters.campaign_name) return false;
      return true;
    });
  }, [data, filters]);

  // Calculate metrics for current period
  const metrics = useMemo(() => {
    const totalSpend = filteredInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const totalConversions = filteredInsights.reduce((sum, i) => sum + (i.conversions || 0), 0);

    return {
      investimento: totalSpend,
      conversoes: totalConversions,
      custoPorConversao: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }, [filteredInsights]);

  // Calculate metrics for previous period
  const previousMetrics = useMemo(() => {
    const totalSpend = previousPeriodInsights.reduce((sum, i) => sum + (i.spend || 0), 0);
    const totalConversions = previousPeriodInsights.reduce((sum, i) => sum + (i.conversions || 0), 0);

    return {
      investimento: totalSpend,
      conversoes: totalConversions,
      custoPorConversao: totalConversions > 0 ? totalSpend / totalConversions : 0,
    };
  }, [previousPeriodInsights]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatNumber = (value: number) => {
    return value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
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
        <span className="inline-flex items-center gap-1 text-muted-foreground text-sm">
          <Minus className="h-3 w-3" />
          0%
        </span>
      );
    }

    if (variation.percent === null) {
      return null;
    }

    let isImprovement = false;
    let showUpArrow = false;
    
    if (type === 'higher_is_better') {
      isImprovement = variation.isPositive;
      showUpArrow = variation.isPositive;
    } else if (type === 'lower_is_better') {
      isImprovement = !variation.isPositive;
      showUpArrow = variation.isPositive;
    } else {
      showUpArrow = variation.isPositive;
    }
    
    return (
      <span className={`inline-flex items-center gap-1 text-sm px-2 py-0.5 rounded ${
        isImprovement 
          ? 'bg-emerald-500/20 text-emerald-500' 
          : 'bg-red-500/20 text-red-500'
      }`}>
        {showUpArrow ? (
          <TrendingUp className="h-3 w-3" />
        ) : (
          <TrendingDown className="h-3 w-3" />
        )}
        {variation.percent.toFixed(1)}%
      </span>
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

  return (
    <div className="space-y-6">
      {/* Filters Toggle */}
      <Button
        variant="outline"
        onClick={() => setShowFilters(!showFilters)}
      >
        {showFilters ? <ChevronUp className="h-4 w-4 mr-2" /> : <ChevronDown className="h-4 w-4 mr-2" />}
        {showFilters ? 'Ocultar' : 'Mostrar'} Filtros
      </Button>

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
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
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
              <div>
                <Label>Campanha</Label>
                <Select
                  value={filters.campaign_name || "__all__"}
                  onValueChange={(value) =>
                    setFilters({ ...filters, campaign_name: value === "__all__" ? undefined : value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Todas as campanhas" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__all__">Todas as campanhas</SelectItem>
                    {uniqueCampaigns.map((campaign) => (
                      <SelectItem key={campaign} value={campaign}>
                        {campaign}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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

      {/* Investimento Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Investimento</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-card">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Investimento Realizado</p>
                  <p className="text-3xl font-bold">{formatCurrency(metrics.investimento)}</p>
                  <div className="mt-2">
                    <VariationBadge 
                      current={metrics.investimento} 
                      previous={previousMetrics.investimento} 
                      type="neutral"
                    />
                  </div>
                </div>
                <DollarSign className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Conversões Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Conversões</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="bg-card">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Conversões</p>
                  <p className="text-3xl font-bold">{formatNumber(metrics.conversoes)}</p>
                  <div className="mt-2">
                    <VariationBadge 
                      current={metrics.conversoes} 
                      previous={previousMetrics.conversoes} 
                      type="higher_is_better"
                    />
                  </div>
                </div>
                <Target className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
          <Card className="bg-card">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground mb-2">Custo por Conversão</p>
                  <p className="text-3xl font-bold">{formatCurrency(metrics.custoPorConversao)}</p>
                  <div className="mt-2">
                    <VariationBadge 
                      current={metrics.custoPorConversao} 
                      previous={previousMetrics.custoPorConversao} 
                      type="lower_is_better"
                    />
                  </div>
                </div>
                <DollarSign className="h-5 w-5 text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
