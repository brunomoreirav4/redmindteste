import { useMemo, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useChurnRecords } from "@/hooks/useChurnRecords";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter } from "date-fns";
import { ptBR } from "date-fns/locale";

const tipoLabels: Record<string, string> = {
  churn: "Churn",
  downsell: "Downsell",
  churn_m0: "Churn M0",
  reembolso: "Reembolso",
};

// Função para formatar valores em BRL
const formatBRL = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

// Função para ordenar períodos (datas)
const sortPeriods = (a: string, b: string, granularity: string): number => {
  if (granularity === 'quarterly') {
    const [qA, yearA] = a.replace('Q', '').split('-');
    const [qB, yearB] = b.replace('Q', '').split('-');
    
    if (yearA !== yearB) {
      return parseInt(yearA) - parseInt(yearB);
    }
    
    return parseInt(qA) - parseInt(qB);
  }
  
  if (granularity === 'monthly') {
    const monthMap: { [key: string]: number } = {
      'jan': 0, 'fev': 1, 'mar': 2, 'abr': 3, 'mai': 4, 'jun': 5,
      'jul': 6, 'ago': 7, 'set': 8, 'out': 9, 'nov': 10, 'dez': 11
    };
    
    const [monthA, yearA] = a.split('/');
    const [monthB, yearB] = b.split('/');
    const fullYearA = parseInt('20' + yearA);
    const fullYearB = parseInt('20' + yearB);
    
    if (fullYearA !== fullYearB) {
      return fullYearA - fullYearB;
    }
    return monthMap[monthA] - monthMap[monthB];
  }
  
  if (granularity === 'daily') {
    const [dayA, monthA, yearA] = a.split('/');
    const [dayB, monthB, yearB] = b.split('/');
    const dateA = new Date(2000 + parseInt(yearA), parseInt(monthA) - 1, parseInt(dayA));
    const dateB = new Date(2000 + parseInt(yearB), parseInt(monthB) - 1, parseInt(dayB));
    return dateA.getTime() - dateB.getTime();
  }
  
  if (granularity === 'weekly') {
    const extractDate = (weekStr: string) => {
      const parts = weekStr.split(' - ')[1];
      const [day, month] = parts.split('/');
      return { day: parseInt(day), month: parseInt(month) };
    };
    
    const dateA = extractDate(a);
    const dateB = extractDate(b);
    
    if (dateA.month !== dateB.month) {
      return dateA.month - dateB.month;
    }
    return dateA.day - dateB.day;
  }
  
  return a.localeCompare(b);
};

const CHART_COLORS = ['#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#ef4444'];

