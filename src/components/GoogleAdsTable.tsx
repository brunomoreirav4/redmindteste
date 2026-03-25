import { useState, useMemo } from "react";
import { GoogleAdsInsightWithClient } from "@/types/googleAds";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Filter, FileDown, ChevronDown, ChevronUp, X, RefreshCw } from "lucide-react";
import { format, parseISO } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface GoogleAdsTableProps {
  data: GoogleAdsInsightWithClient[];
  clients: any[];
  filters?: {
    startDate?: string;
    endDate?: string;
    client_id?: string;
    campaign_name?: string;
  };
  onFiltersChange?: (filters: any) => void;
  isLoading?: boolean;
  onRefresh?: () => void;
}

export const GoogleAdsTable = ({ 
  data, 
  clients, 
  filters: externalFilters, 
  onFiltersChange,
  isLoading,
  onRefresh
}: GoogleAdsTableProps) => {
  const [showFilters, setShowFilters] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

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

  // Filter insights
  const filteredData = useMemo(() => {
    return data.filter(insight => {
      if (filters.startDate && insight.date && insight.date < filters.startDate) return false;
      if (filters.endDate && insight.date && insight.date > filters.endDate) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      if (filters.campaign_name && insight.campaign_name !== filters.campaign_name) return false;
      return true;
    }).sort((a, b) => {
      if (!a.date || !b.date) return 0;
      return b.date.localeCompare(a.date);
    });
  }, [data, filters]);

  const formatCurrency = (value: number | null) => {
    if (value === null) return "R$ 0,00";
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  };

  const formatNumber = (value: number | null) => {
    if (value === null) return "0";
    return value.toLocaleString("pt-BR");
  };

  const formatPercent = (value: number | null) => {
    if (value === null) return "0.00%";
    return `${value.toFixed(2)}%`;
  };

  const formatDate = (date: string | null) => {
    if (!date) return "-";
    try {
      return format(parseISO(date), "dd/MM/yyyy");
    } catch {
      return date;
    }
  };

  const handleExportCSV = () => {
    const headers = ["Data", "Cliente", "Campanha", "Impressões", "Cliques", "CTR", "Gasto", "Conversões"];
    const rows = filteredData.map(row => [
      formatDate(row.date),
      row.client_name || "Sem cliente",
      row.campaign_name || "-",
      row.impressions || 0,
      row.clicks || 0,
      row.impressions && row.impressions > 0 ? ((row.clicks || 0) / row.impressions * 100).toFixed(2) + "%" : "0.00%",
      row.spend || 0,
      row.conversions || 0,
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `google-ads-${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast.success("CSV exportado com sucesso");
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      toast.info("Sincronização do Google Ads deve ser feita via Make/Webhook");
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Action buttons */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="h-4 w-4 mr-2" />
          Filtros
          {showFilters ? <ChevronUp className="h-4 w-4 ml-2" /> : <ChevronDown className="h-4 w-4 ml-2" />}
        </Button>
        <Button
          variant="destructive"
          onClick={handleSync}
          disabled={isSyncing}
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
          Sincronizar Google Ads
        </Button>
        <Button
          variant="destructive"
          onClick={handleExportCSV}
        >
          <FileDown className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {/* Filters */}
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
          </CardContent>
        </Card>
      )}

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Campanha</TableHead>
              <TableHead className="text-right">Impressões</TableHead>
              <TableHead className="text-right">Cliques</TableHead>
              <TableHead className="text-right">CTR</TableHead>
              <TableHead className="text-right">Gasto</TableHead>
              <TableHead className="text-right">Conversões</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  Carregando...
                </TableCell>
              </TableRow>
            ) : filteredData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                  Nenhum dado encontrado
                </TableCell>
              </TableRow>
            ) : (
              filteredData.map((row, index) => {
                const ctr = row.impressions && row.impressions > 0 
                  ? (row.clicks || 0) / row.impressions * 100 
                  : 0;
                
                return (
                  <TableRow key={row.id || index}>
                    <TableCell>{formatDate(row.date)}</TableCell>
                    <TableCell>{row.client_name || "Sem cliente"}</TableCell>
                    <TableCell className="max-w-[300px] truncate" title={row.campaign_name || ""}>
                      {row.campaign_name || "-"}
                    </TableCell>
                    <TableCell className="text-right">{formatNumber(row.impressions)}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.clicks)}</TableCell>
                    <TableCell className="text-right">{formatPercent(ctr)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.spend)}</TableCell>
                    <TableCell className="text-right">{formatNumber(row.conversions)}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
