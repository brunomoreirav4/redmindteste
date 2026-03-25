import { useState, useMemo } from "react";
import { useGoogleAdsInsights } from "@/hooks/useGoogleAdsInsights";
import { useClients } from "@/hooks/useClients";
import { GoogleAdsFilters } from "@/types/googleAds";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileDown, Filter, BarChart3, X, ChevronDown, ChevronUp } from "lucide-react";
import { format, parseISO } from "date-fns";
import { GoogleAdsMetricsSimple } from "@/components/GoogleAdsMetricsSimple";
import { GoogleAdsCharts } from "@/components/GoogleAdsCharts";

export default function GoogleAds() {
  const defaultDates = useMemo(() => {
    const today = new Date();
    today.setHours(today.getHours() - 3);
    const endDate = today.toISOString().split('T')[0];
    
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - 6);
    const startDate = startDateObj.toISOString().split('T')[0];
    
    return { startDate, endDate };
  }, []);
  
  const [filters, setFilters] = useState<GoogleAdsFilters>(defaultDates);
  const [showFilters, setShowFilters] = useState(false);
  
  const expandedFilters: GoogleAdsFilters = useMemo(() => {
    if (!filters.startDate || !filters.endDate) {
      return filters;
    }

    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - daysDiff);
    const expandedStartDate = prevStart.toISOString().split('T')[0];

    return {
      ...filters,
      startDate: expandedStartDate,
      endDate: filters.endDate,
    };
  }, [filters]);
  
  const { data: insights, isLoading } = useGoogleAdsInsights(expandedFilters);
  const { data: clients } = useClients();
  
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

  const exportToCSV = () => {
    if (!insights || insights.length === 0) return;

    const headers = ["Data", "Cliente", "Campanha", "Grupo de Anúncios", "Anúncio", "Impressões", "Cliques", "Gasto", "Conversões", "CTR", "CPC"];

    const rows = insights.map((insight) => {
      return [
        insight.date ? format(parseISO(insight.date), "dd/MM/yyyy") : "-",
        insight.client_name || "-",
        insight.campaign_name || "-",
        insight.ad_group_name || "-",
        insight.ad_name || "-",
        insight.impressions || 0,
        insight.clicks || 0,
        formatCurrency(insight.spend),
        insight.conversions || 0,
        formatNumber(insight.ctr),
        formatCurrency(insight.cpc),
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
    link.setAttribute("download", `google-ads-report-${format(new Date(), "yyyy-MM-dd")}.csv`);
    link.click();
  };

  return (
    <div className="flex flex-col h-screen">
      <div className="flex-shrink-0 bg-background p-8 pb-4">
        <div className="space-y-1 mb-4">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Tráfego</p>
          <div className="flex items-center gap-3">
            <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Relatórios Google Ads</h1>
          </div>
          <p className="text-sm text-muted-foreground/60 font-normal">Dados sincronizados via webhook do Make</p>
        </div>
      </div>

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
                        <TableHead>Grupo de Anúncios</TableHead>
                        <TableHead>Anúncio</TableHead>
                        <TableHead className="text-right">Impressões</TableHead>
                        <TableHead className="text-right">Cliques</TableHead>
                        <TableHead className="text-right">Gasto</TableHead>
                        <TableHead className="text-right">Conversões</TableHead>
                        <TableHead className="text-right">CTR</TableHead>
                        <TableHead className="text-right">CPC</TableHead>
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
                          <TableCell>{insight.ad_group_name || "-"}</TableCell>
                          <TableCell>{insight.ad_name || "-"}</TableCell>
                          <TableCell className="text-right">
                            {insight.impressions?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {insight.clicks?.toLocaleString() || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(insight.spend)}
                          </TableCell>
                          <TableCell className="text-right">
                            {insight.conversions || 0}
                          </TableCell>
                          <TableCell className="text-right">
                            {formatNumber(insight.ctr)}%
                          </TableCell>
                          <TableCell className="text-right">
                            {formatCurrency(insight.cpc)}
                          </TableCell>
                        </TableRow>
                      ))}
                      {(!insights || insights.length === 0) && (
                        <TableRow>
                          <TableCell colSpan={11} className="text-center py-8 text-muted-foreground">
                            Nenhum dado encontrado. Configure o webhook no Make para sincronizar dados.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="metrics" className="flex-1 overflow-auto p-8 mt-0">
            <div className="space-y-6">
              <GoogleAdsMetricsSimple 
                data={insights || []} 
                clients={clients || []}
                filters={filters}
                onFiltersChange={setFilters}
              />
              <GoogleAdsCharts 
                data={insights || []} 
                startDate={filters.startDate}
                endDate={filters.endDate}
              />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
