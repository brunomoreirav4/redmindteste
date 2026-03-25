import { useState, useMemo } from "react";
import { MetaAdsInsightWithClient } from "@/types/metaAds";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { X, ChevronDown } from "lucide-react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, parseISO, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfWeek, endOfWeek } from "date-fns";
import { ptBR } from "date-fns/locale";

interface MetaAdsChartsProps {
  insights: MetaAdsInsightWithClient[];
  clients: any[];
}

type ViewType = 'daily' | 'weekly' | 'monthly' | 'quarterly';

export function MetaAdsCharts({ insights, clients }: MetaAdsChartsProps) {
  const [showFilters, setShowFilters] = useState(true);
  const [showLabels, setShowLabels] = useState(false);
  const [viewType, setViewType] = useState<ViewType>('daily');
  const [filters, setFilters] = useState<{
    startDate?: string;
    endDate?: string;
    client_id?: string;
    campaign_name?: string;
    adset_name?: string;
    ad_name?: string;
  }>({});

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

  // Filter insights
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

  // Helper function to format dates
  const formatDate = (dateStr: string) => {
    if (dateStr.includes('Q')) {
      return dateStr; // Already formatted for quarters
    }
    
    if (dateStr.includes(' - ')) {
      // Weekly format: "2024-01-15 - 2024-01-21" -> "15 - 21/01"
      const [start, end] = dateStr.split(' - ');
      const startDate = parseISO(start);
      const endDate = parseISO(end);
      return `${format(startDate, 'dd')} - ${format(endDate, 'dd/MM')}`;
    }
    
    try {
      const date = parseISO(dateStr + (dateStr.length === 7 ? '-01' : ''));
      
      if (viewType === 'monthly') {
        return format(date, 'MMM yyyy', { locale: ptBR });
      }
      
      return format(date, 'dd/MM/yy');
    } catch {
      return dateStr;
    }
  };

  // Aggregate data based on view type
  const chartData = useMemo(() => {
    const grouped: Record<string, {
      spend: number;
      messages: number;
      leads: number;
      date: string;
    }> = {};

    filteredInsights.forEach(insight => {
      if (!insight.date) return;

      let key: string;
      const date = parseISO(insight.date);

      switch (viewType) {
        case 'weekly':
          const weekStart = startOfWeek(date, { weekStartsOn: 1 }); // Monday
          const weekEnd = endOfWeek(date, { weekStartsOn: 1 }); // Sunday
          key = `${format(weekStart, 'yyyy-MM-dd')} - ${format(weekEnd, 'yyyy-MM-dd')}`;
          break;
        case 'monthly':
          key = format(date, 'yyyy-MM');
          break;
        case 'quarterly':
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          key = `${date.getFullYear()}-Q${quarter}`;
          break;
        case 'daily':
        default:
          key = insight.date;
          break;
      }

      if (!grouped[key]) {
        grouped[key] = {
          spend: 0,
          messages: 0,
          leads: 0,
          date: key,
        };
      }

      grouped[key].spend += insight.spend || 0;
      grouped[key].messages += insight.conversions_messaging || 0;
      grouped[key].leads += insight.conversions_leads || 0;
    });

    return Object.values(grouped)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(item => ({
        ...item,
        costPerMessage: item.messages > 0 ? item.spend / item.messages : 0,
        costPerLead: item.leads > 0 ? item.spend / item.leads : 0,
        formattedDate: formatDate(item.date),
      }));
  }, [filteredInsights, viewType, formatDate]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const setQuickDateFilter = (type: string) => {
    const today = new Date();
    let startDate = '';
    let endDate = today.toISOString().split('T')[0];

    switch (type) {
      case 'yesterday':
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        startDate = yesterday.toISOString().split('T')[0];
        endDate = startDate;
        break;
      case 'last7days':
        const last7 = new Date(today);
        last7.setDate(last7.getDate() - 7);
        startDate = last7.toISOString().split('T')[0];
        break;
      case 'last30days':
        const last30 = new Date(today);
        last30.setDate(last30.getDate() - 30);
        startDate = last30.toISOString().split('T')[0];
        break;
      case 'thisMonth':
        startDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
        break;
      case 'lastMonth':
        const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        startDate = lastMonth.toISOString().split('T')[0];
        const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
        endDate = lastMonthEnd.toISOString().split('T')[0];
        break;
    }

    setFilters({ ...filters, startDate, endDate });
  };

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
        <Button
          variant="outline"
          onClick={() => setShowLabels(!showLabels)}
        >
          {showLabels ? 'Ocultar' : 'Mostrar'} Rótulos de Dados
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
                <Label>Visão</Label>
                <Select value={viewType} onValueChange={(v) => setViewType(v as ViewType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Diário</SelectItem>
                    <SelectItem value="weekly">Semanal</SelectItem>
                    <SelectItem value="monthly">Mensal</SelectItem>
                    <SelectItem value="quarterly">Trimestral</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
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

      {/* Charts */}
      <div className="space-y-6">
        {/* Investimento */}
        <Card>
          <CardHeader>
            <CardTitle>Investimento</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="formattedDate" 
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <YAxis 
                  tickFormatter={(value) => `R$ ${value.toFixed(0)}`}
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Line 
                  type="monotone" 
                  dataKey="spend" 
                  stroke="hsl(var(--primary))" 
                  name="Investimento" 
                  strokeWidth={2}
                  label={showLabels ? { fill: 'hsl(var(--foreground))', formatter: (v: number) => formatCurrency(v) } : false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Mensagens */}
        <Card>
          <CardHeader>
            <CardTitle>Mensagens</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="formattedDate"
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <YAxis 
                  yAxisId="left"
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  tickFormatter={(value) => `R$ ${value.toFixed(0)}`}
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    if (name === 'Quantidade') return value.toLocaleString('pt-BR');
                    return formatCurrency(value);
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Bar 
                  yAxisId="left" 
                  dataKey="messages" 
                  fill="hsl(var(--primary))" 
                  name="Quantidade"
                  label={showLabels ? { fill: 'hsl(var(--foreground))', position: 'top' } : false}
                />
                <Bar 
                  yAxisId="right" 
                  dataKey="costPerMessage" 
                  fill="hsl(var(--destructive))" 
                  name="Custo por Mensagem"
                  label={showLabels ? { fill: 'hsl(var(--foreground))', position: 'top', formatter: (v: number) => formatCurrency(v) } : false}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Leads */}
        <Card>
          <CardHeader>
            <CardTitle>Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis 
                  dataKey="formattedDate"
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <YAxis 
                  yAxisId="left"
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <YAxis 
                  yAxisId="right" 
                  orientation="right" 
                  tickFormatter={(value) => `R$ ${value.toFixed(0)}`}
                  stroke="hsl(var(--foreground))"
                  style={{ fill: 'hsl(var(--foreground))' }}
                />
                <Tooltip
                  formatter={(value: number, name: string) => {
                    if (name === 'Quantidade') return value.toLocaleString('pt-BR');
                    return formatCurrency(value);
                  }}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Bar 
                  yAxisId="left" 
                  dataKey="leads" 
                  fill="hsl(var(--primary))" 
                  name="Quantidade"
                  label={showLabels ? { fill: 'hsl(var(--foreground))', position: 'top' } : false}
                />
                <Bar 
                  yAxisId="right" 
                  dataKey="costPerLead" 
                  fill="hsl(var(--destructive))" 
                  name="Custo por Lead"
                  label={showLabels ? { fill: 'hsl(var(--foreground))', position: 'top', formatter: (v: number) => formatCurrency(v) } : false}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
