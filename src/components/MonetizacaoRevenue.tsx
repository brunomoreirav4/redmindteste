import { useMemo, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown, DollarSign, TrendingUp, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO, startOfMonth, endOfMonth, startOfWeek, endOfWeek, startOfQuarter, endOfQuarter } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CartesianGrid, Line, LineChart, XAxis, YAxis, Tooltip, Pie, PieChart, Cell, Legend, Bar, BarChart, ResponsiveContainer, LabelList } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import type { MonetizacaoDealWithRelations } from '@/hooks/useMonetizacaoDeals';
import { useClients } from '@/hooks/useClients';
import { useSquads } from '@/hooks/useSquads';
import { Label } from '@/components/ui/label';
import { Calendar } from '@/components/ui/calendar';

// Função para formatar valores em Real brasileiro
const formatBRL = (value: number): string => {
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// Função para ordenar períodos (datas)
const sortPeriods = (a: string, b: string, granularity: string): number => {
  if (granularity === 'quarterly') {
    const [qA, yearA] = a.replace('Q', '').split('-');
    const [qB, yearB] = b.replace('Q', '').split('-');
    const fullYearA = parseInt('20' + yearA);
    const fullYearB = parseInt('20' + yearB);
    
    if (fullYearA !== fullYearB) {
      return fullYearA - fullYearB;
    }
    return parseInt(qA) - parseInt(qB);
  }
  
  if (granularity === 'monthly') {
    // Formato: MMM/yy (ex: "jan/25", "fev/25")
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
    // Formato: dd/MM/yy (ex: "01/01/25")
    const [dayA, monthA, yearA] = a.split('/');
    const [dayB, monthB, yearB] = b.split('/');
    const dateA = new Date(2000 + parseInt(yearA), parseInt(monthA) - 1, parseInt(dayA));
    const dateB = new Date(2000 + parseInt(yearB), parseInt(monthB) - 1, parseInt(dayB));
    return dateA.getTime() - dateB.getTime();
  }
  
  if (granularity === 'weekly') {
    // Formato: "DD - DD/MM" (ex: "01 - 07/01")
    // Extrair a segunda data para ordenar
    const extractDate = (weekStr: string) => {
      const parts = weekStr.split(' - ')[1]; // "07/01"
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

interface MonetizacaoRevenueProps {
  deals: MonetizacaoDealWithRelations[];
}

export const MonetizacaoRevenue = ({ deals }: MonetizacaoRevenueProps) => {
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [filters, setFilters] = useState({
    startDate: null as Date | null,
    endDate: null as Date | null,
    client: 'all',
    squad: 'all',
    tipoMonetizacao: 'all',
    granularity: 'monthly' as 'daily' | 'weekly' | 'monthly' | 'quarterly',
  });

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === filters.client),
    [clients, filters.client]
  );

  // Filtrar apenas deals ganhos
  const wonDeals = useMemo(() => {
    return deals.filter(deal => deal.status?.toLowerCase() === 'ganho');
  }, [deals]);

  // Aplicar filtros
  const filteredDeals = useMemo(() => {
    return wonDeals.filter(deal => {
      // Filtro de data (usando data_ganho)
      if (filters.startDate && deal.data_ganho && deal.data_ganho < format(filters.startDate, 'yyyy-MM-dd')) return false;
      if (filters.endDate && deal.data_ganho && deal.data_ganho > format(filters.endDate, 'yyyy-MM-dd')) return false;

      // Filtro de cliente
      if (filters.client !== 'all' && deal.client_id !== filters.client) return false;

      // Filtro de squad
      if (filters.squad !== 'all') {
        const client = clients.find(c => c.id === deal.client_id);
        if (!client || client.squad_id !== filters.squad) return false;
      }

      // Filtro de tipo de monetização
      if (filters.tipoMonetizacao !== 'all' && deal.tipo_monetizacao !== filters.tipoMonetizacao) return false;

      return true;
    });
  }, [wonDeals, filters, clients]);

  // Calcular métricas
  const metrics = useMemo(() => {
    const totalValue = filteredDeals.reduce((sum, deal) => 
      sum + (deal.fee_value || 0) + (deal.ot_value || 0), 0
    );
    const totalCount = filteredDeals.length;
    const averageValue = totalCount > 0 ? totalValue / totalCount : 0;

    return { totalValue, totalCount, averageValue };
  }, [filteredDeals]);

  // Dados do gráfico de pizza (Tipo de Monetização)
  const pieData = useMemo(() => {
    const typeMap = new Map<string, number>();

    filteredDeals.forEach(deal => {
      const type = deal.tipo_monetizacao || 'Não especificado';
      const value = (deal.fee_value || 0) + (deal.ot_value || 0);
      typeMap.set(type, (typeMap.get(type) || 0) + value);
    });

    return Array.from(typeMap.entries()).map(([name, value]) => ({
      name,
      value,
    }));
  }, [filteredDeals]);

  const COLORS = ['hsl(18, 75%, 46%)', 'hsl(26, 70%, 36%)', 'hsl(34, 65%, 42%)', 'hsl(42, 60%, 48%)'];

  // Dados do gráfico de linha (Valor por Data)
  const lineChartData = useMemo(() => {
    const dataMap = new Map<string, number>();

    filteredDeals.forEach(deal => {
      const dateToUse = deal.data_ganho || deal.data_account_planning;
      if (!dateToUse) return;

      const date = parseISO(dateToUse);
      let key: string;

      switch (filters.granularity) {
        case 'daily':
          key = format(date, 'dd/MM/yy', { locale: ptBR });
          break;
        case 'weekly':
          const weekStart = startOfWeek(date, { weekStartsOn: 1 });
          const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
          key = `${format(weekStart, 'dd', { locale: ptBR })} - ${format(weekEnd, 'dd/MM', { locale: ptBR })}`;
          break;
        case 'monthly':
          key = format(date, 'MMM/yy', { locale: ptBR });
          break;
        case 'quarterly':
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          key = `Q${quarter}-${format(date, 'yy', { locale: ptBR })}`;
          break;
      }

      const value = (deal.fee_value || 0) + (deal.ot_value || 0);
      dataMap.set(key, (dataMap.get(key) || 0) + value);
    });

    return Array.from(dataMap.entries())
      .map(([period, value]) => ({ period, value }))
      .sort((a, b) => sortPeriods(a.period, b.period, filters.granularity));
  }, [filteredDeals, filters.granularity]);

  // Dados do gráfico de barras empilhadas (Tipo por Data)
  const stackedBarData = useMemo(() => {
    const dataMap = new Map<string, { [key: string]: number }>();

    filteredDeals.forEach(deal => {
      const dateToUse = deal.data_ganho || deal.data_account_planning;
      if (!dateToUse) return;

      const date = parseISO(dateToUse);
      let key: string;

      switch (filters.granularity) {
        case 'daily':
          key = format(date, 'dd/MM/yy', { locale: ptBR });
          break;
        case 'weekly':
          const weekStart = startOfWeek(date, { weekStartsOn: 1 });
          const weekEnd = endOfWeek(date, { weekStartsOn: 1 });
          key = `${format(weekStart, 'dd', { locale: ptBR })} - ${format(weekEnd, 'dd/MM', { locale: ptBR })}`;
          break;
        case 'monthly':
          key = format(date, 'MMM/yy', { locale: ptBR });
          break;
        case 'quarterly':
          const quarter = Math.floor(date.getMonth() / 3) + 1;
          key = `Q${quarter}-${format(date, 'yy', { locale: ptBR })}`;
          break;
      }

      const type = deal.tipo_monetizacao || 'Não especificado';
      const value = (deal.fee_value || 0) + (deal.ot_value || 0);

      if (!dataMap.has(key)) {
        dataMap.set(key, {});
      }

      const periodData = dataMap.get(key)!;
      periodData[type] = (periodData[type] || 0) + value;
    });

    return Array.from(dataMap.entries())
      .map(([period, types]) => ({ period, ...types }))
      .sort((a, b) => sortPeriods(a.period, b.period, filters.granularity));
  }, [filteredDeals, filters.granularity]);

  // Obter tipos únicos para as barras
  const uniqueTypes = useMemo(() => {
    const types = new Set<string>();
    filteredDeals.forEach(deal => {
      if (deal.tipo_monetizacao) types.add(deal.tipo_monetizacao);
    });
    return Array.from(types);
  }, [filteredDeals]);

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <div className="flex gap-4 flex-wrap">
        <div className="flex flex-col gap-2">
          <Label>Data Início</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                {filters.startDate ? format(filters.startDate, 'dd/MM/yyyy') : 'Selecione...'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={filters.startDate || undefined}
                onSelect={(date) => setFilters({ ...filters, startDate: date || null })}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Data Fim</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                {filters.endDate ? format(filters.endDate, 'dd/MM/yyyy') : 'Selecione...'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={filters.endDate || undefined}
                onSelect={(date) => setFilters({ ...filters, endDate: date || null })}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Cliente</Label>
          <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={clientSearchOpen}
                className="w-[250px] justify-between"
              >
                {filters.client !== 'all' ? selectedClient?.name : 'Todos os clientes'}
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
                        setFilters({ ...filters, client: 'all' });
                        setClientSearchOpen(false);
                      }}
                    >
                      <Check className={cn('mr-2 h-4 w-4', filters.client === 'all' ? 'opacity-100' : 'opacity-0')} />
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
                        <Check className={cn('mr-2 h-4 w-4', filters.client === client.id ? 'opacity-100' : 'opacity-0')} />
                        {client.name}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Squad</Label>
          <Select value={filters.squad} onValueChange={(value) => setFilters({ ...filters, squad: value })}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Filtro de Squad" />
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
        </div>

        <div className="flex flex-col gap-2">
          <Label>Tipo de Monetização</Label>
          <Select value={filters.tipoMonetizacao} onValueChange={(value) => setFilters({ ...filters, tipoMonetizacao: value })}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Tipo de Monetização" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os tipos</SelectItem>
              <SelectItem value="Variável">Variável</SelectItem>
              <SelectItem value="Stack Digital">Stack Digital</SelectItem>
              <SelectItem value="Recorrente">Recorrente</SelectItem>
              <SelectItem value="One Time">One Time</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label>Visualização de Data</Label>
          <Select value={filters.granularity} onValueChange={(value: any) => setFilters({ ...filters, granularity: value })}>
            <SelectTrigger className="w-[200px]">
              <SelectValue placeholder="Granularidade" />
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

      {/* Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total de Monetização</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {formatBRL(metrics.totalValue)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Quantidade de Monetização</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalCount}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Médio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">R$ {formatBRL(metrics.averageValue)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico de Linha - Valor por Data */}
        <Card>
          <CardHeader>
            <CardTitle>Valor de Monetização por Data</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                value: {
                  label: 'Valor',
                  color: 'hsl(18, 75%, 46%)',
                },
              }}
              className="h-[300px]"
            >
              <LineChart data={lineChartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="period" className="text-muted-foreground" />
                <YAxis className="text-muted-foreground" tickFormatter={(value) => `R$ ${formatBRL(value)}`} />
                <ChartTooltip 
                  content={<ChartTooltipContent />}
                  formatter={(value: number) => [`R$ ${formatBRL(value)}`, 'Valor']}
                />
                <Line type="monotone" dataKey="value" stroke="var(--color-value)" strokeWidth={3} dot={{ fill: 'var(--color-value)', r: 4 }}>
                  <LabelList dataKey="value" position="top" formatter={(value: number) => `R$ ${formatBRL(value)}`} />
                </Line>
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* Gráfico de Pizza - Tipo de Monetização */}
        <Card>
          <CardHeader>
            <CardTitle>Tipo de Monetização</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent, value }) => `${name}: R$ ${formatBRL(value)} (${(percent * 100).toFixed(0)}%)`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `R$ ${formatBRL(value)}`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Gráfico de Barras Empilhadas - Tipo por Data */}
      <Card>
        <CardHeader>
          <CardTitle>Valor de Monetização por Tipo e Data</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stackedBarData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis dataKey="period" tick={{ fill: 'white' }} stroke="white" />
                <YAxis tick={{ fill: 'white' }} stroke="white" tickFormatter={(value) => `R$ ${formatBRL(value)}`} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'white'
                  }}
                  formatter={(value: number, name: string) => [`R$ ${formatBRL(value)}`, name]}
                />
                <Legend wrapperStyle={{ color: 'white' }} />
                {uniqueTypes.map((type, index) => (
                  <Bar 
                    key={type}
                    dataKey={type} 
                    stackId="a" 
                    fill={COLORS[index % COLORS.length]}
                    radius={index === uniqueTypes.length - 1 ? [4, 4, 0, 0] : undefined}
                  >
                    <LabelList 
                      dataKey={type} 
                      position="center" 
                      formatter={(value: number) => value > 0 ? `${type}: R$ ${formatBRL(value)}` : ''}
                      style={{ fill: 'white', fontSize: '10px', fontWeight: 'bold' }}
                    />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
