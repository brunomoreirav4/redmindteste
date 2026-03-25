import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line, LabelList } from "recharts";
import type { Lead } from "@/hooks/useLeads";
import { useSales } from "@/hooks/useSales";
import { format, parseISO, startOfWeek, endOfWeek, startOfQuarter } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DatePresets } from "./DatePresets";

interface LeadMetricsBrokerProps {
  leads: Lead[];
}

const formatBRL = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
};

const faturamentoMap: Record<string, number> = {
  "De 101 mil à 200 mil": 150000,
  "De 201 mil à 400 mil": 300000,
  "De 401 mil à 1 milhão": 700000,
  "De 51 mil à 70 mil": 60000,
  "De 71 mil à 100 mil": 85000,
};

export function LeadMetricsBroker({ leads }: LeadMetricsBrokerProps) {
  const { data: sales = [] } = useSales();
  
  const [filters, setFilters] = useState({
    dataInicio: "",
    dataFim: "",
    sdr: "all",
    bdr: "all",
    closer: "all",
    responsavelCompra: "all",
    granularidade: "monthly" as "daily" | "weekly" | "monthly" | "quarterly"
  });

  // Filtrar apenas leads Broker
  const brokerLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (lead.origin !== "Broker") return false;
      if (filters.sdr !== "all" && lead.sdr !== filters.sdr) return false;
      if (filters.bdr !== "all" && lead.bdr !== filters.bdr) return false;
      if (filters.closer !== "all" && lead.closer !== filters.closer) return false;
      if (filters.responsavelCompra !== "all" && lead.responsavel_compra !== filters.responsavelCompra) return false;
      
      if (filters.dataInicio || filters.dataFim) {
        const leadDate = lead.data_compra;
        if (!leadDate) return false;
        
        const date = new Date(leadDate);
        if (filters.dataInicio && date < new Date(filters.dataInicio)) return false;
        if (filters.dataFim && date > new Date(filters.dataFim)) return false;
      }
      
      return true;
    });
  }, [leads, filters]);

  // Filtrar vendas relacionadas aos leads Broker
  const brokerSales = useMemo(() => {
    const brokerLeadIds = new Set(brokerLeads.map(l => l.id));
    return sales.filter(sale => sale.lead_id && brokerLeadIds.has(sale.lead_id));
  }, [sales, brokerLeads]);

  // Calcular métricas principais
  const mainMetrics = useMemo(() => {
    const receita = brokerSales.reduce((sum, sale) => sum + (sale.valor_venda || 0), 0);
    const investimento = brokerLeads.reduce((sum, lead) => sum + (lead.valor_lead || 0), 0);
    const leadsComprados = brokerLeads.length;
    const numeroVendas = brokerSales.length;

    const roas = investimento > 0 ? receita / investimento : 0;
    const cac = numeroVendas > 0 ? investimento / numeroVendas : 0;
    const cpmql = leadsComprados > 0 ? investimento / leadsComprados : 0;
    const ticketMedio = numeroVendas > 0 
      ? brokerSales.reduce((sum, sale) => sum + (sale.escopo_value || 0), 0) / numeroVendas 
      : 0;

    // Calcular faturamento médio dos leads
    const leadsWithFaturamento = brokerLeads.filter(l => l.faturamento && faturamentoMap[l.faturamento]);
    const fatMedioLeads = leadsWithFaturamento.length > 0
      ? leadsWithFaturamento.reduce((sum, lead) => sum + (faturamentoMap[lead.faturamento!] || 0), 0) / leadsWithFaturamento.length
      : 0;

    return {
      receita,
      investimento,
      roas,
      cac,
      leadsComprados,
      cpmql,
      ticketMedio,
      fatMedioLeads
    };
  }, [brokerLeads, brokerSales]);

  // ROAS e Investimento por Período
  const periodData = useMemo(() => {
    const periodMap = new Map<string, { investimento: number; receita: number; sortKey: Date }>();

    brokerLeads.forEach(lead => {
      const date = lead.data_compra;
      if (!date) return;

      const parsedDate = parseISO(date);
      let periodKey: string;
      let sortKey: Date;

      if (filters.granularidade === "daily") {
        periodKey = format(parsedDate, "dd/MM/yyyy", { locale: ptBR });
        sortKey = parsedDate;
      } else if (filters.granularidade === "weekly") {
        const weekStart = startOfWeek(parsedDate, { locale: ptBR });
        const weekEnd = endOfWeek(parsedDate, { locale: ptBR });
        periodKey = `${format(weekStart, "dd", { locale: ptBR })} - ${format(weekEnd, "dd/MM", { locale: ptBR })}`;
        sortKey = weekStart;
      } else if (filters.granularidade === "monthly") {
        periodKey = format(parsedDate, "MMM/yyyy", { locale: ptBR });
        sortKey = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
      } else {
        const quarterStart = startOfQuarter(parsedDate);
        periodKey = format(quarterStart, "QQQ-yyyy", { locale: ptBR });
        sortKey = quarterStart;
      }
      
      if (!periodMap.has(periodKey)) {
        periodMap.set(periodKey, { investimento: 0, receita: 0, sortKey });
      }

      const period = periodMap.get(periodKey)!;
      period.investimento += lead.valor_lead || 0;
    });

    brokerSales.forEach(sale => {
      if (!sale.sale_date) return;
      const parsedDate = parseISO(sale.sale_date);
      let periodKey: string;

      if (filters.granularidade === "daily") {
        periodKey = format(parsedDate, "dd/MM/yyyy", { locale: ptBR });
      } else if (filters.granularidade === "weekly") {
        const weekStart = startOfWeek(parsedDate, { locale: ptBR });
        const weekEnd = endOfWeek(parsedDate, { locale: ptBR });
        periodKey = `${format(weekStart, "dd", { locale: ptBR })} - ${format(weekEnd, "dd/MM", { locale: ptBR })}`;
      } else if (filters.granularidade === "monthly") {
        periodKey = format(parsedDate, "MMM/yyyy", { locale: ptBR });
      } else {
        const quarterStart = startOfQuarter(parsedDate);
        periodKey = format(quarterStart, "QQQ-yyyy", { locale: ptBR });
      }
      
      if (!periodMap.has(periodKey)) {
        const sortKey = parsedDate;
        periodMap.set(periodKey, { investimento: 0, receita: 0, sortKey });
      }

      const period = periodMap.get(periodKey)!;
      period.receita += sale.valor_venda || 0;
    });

    return Array.from(periodMap.entries())
      .map(([period, data]) => ({
        period,
        investimento: data.investimento,
        roas: data.investimento > 0 ? Number((data.receita / data.investimento).toFixed(2)) : 0,
        sortKey: data.sortKey
      }))
      .sort((a, b) => a.sortKey.getTime() - b.sortKey.getTime());
  }, [brokerLeads, brokerSales, filters.granularidade]);

  // ROAS e Investimento por Faturamento (ordenado por valor de faturamento)
  const faturamentoData = useMemo(() => {
    const fatMap = new Map<string, { investimento: number; receita: number; order: number }>();

    // Mapeamento de ordem de faturamento (do menor para o maior)
    const faturamentoOrder: Record<string, number> = {
      "De 51 mil à 70 mil": 1,
      "De 71 mil à 100 mil": 2,
      "De 101 mil à 200 mil": 3,
      "De 201 mil à 400 mil": 4,
      "De 401 mil à 1 milhão": 5,
    };

    brokerLeads.forEach(lead => {
      if (!lead.faturamento) return;
      
      if (!fatMap.has(lead.faturamento)) {
        fatMap.set(lead.faturamento, { investimento: 0, receita: 0, order: faturamentoOrder[lead.faturamento] || 99 });
      }

      const fat = fatMap.get(lead.faturamento)!;
      fat.investimento += lead.valor_lead || 0;

      // Buscar receita da venda relacionada
      const sale = brokerSales.find(s => s.lead_id === lead.id);
      if (sale) {
        fat.receita += sale.valor_venda || 0;
      }
    });

    return Array.from(fatMap.entries())
      .map(([faturamento, data]) => ({
        faturamento: faturamento.replace("De ", "").replace(" mil", "K").replace(" milhão", "M"),
        investimento: data.investimento,
        roas: data.investimento > 0 ? Number((data.receita / data.investimento).toFixed(2)) : 0,
        order: data.order
      }))
      .sort((a, b) => a.order - b.order);
  }, [brokerLeads, brokerSales]);

  // CPMQL e Leads por Período
  const cpmqlPeriodData = useMemo(() => {
    const periodMap = new Map<string, { investimento: number; leadsCount: number; sortKey: Date }>();

    brokerLeads.forEach(lead => {
      const date = lead.data_compra;
      if (!date) return;

      const parsedDate = parseISO(date);
      let periodKey: string;
      let sortKey: Date;

      if (filters.granularidade === "daily") {
        periodKey = format(parsedDate, "dd/MM/yyyy", { locale: ptBR });
        sortKey = parsedDate;
      } else if (filters.granularidade === "weekly") {
        const weekStart = startOfWeek(parsedDate, { locale: ptBR });
        const weekEnd = endOfWeek(parsedDate, { locale: ptBR });
        periodKey = `${format(weekStart, "dd", { locale: ptBR })} - ${format(weekEnd, "dd/MM", { locale: ptBR })}`;
        sortKey = weekStart;
      } else if (filters.granularidade === "monthly") {
        periodKey = format(parsedDate, "MMM/yyyy", { locale: ptBR });
        sortKey = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
      } else {
        const quarterStart = startOfQuarter(parsedDate);
        periodKey = format(quarterStart, "QQQ-yyyy", { locale: ptBR });
        sortKey = quarterStart;
      }
      
      if (!periodMap.has(periodKey)) {
        periodMap.set(periodKey, { investimento: 0, leadsCount: 0, sortKey });
      }

      const period = periodMap.get(periodKey)!;
      period.investimento += lead.valor_lead || 0;
      period.leadsCount++;
    });

    return Array.from(periodMap.entries())
      .map(([period, data]) => ({
        period,
        cpmql: data.leadsCount > 0 ? data.investimento / data.leadsCount : 0,
        leadsComprados: data.leadsCount,
        sortKey: data.sortKey
      }))
      .sort((a, b) => a.sortKey.getTime() - b.sortKey.getTime());
  }, [brokerLeads, filters.granularidade]);

  // Faturamento dos Leads por Período
  const faturamentoPeriodData = useMemo(() => {
    const periodMap = new Map<string, { faturamento: number; sortKey: Date }>();

    brokerLeads.forEach(lead => {
      const date = lead.data_compra;
      if (!date || !lead.faturamento || !faturamentoMap[lead.faturamento]) return;

      const parsedDate = parseISO(date);
      let periodKey: string;
      let sortKey: Date;

      if (filters.granularidade === "daily") {
        periodKey = format(parsedDate, "dd/MM/yyyy", { locale: ptBR });
        sortKey = parsedDate;
      } else if (filters.granularidade === "weekly") {
        const weekStart = startOfWeek(parsedDate, { locale: ptBR });
        const weekEnd = endOfWeek(parsedDate, { locale: ptBR });
        periodKey = `${format(weekStart, "dd", { locale: ptBR })} - ${format(weekEnd, "dd/MM", { locale: ptBR })}`;
        sortKey = weekStart;
      } else if (filters.granularidade === "monthly") {
        periodKey = format(parsedDate, "MMM/yyyy", { locale: ptBR });
        sortKey = new Date(parsedDate.getFullYear(), parsedDate.getMonth(), 1);
      } else {
        const quarterStart = startOfQuarter(parsedDate);
        periodKey = format(quarterStart, "QQQ-yyyy", { locale: ptBR });
        sortKey = quarterStart;
      }
      
      if (!periodMap.has(periodKey)) {
        periodMap.set(periodKey, { faturamento: 0, sortKey });
      }

      const period = periodMap.get(periodKey)!;
      period.faturamento += faturamentoMap[lead.faturamento];
    });

    return Array.from(periodMap.entries())
      .map(([period, data]) => ({
        period,
        faturamento: data.faturamento,
        sortKey: data.sortKey
      }))
      .sort((a, b) => a.sortKey.getTime() - b.sortKey.getTime());
  }, [brokerLeads, filters.granularidade]);

  // Extrair valores únicos para filtros
  const uniqueSdrs = Array.from(new Set(leads.filter(l => l.origin === "Broker").map(l => l.sdr).filter(Boolean))) as string[];
  const uniqueBdrs = Array.from(new Set(leads.filter(l => l.origin === "Broker").map(l => l.bdr).filter(Boolean))) as string[];
  const uniqueClosers = Array.from(new Set(leads.filter(l => l.origin === "Broker").map(l => l.closer).filter(Boolean))) as string[];
  const uniqueResponsaveis = Array.from(new Set(leads.filter(l => l.origin === "Broker").map(l => l.responsavel_compra).filter(Boolean))) as string[];

  // Formatar número compacto para Fat Médio
  const formatCompact = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toFixed(0);
  };

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-sm font-medium text-foreground">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <Label>Data Início</Label>
              <Input
                type="date"
                value={filters.dataInicio}
                onChange={(e) => setFilters({ ...filters, dataInicio: e.target.value })}
              />
            </div>
            <div>
              <Label>Data Fim</Label>
              <Input
                type="date"
                value={filters.dataFim}
                onChange={(e) => setFilters({ ...filters, dataFim: e.target.value })}
              />
            </div>
            <div>
              <Label>Granularidade</Label>
              <Select value={filters.granularidade} onValueChange={(value: any) => setFilters({ ...filters, granularidade: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Diário</SelectItem>
                  <SelectItem value="weekly">Semanal</SelectItem>
                  <SelectItem value="monthly">Mensal</SelectItem>
                  <SelectItem value="quarterly">Quarter</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          {/* Predefinições de Data */}
          <div className="mt-4">
            <Label className="mb-2 block">Predefinições de Data</Label>
            <DatePresets
              onSelect={(startDate, endDate) => {
                setFilters({ ...filters, dataInicio: startDate, dataFim: endDate });
              }}
            />
            <div>
              <Label>SDR</Label>
              <Select value={filters.sdr} onValueChange={(value) => setFilters({ ...filters, sdr: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {uniqueSdrs.map(sdr => (
                    <SelectItem key={sdr} value={sdr}>{sdr}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>BDR</Label>
              <Select value={filters.bdr} onValueChange={(value) => setFilters({ ...filters, bdr: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {uniqueBdrs.map(bdr => (
                    <SelectItem key={bdr} value={bdr}>{bdr}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Closer</Label>
              <Select value={filters.closer} onValueChange={(value) => setFilters({ ...filters, closer: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {uniqueClosers.map(closer => (
                    <SelectItem key={closer} value={closer}>{closer}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Responsável pela Compra</Label>
              <Select value={filters.responsavelCompra} onValueChange={(value) => setFilters({ ...filters, responsavelCompra: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {uniqueResponsaveis.map(resp => (
                    <SelectItem key={resp} value={resp}>{resp}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { value: formatBRL(mainMetrics.receita), label: "Receita" },
          { value: formatBRL(mainMetrics.investimento), label: "Investimento" },
          { value: mainMetrics.roas.toFixed(2), label: "ROAS" },
          { value: formatBRL(mainMetrics.cac), label: "CAC" },
          { value: String(mainMetrics.leadsComprados), label: "Leads" },
          { value: formatBRL(mainMetrics.cpmql), label: "CPMQL" },
          { value: formatBRL(mainMetrics.ticketMedio), label: "Ticket" },
          { value: formatCompact(mainMetrics.fatMedioLeads), label: "Fat Médio" },
        ].map((metric) => (
          <Card key={metric.label} className="min-w-0">
            <CardContent className="p-3 lg:pt-5 lg:px-4 lg:pb-4">
              <div className="text-center">
                <p className="text-sm sm:text-lg lg:text-xl font-extrabold tracking-[-0.03em] leading-none text-foreground truncate">{metric.value}</p>
                <p className="text-[10px] font-medium text-muted-foreground/50 mt-2 uppercase tracking-[0.06em] truncate">{metric.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ROAS e Investimento por Período */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-[-0.01em]">ROAS e Investimento por Período</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={periodData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="period" stroke="hsl(var(--foreground))" />
                <YAxis yAxisId="left" stroke="hsl(var(--foreground))" tickFormatter={(value) => formatBRL(value)} />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--foreground))'
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === "investimento") return [formatBRL(value), "Investimento"];
                    return [value, "ROAS"];
                  }}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="investimento" fill="hsl(var(--primary))" name="Investimento">
                  <LabelList position="top" formatter={(value: any) => formatBRL(value)} fill="hsl(var(--foreground))" fontSize={10} />
                </Bar>
                <Bar yAxisId="right" dataKey="roas" fill="hsl(var(--chart-2))" name="ROAS">
                  <LabelList position="top" fill="hsl(var(--foreground))" fontSize={10} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* ROAS e Investimento por Faturamento */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-[-0.01em]">ROAS e Investimento por Faturamento</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={faturamentoData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="faturamento" stroke="hsl(var(--foreground))" angle={-45} textAnchor="end" height={80} />
                <YAxis yAxisId="left" stroke="hsl(var(--foreground))" tickFormatter={(value) => formatBRL(value)} />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--foreground))'
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === "investimento") return [formatBRL(value), "Investimento"];
                    return [value, "ROAS"];
                  }}
                />
                <Legend />
                <Bar yAxisId="left" dataKey="investimento" fill="hsl(var(--primary))" name="Investimento">
                  <LabelList position="top" formatter={(value: any) => formatBRL(value)} fill="hsl(var(--foreground))" fontSize={10} />
                </Bar>
                <Bar yAxisId="right" dataKey="roas" fill="hsl(var(--chart-2))" name="ROAS">
                  <LabelList position="top" fill="hsl(var(--foreground))" fontSize={10} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* CPMQL e Leads por Período */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-[-0.01em]">CPMQL e Leads por Período</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={cpmqlPeriodData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="period" stroke="hsl(var(--foreground))" />
                <YAxis yAxisId="left" stroke="hsl(var(--foreground))" tickFormatter={(value) => formatBRL(value)} />
                <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--foreground))'
                  }}
                  formatter={(value: any, name: string) => {
                    if (name === "cpmql") return [formatBRL(value), "CPMQL"];
                    return [value, "Leads Comprados"];
                  }}
                />
                <Legend />
                <Line yAxisId="left" type="monotone" dataKey="cpmql" stroke="hsl(var(--primary))" strokeWidth={2} name="CPMQL" dot={{ r: 4 }}>
                  <LabelList position="top" formatter={(value: any) => formatBRL(value)} fill="hsl(var(--foreground))" fontSize={10} />
                </Line>
                <Line yAxisId="right" type="monotone" dataKey="leadsComprados" stroke="hsl(var(--chart-2))" strokeWidth={2} name="Leads Comprados" dot={{ r: 4 }}>
                  <LabelList position="bottom" fill="hsl(var(--foreground))" fontSize={10} />
                </Line>
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Faturamento dos Leads por Período */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-[-0.01em]">Faturamento dos Leads por Período</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={faturamentoPeriodData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="period" stroke="hsl(var(--foreground))" />
                <YAxis stroke="hsl(var(--foreground))" tickFormatter={(value) => formatBRL(value)} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--foreground))'
                  }}
                  formatter={(value: any) => [formatBRL(value), "Faturamento"]}
                />
                <Bar dataKey="faturamento" fill="hsl(var(--primary))" name="Faturamento">
                  <LabelList position="top" formatter={(value: any) => formatBRL(value)} fill="hsl(var(--foreground))" fontSize={10} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
