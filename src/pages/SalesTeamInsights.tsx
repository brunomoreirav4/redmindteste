import { useState, useMemo } from "react";
import { format, subDays, startOfMonth, endOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  useSalesTeamInsights,
  useCreateSalesTeamInsight,
  useDeleteSalesTeamInsight,
  CreateSalesTeamInsight,
  SalesTeamInsight,
} from "@/hooks/useSalesTeamInsights";
import { useUsers } from "@/hooks/useUsers";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Phone,
  Clock,
  Users,
  UserCheck,
  Calendar,
  TrendingUp,
  Plus,
  Trash2,
  MessageSquare,
  PhoneCall,
  Target,
  XCircle,
  ShoppingCart,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
} from "recharts";

const emptyForm: CreateSalesTeamInsight = {
  data: format(new Date(), "yyyy-MM-dd"),
  num_ligacoes: 0,
  tempo_linha_minutos: 0,
  leads_conectados_ligacao: 0,
  leads_conectados_whatsapp: 0,
  follow_ligacao: 0,
  follow_whatsapp: 0,
  reunioes_agendadas: 0,
  reunioes_realizadas: 0,
  noshow: 0,
  vendas: 0,
};

const SalesTeamInsights = () => {
  const now = new Date();
  const [startDate, setStartDate] = useState(format(startOfMonth(now), "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(endOfMonth(now), "yyyy-MM-dd"));
  const [userFilter, setUserFilter] = useState("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState<CreateSalesTeamInsight>({ ...emptyForm });

  const { data: insights, isLoading } = useSalesTeamInsights({
    startDate,
    endDate,
    userId: userFilter,
  });
  const createInsight = useCreateSalesTeamInsight();
  const deleteInsight = useDeleteSalesTeamInsight();
  const { data: users } = useUsers();
  const { isAdmin } = useAuth();

  const handleChange = (field: keyof CreateSalesTeamInsight, value: string | number) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createInsight.mutateAsync(form);
    setForm({ ...emptyForm, data: format(new Date(), "yyyy-MM-dd") });
    setIsDialogOpen(false);
  };

  // Metrics
  const metrics = useMemo(() => {
    if (!insights || insights.length === 0)
      return {
        totalLigacoes: 0,
        totalTempo: 0,
        totalLeadsConectados: 0,
        totalFollow: 0,
        totalAgendadas: 0,
        totalRealizadas: 0,
        totalNoshow: 0,
        totalVendas: 0,
        taxaConversao: 0,
        taxaNoshow: 0,
      };

    const totalLigacoes = insights.reduce((s, i) => s + i.num_ligacoes, 0);
    const totalTempo = insights.reduce((s, i) => s + Number(i.tempo_linha_minutos), 0);
    const totalLeadsConectados = insights.reduce(
      (s, i) => s + i.leads_conectados_ligacao + i.leads_conectados_whatsapp,
      0
    );
    const totalFollow = insights.reduce(
      (s, i) => s + i.follow_ligacao + i.follow_whatsapp,
      0
    );
    const totalAgendadas = insights.reduce((s, i) => s + i.reunioes_agendadas, 0);
    const totalRealizadas = insights.reduce((s, i) => s + i.reunioes_realizadas, 0);
    const totalNoshow = insights.reduce((s, i) => s + i.noshow, 0);
    const totalVendas = insights.reduce((s, i) => s + i.vendas, 0);
    const taxaConversao = totalAgendadas > 0 ? (totalVendas / totalAgendadas) * 100 : 0;
    const taxaNoshow = totalAgendadas > 0 ? (totalNoshow / totalAgendadas) * 100 : 0;

    return {
      totalLigacoes,
      totalTempo,
      totalLeadsConectados,
      totalFollow,
      totalAgendadas,
      totalRealizadas,
      totalNoshow,
      totalVendas,
      taxaConversao,
      taxaNoshow,
    };
  }, [insights]);

  // Chart data by day
  const chartData = useMemo(() => {
    if (!insights || insights.length === 0) return [];

    const grouped: Record<string, any> = {};
    insights.forEach((i) => {
      const day = i.data;
      if (!grouped[day]) {
        grouped[day] = {
          data: format(new Date(day + "T12:00:00"), "dd/MM", { locale: ptBR }),
          ligacoes: 0,
          leads_conectados: 0,
          follow: 0,
          agendadas: 0,
          realizadas: 0,
          noshow: 0,
          vendas: 0,
          tempo: 0,
        };
      }
      grouped[day].ligacoes += i.num_ligacoes;
      grouped[day].leads_conectados += i.leads_conectados_ligacao + i.leads_conectados_whatsapp;
      grouped[day].follow += i.follow_ligacao + i.follow_whatsapp;
      grouped[day].agendadas += i.reunioes_agendadas;
      grouped[day].realizadas += i.reunioes_realizadas;
      grouped[day].noshow += i.noshow;
      grouped[day].vendas += i.vendas;
      grouped[day].tempo += Number(i.tempo_linha_minutos);
    });

    return Object.values(grouped).sort((a: any, b: any) =>
      a.data.localeCompare(b.data)
    );
  }, [insights]);

  const metricCards = [
    { label: "Ligações", value: metrics.totalLigacoes, icon: Phone, color: "text-primary" },
    { label: "Tempo em Linha", value: `${Math.round(metrics.totalTempo)} min`, icon: Clock, color: "text-primary" },
    { label: "Leads Conectados", value: metrics.totalLeadsConectados, icon: Users, color: "text-primary" },
    { label: "Follow-ups", value: metrics.totalFollow, icon: MessageSquare, color: "text-primary" },
    { label: "Reuniões Agendadas", value: metrics.totalAgendadas, icon: Calendar, color: "text-primary" },
    { label: "Reuniões Realizadas", value: metrics.totalRealizadas, icon: UserCheck, color: "text-primary" },
    { label: "No-show", value: metrics.totalNoshow, icon: XCircle, color: "text-destructive" },
    { label: "Vendas", value: metrics.totalVendas, icon: ShoppingCart, color: "text-primary" },
    { label: "Taxa Conversão", value: `${metrics.taxaConversao.toFixed(1)}%`, icon: TrendingUp, color: "text-primary" },
    { label: "Taxa No-show", value: `${metrics.taxaNoshow.toFixed(1)}%`, icon: Target, color: "text-destructive" },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Insights da Equipe de Vendas</h1>
          <p className="text-muted-foreground">
            Acompanhe as métricas diárias da equipe comercial
          </p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Registrar
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label>Data Inicial</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Data Final</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div>
              <Label>Responsável</Label>
              <Select value={userFilter} onValueChange={setUserFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {users?.map((u) => (
                    <SelectItem key={u.id} value={u.user_id}>
                      {u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Metrics Cards */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[...Array(10)].map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {metricCards.map((m) => (
            <Card key={m.label}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center gap-3">
                  <m.icon className={`h-5 w-5 ${m.color}`} />
                  <div>
                    <p className="text-xs text-muted-foreground">{m.label}</p>
                    <p className="text-xl font-bold">{m.value}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Charts */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Ligações e Leads Conectados por Dia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="data" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="ligacoes" name="Ligações" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="leads_conectados" name="Leads Conectados" fill="hsl(var(--primary) / 0.5)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Reuniões e Vendas por Dia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="data" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="agendadas" name="Agendadas" stroke="hsl(var(--primary))" strokeWidth={2} />
                    <Line type="monotone" dataKey="realizadas" name="Realizadas" stroke="hsl(var(--accent-foreground))" strokeWidth={2} />
                    <Line type="monotone" dataKey="noshow" name="No-show" stroke="hsl(var(--destructive))" strokeWidth={2} />
                    <Line type="monotone" dataKey="vendas" name="Vendas" stroke="hsl(130, 60%, 44%)" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Follow-ups por Dia</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="data" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Legend />
                    <Bar dataKey="follow" name="Follow-ups" fill="hsl(var(--primary) / 0.7)" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tempo em Linha por Dia (min)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="data" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "hsl(var(--background))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                      }}
                    />
                    <Bar dataKey="tempo" name="Minutos" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Registros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Ligações</TableHead>
                  <TableHead>Tempo (min)</TableHead>
                  <TableHead>Conectados Lig.</TableHead>
                  <TableHead>Conectados WA</TableHead>
                  <TableHead>Total Conectados</TableHead>
                  <TableHead>Follow Lig.</TableHead>
                  <TableHead>Follow WA</TableHead>
                  <TableHead>Total Follow</TableHead>
                  <TableHead>Agendadas</TableHead>
                  <TableHead>Realizadas</TableHead>
                  <TableHead>No-show</TableHead>
                  <TableHead>Vendas</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center py-8">
                      Carregando...
                    </TableCell>
                  </TableRow>
                ) : insights && insights.length > 0 ? (
                  insights.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        {format(new Date(row.data + "T12:00:00"), "dd/MM/yyyy")}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{row.user_name}</Badge>
                      </TableCell>
                      <TableCell>{row.num_ligacoes}</TableCell>
                      <TableCell>{Number(row.tempo_linha_minutos)}</TableCell>
                      <TableCell>{row.leads_conectados_ligacao}</TableCell>
                      <TableCell>{row.leads_conectados_whatsapp}</TableCell>
                      <TableCell className="font-semibold">
                        {row.leads_conectados_ligacao + row.leads_conectados_whatsapp}
                      </TableCell>
                      <TableCell>{row.follow_ligacao}</TableCell>
                      <TableCell>{row.follow_whatsapp}</TableCell>
                      <TableCell className="font-semibold">
                        {row.follow_ligacao + row.follow_whatsapp}
                      </TableCell>
                      <TableCell>{row.reunioes_agendadas}</TableCell>
                      <TableCell>{row.reunioes_realizadas}</TableCell>
                      <TableCell>{row.noshow}</TableCell>
                      <TableCell>{row.vendas}</TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteInsight.mutate(row.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={15} className="text-center py-8 text-muted-foreground">
                      Nenhum registro encontrado
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Create Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Registrar Insights do Dia</DialogTitle>
            <DialogDescription>
              Preencha as métricas de vendas do dia
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label>Data *</Label>
              <Input
                type="date"
                value={form.data}
                onChange={(e) => handleChange("data", e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nº de Ligações</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.num_ligacoes}
                  onChange={(e) => handleChange("num_ligacoes", parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label>Tempo em Linha (min)</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.1"
                  value={form.tempo_linha_minutos}
                  onChange={(e) => handleChange("tempo_linha_minutos", parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Leads Conectados - Ligação</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.leads_conectados_ligacao}
                  onChange={(e) => handleChange("leads_conectados_ligacao", parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label>Leads Conectados - WhatsApp</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.leads_conectados_whatsapp}
                  onChange={(e) => handleChange("leads_conectados_whatsapp", parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Total Leads Conectados:{" "}
                <span className="font-bold text-foreground">
                  {form.leads_conectados_ligacao + form.leads_conectados_whatsapp}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Follow - Ligação</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.follow_ligacao}
                  onChange={(e) => handleChange("follow_ligacao", parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label>Follow - WhatsApp</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.follow_whatsapp}
                  onChange={(e) => handleChange("follow_whatsapp", parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm text-muted-foreground">
                Total Follow:{" "}
                <span className="font-bold text-foreground">
                  {form.follow_ligacao + form.follow_whatsapp}
                </span>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Reuniões Agendadas</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.reunioes_agendadas}
                  onChange={(e) => handleChange("reunioes_agendadas", parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label>Reuniões Realizadas</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.reunioes_realizadas}
                  onChange={(e) => handleChange("reunioes_realizadas", parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>No-show</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.noshow}
                  onChange={(e) => handleChange("noshow", parseInt(e.target.value) || 0)}
                />
              </div>
              <div>
                <Label>Vendas</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.vendas}
                  onChange={(e) => handleChange("vendas", parseInt(e.target.value) || 0)}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={createInsight.isPending}>
                {createInsight.isPending ? "Salvando..." : "Registrar"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SalesTeamInsights;
