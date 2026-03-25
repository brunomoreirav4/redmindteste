import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { 
  ChartContainer, 
  ChartTooltip, 
  ChartTooltipContent 
} from "@/components/ui/chart";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  PieChart, 
  Pie, 
  Cell,
  Legend,
  Tooltip,
  AreaChart,
  Area
} from "recharts";
import { DollarSign, TrendingUp, Users, Target, Calendar } from "lucide-react";
import type { SaleWithUserNames } from "@/types/sale";
import { format, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, eachMonthOfInterval, eachQuarterOfInterval, parseISO, isWithinInterval, getQuarter } from "date-fns";
import { ptBR } from "date-fns/locale";

interface SalesChartsProps {
  sales: SaleWithUserNames[];
}

type ViewType = 'monthly' | 'quarterly' | 'annual';

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(142, 76%, 36%)', 'hsl(38, 92%, 50%)', 'hsl(280, 65%, 60%)', 'hsl(0, 72%, 51%)'];

export function SalesCharts({ sales }: SalesChartsProps) {
  const [viewType, setViewType] = useState<ViewType>('monthly');

  // Calcular métricas gerais
  const metrics = useMemo(() => {
    const totalSales = sales.length;
    const totalValue = sales.reduce((sum, sale) => sum + sale.total_value, 0);
    const totalEscopo = sales.reduce((sum, sale) => sum + sale.escopo_value, 0);
    const totalFee = sales.reduce((sum, sale) => sum + sale.fee_value, 0);
    
    // LTV médio por cliente: soma todo valor pago por cada cliente (aquisição + monetização)
    // Agrupa todas as vendas por cliente e soma total_value de cada um
    const clientTotalValues = new Map<string, number>();
    sales.forEach(sale => {
      const clientName = sale.client_name;
      const currentTotal = clientTotalValues.get(clientName) || 0;
      // Soma escopo (aquisição) + fee (monetização recorrente)
      clientTotalValues.set(clientName, currentTotal + sale.total_value);
    });
    
    const uniqueClients = clientTotalValues.size;
    // Média do LTV: soma de todos os valores dividido pelo número de clientes únicos
    const totalClientValue = Array.from(clientTotalValues.values()).reduce((sum, val) => sum + val, 0);
    const avgLTV = uniqueClients > 0 ? totalClientValue / uniqueClients : 0;
    
    // Ticket médio (por venda)
    const avgTicket = totalSales > 0 ? totalValue / totalSales : 0;

    return {
      totalSales,
      totalValue,
      totalEscopo,
      totalFee,
      avgLTV,
      avgTicket,
      uniqueClients
    };
  }, [sales]);

  // Dados de vendas por período
  const salesByPeriod = useMemo(() => {
    if (sales.length === 0) return [];

    const dates = sales.map(s => parseISO(s.sale_date));
    const minDate = new Date(Math.min(...dates.map(d => d.getTime())));
    const maxDate = new Date(Math.max(...dates.map(d => d.getTime())));

    if (viewType === 'monthly') {
      const months = eachMonthOfInterval({ start: startOfMonth(minDate), end: endOfMonth(maxDate) });
      return months.map(month => {
        const monthStart = startOfMonth(month);
        const monthEnd = endOfMonth(month);
        const monthSales = sales.filter(s => {
          const saleDate = parseISO(s.sale_date);
          return isWithinInterval(saleDate, { start: monthStart, end: monthEnd });
        });
        
        return {
          name: format(month, 'MMM/yy', { locale: ptBR }),
          vendas: monthSales.length,
          valor: monthSales.reduce((sum, s) => sum + s.total_value, 0),
          escopo: monthSales.reduce((sum, s) => sum + s.escopo_value, 0),
          fee: monthSales.reduce((sum, s) => sum + s.fee_value, 0),
        };
      });
    } else if (viewType === 'quarterly') {
      const quarters = eachQuarterOfInterval({ start: startOfQuarter(minDate), end: endOfQuarter(maxDate) });
      return quarters.map(quarter => {
        const quarterStart = startOfQuarter(quarter);
        const quarterEnd = endOfQuarter(quarter);
        const quarterSales = sales.filter(s => {
          const saleDate = parseISO(s.sale_date);
          return isWithinInterval(saleDate, { start: quarterStart, end: quarterEnd });
        });
        
        return {
          name: `Q${getQuarter(quarter)}/${format(quarter, 'yy')}`,
          vendas: quarterSales.length,
          valor: quarterSales.reduce((sum, s) => sum + s.total_value, 0),
          escopo: quarterSales.reduce((sum, s) => sum + s.escopo_value, 0),
          fee: quarterSales.reduce((sum, s) => sum + s.fee_value, 0),
        };
      });
    } else {
      // Annual
      const years = Array.from(new Set(sales.map(s => parseISO(s.sale_date).getFullYear()))).sort();
      return years.map(year => {
        const yearSales = sales.filter(s => parseISO(s.sale_date).getFullYear() === year);
        
        return {
          name: year.toString(),
          vendas: yearSales.length,
          valor: yearSales.reduce((sum, s) => sum + s.total_value, 0),
          escopo: yearSales.reduce((sum, s) => sum + s.escopo_value, 0),
          fee: yearSales.reduce((sum, s) => sum + s.fee_value, 0),
        };
      });
    }
  }, [sales, viewType]);

  // Vendas por origem
  const salesByOrigin = useMemo(() => {
    const originMap = new Map<string, { count: number; value: number }>();
    sales.forEach(sale => {
      const origin = sale.lead_origin || 'Não informado';
      const current = originMap.get(origin) || { count: 0, value: 0 };
      originMap.set(origin, { 
        count: current.count + 1, 
        value: current.value + sale.total_value 
      });
    });
    
    return Array.from(originMap.entries()).map(([name, data]) => ({
      name,
      quantidade: data.count,
      valor: data.value
    }));
  }, [sales]);

  // Vendas por tipo
  const salesByType = useMemo(() => {
    const typeMap = new Map<string, { count: number; value: number }>();
    sales.forEach(sale => {
      const type = sale.sale_type || 'Não informado';
      const current = typeMap.get(type) || { count: 0, value: 0 };
      typeMap.set(type, { 
        count: current.count + 1, 
        value: current.value + sale.total_value 
      });
    });
    
    return Array.from(typeMap.entries()).map(([name, data]) => ({
      name,
      quantidade: data.count,
      valor: data.value
    }));
  }, [sales]);

  // Vendas por serviço contratado
  const salesByService = useMemo(() => {
    const serviceMap = new Map<string, number>();
    sales.forEach(sale => {
      (sale.contracted_services || []).forEach(service => {
        serviceMap.set(service, (serviceMap.get(service) || 0) + 1);
      });
    });
    
    return Array.from(serviceMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [sales]);

  // Top clientes por valor
  const topClients = useMemo(() => {
    const clientMap = new Map<string, number>();
    sales.forEach(sale => {
      const current = clientMap.get(sale.client_name) || 0;
      clientMap.set(sale.client_name, current + sale.total_value);
    });
    
    return Array.from(clientMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  }, [sales]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', { 
      style: 'currency', 
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const chartConfig = {
    vendas: { label: "Vendas", color: "hsl(var(--primary))" },
    valor: { label: "Valor", color: "hsl(var(--secondary))" },
    escopo: { label: "Escopo", color: "hsl(142, 76%, 36%)" },
    fee: { label: "Fee", color: "hsl(38, 92%, 50%)" },
  };

  return (
    <div className="space-y-6">
      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <DollarSign className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">LTV Médio</p>
                <p className="text-2xl font-bold">{formatCurrency(metrics.avgLTV)}</p>
                <p className="text-xs text-muted-foreground">{metrics.uniqueClients} clientes</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-green-500/10">
                <TrendingUp className="h-6 w-6 text-green-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Ticket Médio</p>
                <p className="text-2xl font-bold">{formatCurrency(metrics.avgTicket)}</p>
                <p className="text-xs text-muted-foreground">{metrics.totalSales} vendas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-blue-500/10">
                <Target className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Escopo</p>
                <p className="text-2xl font-bold">{formatCurrency(metrics.totalEscopo)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-card">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-orange-500/10">
                <Users className="h-6 w-6 text-orange-500" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Fee</p>
                <p className="text-2xl font-bold">{formatCurrency(metrics.totalFee)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtro de Visão */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Visão Temporal
            </CardTitle>
            <div className="w-48">
              <Select value={viewType} onValueChange={(v: ViewType) => setViewType(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensal</SelectItem>
                  <SelectItem value="quarterly">Trimestral</SelectItem>
                  <SelectItem value="annual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Gráficos de Vendas por Período */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Quantidade de Vendas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[500px]">
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={salesByPeriod}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-muted-foreground" fontSize={12} />
                    <YAxis className="text-muted-foreground" fontSize={12} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="vendas" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ChartContainer>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Valor de Vendas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[500px]">
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <AreaChart data={salesByPeriod}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-muted-foreground" fontSize={12} />
                    <YAxis 
                      className="text-muted-foreground" 
                      fontSize={12}
                      tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                    />
                    <ChartTooltip 
                      content={<ChartTooltipContent />}
                      formatter={(value: number) => formatCurrency(value)}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="valor" 
                      fill="hsl(var(--primary) / 0.3)" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ChartContainer>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Escopo vs Fee */}
      {/* Escopo vs Fee */}
      <Card>
        <CardHeader>
          <CardTitle>Escopo vs Fee por Período</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[600px]">
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={salesByPeriod}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="name" className="text-muted-foreground" fontSize={12} />
                  <YAxis 
                    className="text-muted-foreground" 
                    fontSize={12}
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                  />
                  <ChartTooltip 
                    content={<ChartTooltipContent />}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend />
                  <Bar dataKey="escopo" name="Escopo" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="fee" name="Fee" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Vendas por Origem e Tipo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Vendas por Origem</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[350px]">
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <PieChart>
                    <Pie
                      data={salesByOrigin}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      dataKey="quantidade"
                      nameKey="name"
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                      labelLine={false}
                    >
                      {salesByOrigin.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number, name: string) => [value, 'Quantidade']} />
                  </PieChart>
                </ChartContainer>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Vendas por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <div className="min-w-[400px]">
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={salesByType} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis type="number" className="text-muted-foreground" fontSize={12} />
                    <YAxis type="category" dataKey="name" className="text-muted-foreground" fontSize={12} width={100} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="quantidade" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ChartContainer>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Serviços mais contratados */}
      <Card>
        <CardHeader>
          <CardTitle>Serviços Mais Contratados</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[500px]">
              <ChartContainer config={chartConfig} className="h-[300px]">
                <BarChart data={salesByService} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis type="number" className="text-muted-foreground" fontSize={12} />
                  <YAxis type="category" dataKey="name" className="text-muted-foreground" fontSize={12} width={150} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="value" name="Quantidade" fill="hsl(var(--secondary))" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Top Clientes */}
      <Card>
        <CardHeader>
          <CardTitle>Top 10 Clientes por Valor</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <div className="min-w-[500px]">
              <ChartContainer config={chartConfig} className="h-[400px]">
                <BarChart data={topClients} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis 
                    type="number" 
                    className="text-muted-foreground" 
                    fontSize={12}
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                  />
                  <YAxis type="category" dataKey="name" className="text-muted-foreground" fontSize={12} width={150} />
                  <ChartTooltip 
                    content={<ChartTooltipContent />}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Bar dataKey="value" name="Valor" fill="hsl(142, 76%, 36%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ChartContainer>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
