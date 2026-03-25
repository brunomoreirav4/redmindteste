import { useState, useMemo } from "react";
import { useSquads } from "@/hooks/useSquads";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ChevronDown, ChevronUp, Users, DollarSign, TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface SquadMetrics {
  squadId: string;
  squadName: string;
  activeClientsCount: number;
  activeClientsList: Array<{ id: string; name: string }>;
  totalFee: number;
  membersCount: number;
  monetizacaoValue: number;
  monetizacaoList: Array<{ id: string; nome: string; fee_value: number }>;
  churnValue: number;
  churnList: Array<{ id: string; client_name: string; valor: number }>;
  nrr: number;
  nps: number;
  mhs: number;
  csat: number;
}

export default function Squads() {
  const { squadsWithMembers, isLoading: squadsLoading } = useSquads();
  const [clientFilter, setClientFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedSquad, setSelectedSquad] = useState<string>("all");
  const [expandedLists, setExpandedLists] = useState<Record<string, Record<string, boolean>>>({});

  const supabaseAny = supabase as any;
  
  // Fetch all necessary data
  const { data: clients = [] } = useQuery({
    queryKey: ["clients-squads"],
    queryFn: async () => {
      const { data, error } = await supabaseAny
        .from("clients")
        .select("id, name, squad_id, fee_value, status");
      if (error) throw error;
      return data;
    },
  });

  const { data: monetizacaoDeals = [] } = useQuery({
    queryKey: ["monetizacao-deals-squads", dateFrom, dateTo],
    queryFn: async () => {
      let query = supabaseAny
        .from("monetizacao_deals")
        .select(`
          id,
          nome,
          client_id,
          fee_value,
          step,
          data_ganho,
          clients!inner(squad_id)
        `)
        .ilike("step", "executar");

      if (dateFrom) query = query.gte("data_ganho", dateFrom);
      if (dateTo) query = query.lte("data_ganho", dateTo);

      const { data, error } = await query;
      if (error) throw error;
      
      // Map to include squad_id from join
      return (data || []).map((item: any) => ({
        id: item.id,
        nome: item.nome,
        client_id: item.client_id,
        fee_value: item.fee_value,
        step: item.step,
        data_ganho: item.data_ganho,
        squad_id: item.clients?.squad_id,
      }));
    },
  });

  const { data: churnRecords = [] } = useQuery({
    queryKey: ["churn-records-squads", dateFrom, dateTo],
    queryFn: async () => {
      let query = supabaseAny
        .from("churn_records")
        .select(`
          id,
          client_id,
          valor,
          produto,
          data_solicitacao,
          clients!inner(name, squad_id)
        `);

      if (dateFrom) query = query.gte("data_solicitacao", dateFrom);
      if (dateTo) query = query.lte("data_solicitacao", dateTo);

      const { data, error } = await query;
      if (error) throw error;
      return data.map((item: any) => ({
        ...item,
        client_name: item.clients?.name,
        squad_id: item.clients?.squad_id,
      }));
    },
  });

  const { data: satisfactionData = [] } = useQuery({
    queryKey: ["satisfaction-squads", dateFrom, dateTo],
    queryFn: async () => {
      let query = supabaseAny
        .from("client_satisfaction")
        .select(`
          id,
          client_id,
          nps,
          mhs,
          csat_atendimento,
          csat_campanhas,
          csat_copys,
          csat_designs,
          csat_prazos,
          csat_resultados,
          survey_date,
          clients!inner(squad_id)
        `);

      if (dateFrom) query = query.gte("survey_date", dateFrom);
      if (dateTo) query = query.lte("survey_date", dateTo);

      const { data, error } = await query;
      if (error) throw error;
      return data.map((item: any) => ({
        ...item,
        squad_id: item.clients?.squad_id,
      }));
    },
  });

  // Calculate metrics per squad
  const squadMetrics = useMemo<SquadMetrics[]>(() => {
    if (!squadsWithMembers) return [];

    return squadsWithMembers.map((squad) => {
      // Active clients
      const squadClients = clients.filter(
        (c) => c.squad_id === squad.id && c.status === "Ativo"
      );
      const activeClientsList = squadClients.map((c) => ({ id: c.id, name: c.name }));

      // Filter by client name if needed
      const filteredClients = clientFilter
        ? squadClients.filter((c) =>
            c.name.toLowerCase().includes(clientFilter.toLowerCase())
          )
        : squadClients;

      const activeClientsCount = filteredClients.length;
      const totalFee = filteredClients.reduce((sum, c) => sum + (c.fee_value || 0), 0);

      // Monetização (deals ganhos com step executar)
      const squadMonetizacao = monetizacaoDeals.filter((d: any) => d.squad_id === squad.id);
      const monetizacaoValue = squadMonetizacao.reduce((sum, d) => sum + (d.fee_value || 0), 0);
      const monetizacaoList = squadMonetizacao.map((d) => ({
        id: d.id,
        nome: d.nome,
        fee_value: d.fee_value || 0,
      }));

      // Churn
      const squadChurn = churnRecords.filter((ch: any) => ch.squad_id === squad.id);
      const churnValue = squadChurn.reduce((sum, ch: any) => sum + (ch.valor || 0), 0);
      const churnList = squadChurn.map((ch: any) => ({
        id: ch.id,
        client_name: ch.client_name || "",
        valor: ch.valor || 0,
      }));

      // Churn produto executar (case-insensitive)
      const churnExecutar = squadChurn
        .filter((ch: any) => ch.produto?.toString().toLowerCase() === "executar")
        .reduce((sum, ch: any) => sum + (ch.valor || 0), 0);

      // NRR: ((monetização executar - churn executar + fee recorrente) / fee recorrente) * 100
      const nrr = totalFee > 0 ? ((monetizacaoValue - churnExecutar + totalFee) / totalFee) * 100 : 0;

      // NPS: (promotores - detratores) / total
      const squadSatisfaction = satisfactionData.filter((s: any) => s.squad_id === squad.id);
      const promoters = squadSatisfaction.filter((s: any) => s.nps >= 9).length;
      const detractors = squadSatisfaction.filter((s: any) => s.nps <= 6).length;
      const nps = squadSatisfaction.length > 0 ? ((promoters - detractors) / squadSatisfaction.length) * 100 : 0;

      // MHS: (muito desapontado / total) * 100
      const muitoDesapontado = squadSatisfaction.filter((s: any) => s.mhs === "muito_desapontado").length;
      const mhs = squadSatisfaction.length > 0 ? (muitoDesapontado / squadSatisfaction.length) * 100 : 0;

      // CSAT: média das notas
      const csatSum = squadSatisfaction.reduce((sum, s: any) => {
        return (
          sum +
          (s.csat_atendimento || 0) +
          (s.csat_campanhas || 0) +
          (s.csat_copys || 0) +
          (s.csat_designs || 0) +
          (s.csat_prazos || 0) +
          (s.csat_resultados || 0)
        );
      }, 0);
      const csatCount = squadSatisfaction.length * 6; // 6 categorias
      const csat = csatCount > 0 ? csatSum / csatCount : 0;

      return {
        squadId: squad.id,
        squadName: squad.name,
        activeClientsCount,
        activeClientsList,
        totalFee,
        membersCount: squad.members.length,
        monetizacaoValue,
        monetizacaoList,
        churnValue,
        churnList,
        nrr,
        nps,
        mhs,
        csat,
      };
    });
  }, [squadsWithMembers, clients, monetizacaoDeals, churnRecords, satisfactionData, clientFilter]);

  // Filter by selected squad
  const filteredMetrics = useMemo(() => {
    if (selectedSquad === "all") return squadMetrics;
    return squadMetrics.filter((m) => m.squadId === selectedSquad);
  }, [squadMetrics, selectedSquad]);

  const toggleList = (squadId: string, listType: string) => {
    setExpandedLists((prev) => ({
      ...prev,
      [squadId]: {
        ...prev[squadId],
        [listType]: !prev[squadId]?.[listType],
      },
    }));
  };

  if (squadsLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-96" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Operação</p>
        <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Squads</h1>
        <p className="text-sm text-muted-foreground/60 font-normal">Métricas e gestão por squad</p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-sm font-medium">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Cliente</label>
              <Input
                placeholder="Buscar cliente..."
                value={clientFilter}
                onChange={(e) => setClientFilter(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Squad</label>
              <Select value={selectedSquad} onValueChange={setSelectedSquad}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {squadsWithMembers?.map((squad) => (
                    <SelectItem key={squad.id} value={squad.id}>
                      {squad.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Data de</label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-2 block">Data até</label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredMetrics.map((metrics) => (
          <Card key={metrics.squadId} className="overflow-hidden">
            <CardHeader className="bg-muted/50">
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                {metrics.squadName}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              {/* Clientes Ativos */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Clientes Ativos</span>
                  <Badge variant="secondary">{metrics.activeClientsCount}</Badge>
                </div>
                {metrics.activeClientsList.length > 0 && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleList(metrics.squadId, "clients")}
                      className="w-full justify-between"
                    >
                      <span>Ver lista</span>
                      {expandedLists[metrics.squadId]?.clients ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                    {expandedLists[metrics.squadId]?.clients && (
                      <ul className="mt-2 space-y-1 text-sm text-muted-foreground max-h-40 overflow-y-auto">
                        {metrics.activeClientsList.map((client) => (
                          <li key={client.id} className="py-1 px-2 hover:bg-muted/50 rounded">
                            {client.name}
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>

              {/* Fee Total */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Fee Total Ativo</span>
                <span className="text-lg font-bold">
                  R$ {metrics.totalFee.toLocaleString("pt-BR")}
                </span>
              </div>

              {/* Quantidade de Pessoas */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Membros do Squad</span>
                <Badge variant="outline">{metrics.membersCount}</Badge>
              </div>

              {/* Monetização */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Monetização (Ganho)</span>
                  <span className="text-lg font-bold text-green-600">
                    R$ {metrics.monetizacaoValue.toLocaleString("pt-BR")}
                  </span>
                </div>
                {metrics.monetizacaoList.length > 0 && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleList(metrics.squadId, "monetizacao")}
                      className="w-full justify-between"
                    >
                      <span>Ver lista</span>
                      {expandedLists[metrics.squadId]?.monetizacao ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                    {expandedLists[metrics.squadId]?.monetizacao && (
                      <ul className="mt-2 space-y-1 text-sm text-muted-foreground max-h-40 overflow-y-auto">
                        {metrics.monetizacaoList.map((deal) => (
                          <li
                            key={deal.id}
                            className="py-1 px-2 hover:bg-muted/50 rounded flex justify-between"
                          >
                            <span>{deal.nome}</span>
                            <span className="font-medium">
                              R$ {deal.fee_value.toLocaleString("pt-BR")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>

              {/* Churn */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium">Churn</span>
                  <span className="text-lg font-bold text-red-600">
                    R$ {metrics.churnValue.toLocaleString("pt-BR")}
                  </span>
                </div>
                {metrics.churnList.length > 0 && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => toggleList(metrics.squadId, "churn")}
                      className="w-full justify-between"
                    >
                      <span>Ver lista</span>
                      {expandedLists[metrics.squadId]?.churn ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </Button>
                    {expandedLists[metrics.squadId]?.churn && (
                      <ul className="mt-2 space-y-1 text-sm text-muted-foreground max-h-40 overflow-y-auto">
                        {metrics.churnList.map((churn) => (
                          <li
                            key={churn.id}
                            className="py-1 px-2 hover:bg-muted/50 rounded flex justify-between"
                          >
                            <span>{churn.client_name}</span>
                            <span className="font-medium">
                              R$ {churn.valor.toLocaleString("pt-BR")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </div>

              {/* NRR */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Retenção (NRR)</span>
                <div className="flex items-center gap-2">
                  {metrics.nrr >= 100 ? (
                    <TrendingUp className="h-4 w-4 text-green-600" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-600" />
                  )}
                  <span className="text-lg font-bold">{metrics.nrr.toFixed(1)}%</span>
                </div>
              </div>

              {/* NPS */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">NPS</span>
                <span className="text-lg font-bold">{metrics.nps.toFixed(1)}</span>
              </div>

              {/* MHS */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">MHS</span>
                <span className="text-lg font-bold">{metrics.mhs.toFixed(1)}%</span>
              </div>

              {/* CSAT */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">CSAT</span>
                <span className="text-lg font-bold">{metrics.csat.toFixed(2)}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredMetrics.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Nenhum squad encontrado com os filtros aplicados</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
