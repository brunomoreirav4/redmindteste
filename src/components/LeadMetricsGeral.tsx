import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from "recharts";
import type { Lead } from "@/hooks/useLeads";
import { useUsers } from "@/hooks/useUsers";
import { useSales } from "@/hooks/useSales";
import { differenceInDays, startOfQuarter, startOfWeek, endOfWeek, format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { SalesFunnelChart } from "./SalesFunnelChart";
import { DatePresets } from "./DatePresets";

interface LeadMetricsGeralProps {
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

export function LeadMetricsGeral({ leads }: LeadMetricsGeralProps) {
  const { data: users = [] } = useUsers();
  const { data: sales = [] } = useSales();
  const [filters, setFilters] = useState({
    dataInicio: "",
    dataFim: "",
    sdr: "all",
    bdr: "all",
    closer: "all",
    responsavelCompra: "all",
    origem: "all",
    granularidade: "monthly" as "daily" | "weekly" | "monthly" | "quarterly"
  });

  // Filtrar leads
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      if (filters.sdr !== "all" && lead.sdr !== filters.sdr) return false;
      if (filters.bdr !== "all" && lead.bdr !== filters.bdr) return false;
      if (filters.closer !== "all" && lead.closer !== filters.closer) return false;
      if (filters.responsavelCompra !== "all" && lead.responsavel_compra !== filters.responsavelCompra) return false;
      if (filters.origem !== "all" && lead.origin !== filters.origem) return false;
      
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

  // Calcular métricas do funil
  const funnelMetrics = useMemo(() => {
    // DEBUG: Mostrar todos os status únicos dos leads filtrados
    const uniqueStatuses = [...new Set(filteredLeads.map(l => l.status))];
    console.log("🔍 DEBUG - Status únicos dos leads filtrados:", uniqueStatuses);
    console.log("🔍 DEBUG - Total de leads filtrados:", filteredLeads.length);
    
    // Definir quais status pertencem a cada etapa base (antes da soma cumulativa)
    // Incluindo variações de grafia e espaços
    const leadsCompradosStatus = [
      "Comprado/ Cadastrado",
      "Comprado/Cadastrado",
      "Gatekeeper Conectado", 
      "Lead Perdido - Gatekeeper",
      "Tentativa de Contato",
      "Lead Perdido - SDR - Sem Contato"
    ];
    
    const conexaoStatus = [
      "Conexão",
      "Steakholder Conectado",
      "Stakeholder Conectado",
      "Lead Perdido - Steakholder",
      "Lead Perdido - Stakeholder"
    ];
    
    const reuniaoAgendadaStatus = [
      "NoShow",
      "No Show",
      "Reunião Agendada",
      "Reuniao Agendada",
      "Lead Perdido - SDR" // Caiu depois da conexão, antes da reunião
    ];
    
    const reuniaoRealizadaStatus = [
      "Reunião Realizada",
      "Reuniao Realizada"
    ];
    
    const propostaEnviadaStatus = [
      "Proposta Enviada",
      "Lead Perdido" // Proposta foi enviada, mas foi negada
    ];
    
    const ganhoStatus = ["Ganho"];

    // Contar leads em cada etapa base
    const leadsComprados = filteredLeads.filter(l => leadsCompradosStatus.includes(l.status)).length;
    const conexao = filteredLeads.filter(l => conexaoStatus.includes(l.status)).length;
    const reuniaoAgendada = filteredLeads.filter(l => reuniaoAgendadaStatus.includes(l.status)).length;
    const reuniaoRealizada = filteredLeads.filter(l => reuniaoRealizadaStatus.includes(l.status)).length;
    const propostaEnviada = filteredLeads.filter(l => propostaEnviadaStatus.includes(l.status)).length;
    const ganho = filteredLeads.filter(l => ganhoStatus.includes(l.status)).length;

    // DEBUG: Mostrar contagem por etapa
    console.log("🔍 DEBUG - Contagem por etapa:", {
      leadsComprados,
      conexao,
      reuniaoAgendada,
      reuniaoRealizada,
      propostaEnviada,
      ganho
    });

    // Verificar se há leads não categorizados
    const allKnownStatuses = [
      ...leadsCompradosStatus,
      ...conexaoStatus,
      ...reuniaoAgendadaStatus,
      ...reuniaoRealizadaStatus,
      ...propostaEnviadaStatus,
      ...ganhoStatus
    ];
    const uncategorizedLeads = filteredLeads.filter(l => !allKnownStatuses.includes(l.status));
    if (uncategorizedLeads.length > 0) {
      console.warn("⚠️ DEBUG - Leads NÃO CATEGORIZADOS:", uncategorizedLeads.map(l => ({ empresa: l.empresa, status: l.status })));
    }

    // Aplicar lógica cumulativa (cada etapa soma as seguintes)
    const leadsTotal = leadsComprados + conexao + reuniaoAgendada + reuniaoRealizada + propostaEnviada + ganho;
    const conexaoTotal = conexao + reuniaoAgendada + reuniaoRealizada + propostaEnviada + ganho;
    const reuniaoAgendadaTotal = reuniaoAgendada + reuniaoRealizada + propostaEnviada + ganho;
    const reuniaoRealizadaTotal = reuniaoRealizada + propostaEnviada + ganho;
    const propostaEnviadaTotal = propostaEnviada + ganho;
    const ganhoTotal = ganho;

    return [
      { stage: "Leads", count: leadsTotal, percentage: 100 },
      { stage: "Conexão", count: conexaoTotal, percentage: leadsTotal > 0 ? (conexaoTotal / leadsTotal) * 100 : 0 },
      { stage: "Reunião Agendada", count: reuniaoAgendadaTotal, percentage: leadsTotal > 0 ? (reuniaoAgendadaTotal / leadsTotal) * 100 : 0 },
      { stage: "Reunião Realizada", count: reuniaoRealizadaTotal, percentage: leadsTotal > 0 ? (reuniaoRealizadaTotal / leadsTotal) * 100 : 0 },
      { stage: "Proposta Enviada", count: propostaEnviadaTotal, percentage: leadsTotal > 0 ? (propostaEnviadaTotal / leadsTotal) * 100 : 0 },
      { stage: "Ganho", count: ganhoTotal, percentage: leadsTotal > 0 ? (ganhoTotal / leadsTotal) * 100 : 0 }
    ];
  }, [filteredLeads]);

  // Calcular taxas de conversão
  const conversionMetrics = useMemo(() => {
    const reuniaoAgendadaLeads = filteredLeads.filter(l => 
      ["NoShow", "Reunião Agendada", "Reunião Realizada", "Proposta Enviada", "Ganho"].includes(l.status)
    );
    const reuniaoRealizadaLeads = filteredLeads.filter(l => 
      ["Reunião Realizada", "Proposta Enviada", "Ganho"].includes(l.status)
    );
    const ganhoLeads = filteredLeads.filter(l => l.status === "Ganho");

    const totalLeads = filteredLeads.length;
    const rmCount = reuniaoAgendadaLeads.length;
    const rrCount = reuniaoRealizadaLeads.length;
    const ganhoCount = ganhoLeads.length;

    return {
      rmToRr: rmCount > 0 ? ((rrCount / rmCount) * 100).toFixed(0) : "0",
      leadToRm: totalLeads > 0 ? ((rmCount / totalLeads) * 100).toFixed(0) : "0",
      leadToRr: totalLeads > 0 ? ((rrCount / totalLeads) * 100).toFixed(0) : "0",
      rrToGanho: rrCount > 0 ? ((ganhoCount / rrCount) * 100).toFixed(0) : "0",
      leadToGanho: totalLeads > 0 ? ((ganhoCount / totalLeads) * 100).toFixed(0) : "0"
    };
  }, [filteredLeads]);

  // Calcular Time to Appointment e Time to Close
  const timeMetrics = useMemo(() => {
    // Time to Appointment: data_agendamento - data_compra
    const leadsWithAppointment = filteredLeads.filter(l => 
      l.data_agendamento && l.data_compra
    );
    
    const timeToAppointmentDays = leadsWithAppointment.map(l => 
      differenceInDays(new Date(l.data_agendamento!), new Date(l.data_compra!))
    );

    const avgTimeToAppointment = timeToAppointmentDays.length > 0
      ? (timeToAppointmentDays.reduce((a, b) => a + b, 0) / timeToAppointmentDays.length).toFixed(2)
      : "0";

    // Time to Close: sale_date (da tabela sales) - data_reuniao (do lead)
    // Buscar leads ganhos que tenham data_reuniao
    const leadsWon = filteredLeads.filter(l => 
      l.status === "Ganho"
    );

    console.log("🔍 DEBUG Time to Close - Leads ganhos:", leadsWon.map(l => ({
      id: l.id,
      empresa: l.empresa,
      data_reuniao: l.data_reuniao,
      status: l.status
    })));

    console.log("🔍 DEBUG Time to Close - Vendas com lead_id:", sales.filter(s => s.lead_id).map(s => ({
      id: s.id,
      lead_id: s.lead_id,
      sale_date: s.sale_date,
      client_name: s.client_name
    })));

    // Mapear cada lead ganho para sua venda correspondente via lead_id
    const timeToCloseDays: number[] = [];
    leadsWon.forEach(lead => {
      const sale = sales.find(s => s.lead_id === lead.id);
      console.log(`🔍 DEBUG - Lead ${lead.id} (${lead.empresa}):`, {
        temVenda: !!sale,
        saleDate: sale?.sale_date,
        dataReuniao: lead.data_reuniao
      });
      
      if (sale && sale.sale_date && lead.data_reuniao) {
        const days = differenceInDays(new Date(sale.sale_date), new Date(lead.data_reuniao));
        console.log(`✅ Calculado Time to Close: ${days} dias`);
        if (days >= 0) {
          timeToCloseDays.push(days);
        }
      }
    });

    const avgTimeToClose = timeToCloseDays.length > 0
      ? (timeToCloseDays.reduce((a, b) => a + b, 0) / timeToCloseDays.length).toFixed(2)
      : "0";

    return {
      timeToAppointment: avgTimeToAppointment,
      timeToClose: avgTimeToClose
    };
  }, [filteredLeads, sales]);

  // Calcular conversões por período com granularidade
  const periodConversions = useMemo(() => {
    const periodMap = new Map<string, { leadToGanho: number; leadToRm: number; totalLeads: number; ganho: number; rm: number; sortKey: Date }>();

    filteredLeads.forEach(lead => {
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
        periodMap.set(periodKey, { leadToGanho: 0, leadToRm: 0, totalLeads: 0, ganho: 0, rm: 0, sortKey });
      }

      const period = periodMap.get(periodKey)!;
      period.totalLeads++;

      if (lead.status === "Ganho") {
        period.ganho++;
      }

      if (["NoShow", "Reunião Agendada", "Reunião Realizada", "Proposta Enviada", "Ganho"].includes(lead.status)) {
        period.rm++;
      }
    });

    return Array.from(periodMap.entries())
      .map(([period, data]) => ({
        period,
        leadToGanho: data.totalLeads > 0 ? Number(((data.ganho / data.totalLeads) * 100).toFixed(0)) : 0,
        leadToRm: data.totalLeads > 0 ? Number(((data.rm / data.totalLeads) * 100).toFixed(0)) : 0,
        sortKey: data.sortKey
      }))
      .sort((a, b) => a.sortKey.getTime() - b.sortKey.getTime());
  }, [filteredLeads, filters.granularidade]);

  // Extrair valores únicos para os filtros
  const uniqueSdrs = Array.from(new Set(leads.map(l => l.sdr).filter(Boolean))) as string[];
  const uniqueBdrs = Array.from(new Set(leads.map(l => l.bdr).filter(Boolean))) as string[];
  const uniqueClosers = Array.from(new Set(leads.map(l => l.closer).filter(Boolean))) as string[];
  const uniqueResponsaveis = Array.from(new Set(leads.map(l => l.responsavel_compra).filter(Boolean))) as string[];
  const uniqueOrigens = Array.from(new Set(leads.map(l => l.origin).filter(Boolean))) as string[];

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-sm font-medium text-foreground flex items-center gap-2">
            <span>Filtros</span>
          </CardTitle>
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
            <div>
              <Label>Origem</Label>
              <Select value={filters.origem} onValueChange={(value) => setFilters({ ...filters, origem: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="Broker">Broker</SelectItem>
                  <SelectItem value="Recomendação">Recomendação</SelectItem>
                  <SelectItem value="Indicação">Indicação</SelectItem>
                  <SelectItem value="Outbound">Outbound</SelectItem>
                  <SelectItem value="Eventos">Eventos</SelectItem>
                  <SelectItem value="Portal">Portal</SelectItem>
                  <SelectItem value="Recuperação Matriz">Recuperação Matriz</SelectItem>
                  {uniqueOrigens.filter(o => !["Broker", "Recomendação", "Indicação", "Outbound", "Eventos", "Portal", "Recuperação Matriz"].includes(o)).map(origem => (
                    <SelectItem key={origem} value={origem}>{origem}</SelectItem>
                  ))}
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
          </div>
        </CardContent>
      </Card>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { value: `${conversionMetrics.rmToRr}%`, label: "RM → RR" },
          { value: `${conversionMetrics.leadToRm}%`, label: "Lead → RM" },
          { value: `${conversionMetrics.leadToRr}%`, label: "Lead → RR" },
          { value: `${conversionMetrics.rrToGanho}%`, label: "RR → Ganho" },
          { value: `${conversionMetrics.leadToGanho}%`, label: "Lead → Ganho" },
          { value: timeMetrics.timeToAppointment, label: "Time to Appointment" },
          { value: timeMetrics.timeToClose, label: "Time to Close" },
        ].map((metric) => (
          <Card key={metric.label}>
            <CardContent className="pt-5 pb-5">
              <div className="text-center">
                <p className="text-[1.5rem] font-extrabold tracking-[-0.04em] leading-none text-foreground">{metric.value}</p>
                <p className="text-[10px] font-medium text-muted-foreground/50 mt-2 uppercase tracking-[0.06em]">{metric.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Funil de Vendas */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-[-0.01em]">Funil de Vendas</CardTitle>
          </CardHeader>
          <CardContent>
            <SalesFunnelChart data={funnelMetrics} />
          </CardContent>
        </Card>

        {/* Taxas por Período */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-semibold tracking-[-0.01em]">Taxas por Período</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <LineChart data={periodConversions}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="period" stroke="hsl(var(--foreground))" />
                <YAxis stroke="hsl(var(--foreground))" tickFormatter={(value) => `${value}%`} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '6px',
                    color: 'hsl(var(--foreground))'
                  }}
                  formatter={(value: any) => [`${value}%`, '']}
                />
                <Line type="monotone" dataKey="leadToGanho" stroke="hsl(var(--primary))" strokeWidth={2} name="Lead -> Ganho" dot={{ r: 4 }}>
                  <LabelList position="top" fill="hsl(var(--foreground))" formatter={(value: any) => `${value}%`} />
                </Line>
                <Line type="monotone" dataKey="leadToRm" stroke="hsl(var(--chart-2))" strokeWidth={2} name="Lead -> RM" dot={{ r: 4 }}>
                  <LabelList position="bottom" fill="hsl(var(--foreground))" formatter={(value: any) => `${value}%`} />
                </Line>
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