export function ChurnMetrics() {
  const [filters, setFilters] = useState({
    startDate: "",
    endDate: "",
    client: "",
    squad: "",
    tipo: "",
    granularity: "monthly" as "daily" | "weekly" | "monthly" | "quarterly",
  });
  const [clientSearchOpen, setClientSearchOpen] = useState(false);

  const { churnRecords, isLoading } = useChurnRecords();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === filters.client),
    [clients, filters.client]
  );

  // Filtrar registros
  const filteredRecords = useMemo(() => {
    return churnRecords.filter((record) => {
      // Usar data_finalizacao ao invés de data_solicitacao
      if (!record.data_finalizacao) return false; // Ignorar registros sem data de finalização
      if (filters.startDate && record.data_finalizacao < filters.startDate) return false;
      if (filters.endDate && record.data_finalizacao > filters.endDate) return false;
      if (filters.client && filters.client !== "all" && record.client_id !== filters.client) return false;
      if (filters.squad && filters.squad !== "all" && record.squad_id !== filters.squad) return false;
      if (filters.tipo && filters.tipo !== "all" && record.tipo !== filters.tipo) return false;
      return true;
    });
  }, [churnRecords, filters]);

  // Calcular métricas
  const metrics = useMemo(() => {
    const totalValue = filteredRecords.reduce((sum, record) => sum + record.valor, 0);
    const totalCount = filteredRecords.length;
    const avgTicket = totalCount > 0 ? totalValue / totalCount : 0;
    const avisosPrevios = filteredRecords.filter((r) => r.status === "aviso_previo").length;
    const revertidos = filteredRecords.filter((r) => r.status === "revertido").length;

    return { totalValue, totalCount, avgTicket, avisosPrevios, revertidos };
  }, [filteredRecords]);

  // Agrupar dados por período
  const aggregatedData = useMemo(() => {
    const { granularity } = filters;
    const grouped: Record<string, { valor: number; tipos: Record<string, number> }> = {};

    filteredRecords.forEach((record) => {
      // Usar data_finalizacao
      if (!record.data_finalizacao) return;
      const date = new Date(record.data_finalizacao);
      let periodKey = "";

      switch (granularity) {
        case "daily":
          periodKey = format(date, "dd/MM/yy");
          break;
        case "weekly":
          const weekStart = startOfWeek(date, { weekStartsOn: 1 });
          const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
          periodKey = `${format(weekStart, "dd")} - ${format(weekEnd, "dd/MM")}`;
          break;
        case "monthly":
          periodKey = format(date, "MMM/yy", { locale: ptBR });
          break;
        case "quarterly":
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          const year = date.getFullYear().toString().slice(-2);
          periodKey = `Q${quarter}-${year}`;
          break;
      }

      if (!grouped[periodKey]) {
        grouped[periodKey] = { valor: 0, tipos: {} };
      }

      grouped[periodKey].valor += record.valor;
      grouped[periodKey].tipos[record.tipo] = (grouped[periodKey].tipos[record.tipo] || 0) + record.valor;
    });

    return grouped;
  }, [filteredRecords, filters.granularity]);

  // Dados para o gráfico de linha
  const lineChartData = useMemo(() => {
    const data = Object.entries(aggregatedData).map(([period, data]) => ({
      period,
      valor: data.valor,
    }));
    return data.sort((a, b) => sortPeriods(a.period, b.period, filters.granularity));
  }, [aggregatedData, filters.granularity]);

  // Dados para o gráfico de pizza
  const pieChartData = useMemo(() => {
    const tipoTotals: Record<string, number> = {};
    filteredRecords.forEach((record) => {
      tipoTotals[record.tipo] = (tipoTotals[record.tipo] || 0) + record.valor;
    });

    return Object.entries(tipoTotals).map(([tipo, valor]) => ({
      name: tipoLabels[tipo] || tipo,
      value: valor,
    }));
  }, [filteredRecords]);

  // Dados para o gráfico de barras empilhadas
  const stackedBarData = useMemo(() => {
    const data = Object.entries(aggregatedData).map(([period, data]) => ({
      period,
      ...data.tipos,
    }));
    return data.sort((a, b) => sortPeriods(a.period, b.period, filters.granularity));
  }, [aggregatedData, filters.granularity]);

  if (isLoading) {
    return <div className="p-6">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex gap-4 flex-wrap">
        <Input
          type="date"
          placeholder="Data inicial"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="w-[180px]"
        />

        <Input
          type="date"
          placeholder="Data final"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="w-[180px]"
        />

        <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={clientSearchOpen}
              className="w-[250px] justify-between"
            >
              {filters.client && filters.client !== "all"
                ? selectedClient?.name
                : "Filtrar por cliente"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[250px] p-0">
            <Command>
              <CommandInput placeholder="Buscar cliente..." />
              <CommandList>
                <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all"
                    onSelect={() => {
                      setFilters({ ...filters, client: "all" });
                      setClientSearchOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        (!filters.client || filters.client === "all") ? "opacity-100" : "opacity-0"
                      )}
                    />
                    Todos os clientes
                  </CommandItem>
                  {clients.map((client) => (
                    <CommandItem
                      key={client.id}
                      value={client.name}
                      onSelect={() => {
                        setFilters({ ...filters, client: client.id });
                        setClientSearchOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          filters.client === client.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {client.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <Select value={filters.squad || "all"} onValueChange={(value) => setFilters({ ...filters, squad: value })}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filtrar por squad" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os squads</SelectItem>
            {squads.map((squad) => (
              <SelectItem key={squad.id} value={squad.id}>
                {squad.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filters.tipo || "all"} onValueChange={(value) => setFilters({ ...filters, tipo: value })}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Tipo de churn" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {Object.entries(tipoLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filters.granularity} onValueChange={(value: any) => setFilters({ ...filters, granularity: value })}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Visualização" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="daily">Diário</SelectItem>
            <SelectItem value="weekly">Semanal</SelectItem>
            <SelectItem value="monthly">Mensal</SelectItem>
            <SelectItem value="quarterly">Trimestral</SelectItem>
          </SelectContent>
        </Select>

        {(filters.startDate || filters.endDate || (filters.client && filters.client !== "all") || (filters.squad && filters.squad !== "all") || (filters.tipo && filters.tipo !== "all")) && (
          <Button
            variant="outline"
            onClick={() => setFilters({ startDate: "", endDate: "", client: "all", squad: "all", tipo: "all", granularity: "monthly" })}
          >
            Limpar Filtros
          </Button>
        )}
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Valor Total de Churn</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatBRL(metrics.totalValue)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Quantidade de Churn</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatBRL(metrics.avgTicket)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Aviso Prévio</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.avisosPrevios}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Revertido</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.revertidos}</div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Linha - Valor de Churn */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Valor de Churn</CardTitle>
            <CardDescription>Evolução do valor de churn ao longo do tempo</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={lineChartData} margin={{ top: 40, right: 30, left: 20, bottom: 20 }}>
                <XAxis 
                  dataKey="period" 
                  tick={{ fill: '#ffffff' }} 
                  interval={0}
                  angle={0}
                  textAnchor="middle"
                />
                <YAxis tickFormatter={(value) => formatBRL(value)} tick={{ fill: '#ffffff' }} />
                <Tooltip 
                  formatter={(value: number) => formatBRL(value)}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Legend wrapperStyle={{ color: '#ffffff' }} />
                <Line 
                  type="monotone" 
                  dataKey="valor" 
                  stroke="#8b5cf6" 
                  strokeWidth={2}
                  name="Valor"
                  label={{ 
                    position: 'top', 
                    formatter: (value: number) => formatBRL(value), 
                    fill: '#ffffff',
                    offset: 10
                  }}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gráfico de Pizza - Tipo de Churn */}
        <Card>
          <CardHeader>
            <CardTitle>Tipo de Churn</CardTitle>
            <CardDescription>Distribuição por tipo de churn</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieChartData}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  label={(entry) => `${entry.name}: ${formatBRL(entry.value)} (${((entry.value / metrics.totalValue) * 100).toFixed(1)}%)`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => formatBRL(value)}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Legend wrapperStyle={{ color: '#ffffff' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Gráfico de Barras Empilhadas - Tipo de Churn e Data */}
        <Card>
          <CardHeader>
            <CardTitle>Tipo de Churn e Data</CardTitle>
            <CardDescription>Valor de churn por tipo ao longo do tempo</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={stackedBarData} margin={{ top: 40, right: 30, left: 20, bottom: 20 }}>
                <XAxis 
                  dataKey="period" 
                  tick={{ fill: '#ffffff' }} 
                  interval={0}
                  angle={0}
                  textAnchor="middle"
                />
                <YAxis tickFormatter={(value) => formatBRL(value)} tick={{ fill: '#ffffff' }} />
                <Tooltip 
                  formatter={(value: number) => formatBRL(value)}
                  labelStyle={{ color: 'hsl(var(--foreground))' }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px'
                  }}
                />
                <Legend wrapperStyle={{ color: '#ffffff' }} />
                {Object.keys(tipoLabels).map((tipo, index) => {
                  const isLastBar = index === Object.keys(tipoLabels).length - 1;
                  return (
                    <Bar 
                      key={tipo} 
                      dataKey={tipo} 
                      stackId="a" 
                      fill={CHART_COLORS[index % CHART_COLORS.length]}
                      name={tipoLabels[tipo]}
                      label={isLastBar ? {
                        position: 'top',
                        formatter: (value: number, entry: any) => {
                          if (!entry || typeof entry !== 'object') return '';
                          const total = Object.keys(tipoLabels).reduce((sum, t) => {
                            const val = entry[t];
                            return sum + (typeof val === 'number' ? val : 0);
                          }, 0);
                          return total > 0 ? formatBRL(total) : '';
                        },
                        fill: '#ffffff',
                        offset: 10
                      } : false}
                    />
                  );
                })}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
