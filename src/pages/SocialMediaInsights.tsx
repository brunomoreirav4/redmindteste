import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart3, Plus, Users, Heart, Eye, TrendingUp, TrendingDown, ExternalLink, Pencil, Trash2, SquarePen, AlertCircle, ClipboardEdit } from "lucide-react";
import { format, differenceInDays, parseISO, startOfWeek, startOfMonth, startOfQuarter, startOfYear } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useSocialMediaInsights, useDeleteInsight, SocialMediaInsight } from "@/hooks/useSocialMediaInsights";
import { useClients } from "@/hooks/useClients";
import { useUsers } from "@/hooks/useUsers";
import { InsightFormModal } from "@/components/InsightFormModal";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend, LineChart, Line } from "recharts";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const CHART_COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export default function SocialMediaInsights() {
  const { data: insights = [], isLoading } = useSocialMediaInsights();
  const { data: clients = [] } = useClients();
  const { data: users = [] } = useUsers();
  const deleteInsight = useDeleteInsight();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit' | 'metrics'>('create');
  const [editInsight, setEditInsight] = useState<SocialMediaInsight | null>(null);
  const [activeTab, setActiveTab] = useState("lista");
  const [dashboardLevel, setDashboardLevel] = useState("geral");

  // Filters
  const [filterClient, setFilterClient] = useState("all");
  const [filterSocialMedia, setFilterSocialMedia] = useState("all");
  const [filterNetwork, setFilterNetwork] = useState("all");
  const [filterDateStart, setFilterDateStart] = useState<Date | undefined>();
  const [filterDateEnd, setFilterDateEnd] = useState<Date | undefined>();
  const [granularity, setGranularity] = useState("mensal");

  const filteredInsights = useMemo(() => {
    return insights.filter(i => {
      if (filterClient !== "all" && i.client_id !== filterClient) return false;
      if (filterSocialMedia !== "all" && i.responsible_user_id !== filterSocialMedia) return false;
      if (filterNetwork !== "all" && i.social_network !== filterNetwork) return false;
      if (filterDateStart && parseISO(i.post_date) < filterDateStart) return false;
      if (filterDateEnd && parseISO(i.post_date) > filterDateEnd) return false;
      return true;
    });
  }, [insights, filterClient, filterSocialMedia, filterNetwork, filterDateStart, filterDateEnd]);

  // Stats
  const stats = useMemo(() => {
    const total = filteredInsights.length;
    const withMetrics = filteredInsights.filter(i => i.followers_count !== null);
    const totalFollowers = withMetrics.reduce((sum, i) => sum + (i.followers_count || 0), 0);
    const totalEngagement = withMetrics.reduce((sum, i) => sum + (i.useful_engagement || 0), 0);
    const totalComments = withMetrics.reduce((sum, i) => sum + (i.comments_count || 0), 0);
    const totalSaves = withMetrics.reduce((sum, i) => sum + (i.saves_count || 0), 0);
    const totalShares = withMetrics.reduce((sum, i) => sum + (i.shares_count || 0), 0);
    const avgFollowers = withMetrics.length ? totalFollowers / withMetrics.length : 0;
    const avgEngagement = withMetrics.length ? totalEngagement / withMetrics.length : 0;
    const pendingMetrics = filteredInsights.filter(i => {
      const days = differenceInDays(new Date(), parseISO(i.post_date));
      return days >= 8 && i.followers_count === null;
    }).length;

    return { total, totalFollowers, totalEngagement, totalComments, totalSaves, totalShares, avgFollowers, avgEngagement, pendingMetrics };
  }, [filteredInsights]);

  // Stats by client
  const statsByClient = useMemo(() => {
    const map: Record<string, { name: string; posts: number; followers: number; engagement: number; comments: number; saves: number; shares: number }> = {};
    filteredInsights.forEach(i => {
      const id = i.client_id;
      if (!map[id]) map[id] = { name: i.client?.name || '—', posts: 0, followers: 0, engagement: 0, comments: 0, saves: 0, shares: 0 };
      map[id].posts++;
      if (i.followers_count !== null) {
        map[id].followers += i.followers_count || 0;
        map[id].engagement += i.useful_engagement || 0;
        map[id].comments += i.comments_count || 0;
        map[id].saves += i.saves_count || 0;
        map[id].shares += i.shares_count || 0;
      }
    });
    return Object.values(map).sort((a, b) => b.engagement - a.engagement);
  }, [filteredInsights]);

  // Stats by social media user
  const statsBySocialMedia = useMemo(() => {
    const map: Record<string, { name: string; posts: number; followers: number; engagement: number; comments: number; saves: number; shares: number }> = {};
    filteredInsights.forEach(i => {
      const id = i.responsible_user_id;
      if (!map[id]) {
        const u = users.find(u => u.user_id === id);
        map[id] = { name: u?.name || 'Desconhecido', posts: 0, followers: 0, engagement: 0, comments: 0, saves: 0, shares: 0 };
      }
      map[id].posts++;
      if (i.followers_count !== null) {
        map[id].followers += i.followers_count || 0;
        map[id].engagement += i.useful_engagement || 0;
        map[id].comments += i.comments_count || 0;
        map[id].saves += i.saves_count || 0;
        map[id].shares += i.shares_count || 0;
      }
    });
    return Object.values(map).sort((a, b) => b.engagement - a.engagement);
  }, [filteredInsights, users]);

  // Averages for comparison
  const getComparison = (insight: SocialMediaInsight, field: 'followers_count' | 'useful_engagement') => {
    // Only show comparison if this insight has metrics filled (followers_count as indicator)
    if (insight.followers_count === null || insight.followers_count === undefined) return null;
    const withMetrics = insights.filter(i => i.followers_count !== null && i[field] !== null && i.id !== insight.id);
    if (withMetrics.length === 0) return null;
    const avg = withMetrics.reduce((sum, i) => sum + (i[field] || 0), 0) / withMetrics.length;
    const value = insight[field] || 0;
    if (avg === 0) return null;
    return ((value - avg) / avg) * 100;
  };

  const canFillMetrics = (insight: SocialMediaInsight) => {
    return differenceInDays(new Date(), parseISO(insight.post_date)) >= 8;
  };

  const openMetricsModal = (insight: SocialMediaInsight) => {
    setEditInsight(insight);
    setFormMode('metrics');
    setIsFormOpen(true);
  };

  const openEditModal = (insight: SocialMediaInsight) => {
    setEditInsight(insight);
    setFormMode('edit');
    setIsFormOpen(true);
  };


  const openCreateModal = () => {
    setEditInsight(null);
    setFormMode('create');
    setIsFormOpen(true);
  };

  // Chart data builders
  const buildChartData = (groupBy: 'content_type' | 'central_theme' | 'format', metric: 'count' | 'followers' | 'engagement') => {
    const groups: Record<string, { count: number; followers: number; engagement: number }> = {};
    filteredInsights.forEach(i => {
      const key = i[groupBy] || 'N/A';
      if (!groups[key]) groups[key] = { count: 0, followers: 0, engagement: 0 };
      groups[key].count++;
      groups[key].followers += i.followers_count || 0;
      groups[key].engagement += i.useful_engagement || 0;
    });
    return Object.entries(groups).map(([name, data]) => ({
      name,
      value: metric === 'count' ? data.count : metric === 'followers' ? data.followers : data.engagement,
    }));
  };

  // Get unique social media users
  const socialMediaUsers = useMemo(() => {
    const ids = [...new Set(insights.map(i => i.responsible_user_id))];
    return ids.map(id => {
      const user = users.find(u => u.user_id === id);
      return { id, name: user?.name || 'Desconhecido' };
    });
  }, [insights, users]);

  const getUserName = (userId: string) => {
    const u = users.find(u => u.user_id === userId);
    return u?.name || 'Desconhecido';
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="h-8 w-8" />
            Social Media Insights
          </h1>
          <p className="text-muted-foreground">Registre posts e acompanhe métricas de performance</p>
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4 mr-2" />
          Registrar Post
        </Button>
      </div>

      {/* Pending Metrics Alert */}
      {(() => {
        const pendingPosts = insights.filter(i => {
          const days = differenceInDays(new Date(), parseISO(i.post_date));
          return days >= 8 && i.followers_count === null;
        });
        if (pendingPosts.length === 0) return null;
        return (
          <Card className="border-amber-500/50 bg-amber-500/10">
            <CardContent className="pt-5 pb-4">
              <div className="flex items-start gap-3">
                <div className="rounded-full bg-amber-500/20 p-2 mt-0.5">
                  <ClipboardEdit className="h-5 w-5 text-amber-500" />
                </div>
                <div className="flex-1 space-y-3">
                  <div>
                    <h3 className="font-semibold text-amber-500 text-base">
                      {pendingPosts.length} {pendingPosts.length === 1 ? 'post liberado' : 'posts liberados'} para preenchimento de métricas
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      Os posts abaixo já passaram 8 dias desde a publicação e estão aguardando o registro das métricas.
                    </p>
                  </div>
                  <div className="grid gap-2">
                    {pendingPosts.map(post => (
                      <div key={post.id} className="flex items-center justify-between rounded-md border border-amber-500/20 bg-background/50 px-4 py-2.5">
                        <div className="flex items-center gap-4 text-sm">
                          <span className="font-medium">{post.client?.name || '—'}</span>
                          <span className="text-muted-foreground">•</span>
                          <span>{post.central_theme}</span>
                          <span className="text-muted-foreground">•</span>
                          <span className="text-muted-foreground">{format(parseISO(post.post_date), "dd/MM/yy")}</span>
                          <span className="text-muted-foreground">•</span>
                          <a href={post.post_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" />
                            Ver post
                          </a>
                        </div>
                        <Button size="sm" variant="outline" className="border-amber-500/30 text-amber-500 hover:bg-amber-500/10" onClick={() => openMetricsModal(post)}>
                          <ClipboardEdit className="h-3.5 w-3.5 mr-1.5" />
                          Preencher Métricas
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      })()}

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-wrap gap-4 items-end">
            <div className="space-y-1">
              <label className="text-sm font-medium">Cliente</label>
              <Select value={filterClient} onValueChange={setFilterClient}>
                <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {clients.filter(c => c.status === 'Ativo').map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Social Media</label>
              <Select value={filterSocialMedia} onValueChange={setFilterSocialMedia}>
                <SelectTrigger className="w-[200px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  {socialMediaUsers.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Rede Social</label>
              <Select value={filterNetwork} onValueChange={setFilterNetwork}>
                <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="Instagram">Instagram</SelectItem>
                  <SelectItem value="TikTok">TikTok</SelectItem>
                  <SelectItem value="LinkedIn">LinkedIn</SelectItem>
                  <SelectItem value="YouTube">YouTube</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Data Início</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-[160px] justify-start text-left font-normal", !filterDateStart && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filterDateStart ? format(filterDateStart, "dd/MM/yy") : "Início"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={filterDateStart} onSelect={setFilterDateStart} locale={ptBR} className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Data Fim</label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-[160px] justify-start text-left font-normal", !filterDateEnd && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {filterDateEnd ? format(filterDateEnd, "dd/MM/yy") : "Fim"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={filterDateEnd} onSelect={setFilterDateEnd} locale={ptBR} className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium">Granularidade</label>
              <Select value={granularity} onValueChange={setGranularity}>
                <SelectTrigger className="w-[150px]"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="diario">Diário</SelectItem>
                  <SelectItem value="semanal">Semanal</SelectItem>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="trimestral">Trimestral</SelectItem>
                  <SelectItem value="anual">Anual</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {(filterClient !== "all" || filterSocialMedia !== "all" || filterNetwork !== "all" || filterDateStart || filterDateEnd) && (
              <Button variant="ghost" onClick={() => { setFilterClient("all"); setFilterSocialMedia("all"); setFilterNetwork("all"); setFilterDateStart(undefined); setFilterDateEnd(undefined); }}>
                Limpar filtros
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-9 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Posts</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.total}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Seguidores</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.totalFollowers.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Eng. Útil Total</CardTitle>
            <Heart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.totalEngagement.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Comentários</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.totalComments.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Salvamentos</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.totalSaves.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Compartilh.</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.totalShares.toLocaleString()}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Média Seguidores</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.avgFollowers.toFixed(0)}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Média Engajamento</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold">{stats.avgEngagement.toFixed(0)}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Métricas Pendentes</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-2xl font-bold text-destructive">{stats.pendingMetrics}</div></CardContent>
        </Card>
      </div>

      {/* Metrics by Client & Social Media */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Métricas por Cliente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Posts</TableHead>
                    <TableHead className="text-right">Seguidores</TableHead>
                    <TableHead className="text-right">Coment.</TableHead>
                    <TableHead className="text-right">Salvam.</TableHead>
                    <TableHead className="text-right">Compart.</TableHead>
                    <TableHead className="text-right">Eng. Útil</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statsByClient.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell className="text-right">{row.posts}</TableCell>
                      <TableCell className="text-right">{row.followers.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{row.comments.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{row.saves.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{row.shares.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">{row.engagement.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                  {statsByClient.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Sem dados</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Métricas por Social Media</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Social Media</TableHead>
                    <TableHead className="text-right">Posts</TableHead>
                    <TableHead className="text-right">Seguidores</TableHead>
                    <TableHead className="text-right">Coment.</TableHead>
                    <TableHead className="text-right">Salvam.</TableHead>
                    <TableHead className="text-right">Compart.</TableHead>
                    <TableHead className="text-right">Eng. Útil</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {statsBySocialMedia.map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{row.name}</TableCell>
                      <TableCell className="text-right">{row.posts}</TableCell>
                      <TableCell className="text-right">{row.followers.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{row.comments.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{row.saves.toLocaleString()}</TableCell>
                      <TableCell className="text-right">{row.shares.toLocaleString()}</TableCell>
                      <TableCell className="text-right font-semibold">{row.engagement.toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                  {statsBySocialMedia.length === 0 && (
                    <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground">Sem dados</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="lista">Lista de Posts</TabsTrigger>
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="lista" className="space-y-4">
          <Card>
            <CardContent className="pt-6">
              {isLoading ? (
                <p className="text-muted-foreground text-center py-8">Carregando...</p>
              ) : filteredInsights.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">Nenhum post registrado ainda.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Data</TableHead>
                        <TableHead>Cliente</TableHead>
                        <TableHead>Rede Social</TableHead>
                        <TableHead>Tema</TableHead>
                        <TableHead>Objetivo</TableHead>
                        <TableHead>Tipo</TableHead>
                        <TableHead>Formato</TableHead>
                        <TableHead>Seguidores</TableHead>
                        <TableHead>Eng. Útil</TableHead>
                        <TableHead>Comp. Seg.</TableHead>
                        <TableHead>Comp. Eng.</TableHead>
                        <TableHead>Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInsights.map(insight => {
                        const followerComp = getComparison(insight, 'followers_count');
                        const engComp = getComparison(insight, 'useful_engagement');
                        const metricsUnlocked = canFillMetrics(insight);
                        const daysLeft = 8 - differenceInDays(new Date(), parseISO(insight.post_date));

                        return (
                          <TableRow key={insight.id}>
                            <TableCell className="whitespace-nowrap">
                              {format(parseISO(insight.post_date), "dd/MM/yy")}
                            </TableCell>
                            <TableCell>{insight.client?.name || '—'}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="whitespace-nowrap">
                                {insight.social_network || 'Instagram'}
                                {insight.social_network === 'YouTube' && insight.youtube_type ? ` (${insight.youtube_type})` : ''}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-[150px] truncate">{insight.central_theme}</TableCell>
                            <TableCell><Badge variant="outline">{insight.objective}</Badge></TableCell>
                            <TableCell><Badge variant="secondary">{insight.content_type}</Badge></TableCell>
                            <TableCell>{insight.format}</TableCell>
                            <TableCell>
                              {insight.followers_count !== null ? insight.followers_count.toLocaleString() : (
                                <span className="text-muted-foreground text-xs">
                                  {metricsUnlocked ? "Pendente" : `${daysLeft}d restantes`}
                                </span>
                              )}
                            </TableCell>
                            <TableCell>
                              {insight.useful_engagement !== null && insight.followers_count !== null
                                ? insight.useful_engagement.toLocaleString()
                                : "—"}
                            </TableCell>
                            <TableCell>
                              {followerComp !== null ? (
                                <span className={cn("text-sm font-medium flex items-center gap-1", followerComp >= 0 ? "text-primary" : "text-destructive")}>
                                  {followerComp >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                  {followerComp.toFixed(1)}%
                                </span>
                              ) : "—"}
                            </TableCell>
                            <TableCell>
                              {engComp !== null ? (
                                <span className={cn("text-sm font-medium flex items-center gap-1", engComp >= 0 ? "text-primary" : "text-destructive")}>
                                  {engComp >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                                  {engComp.toFixed(1)}%
                                </span>
                              ) : "—"}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Button variant="ghost" size="icon" asChild>
                                  <a href={insight.post_link} target="_blank" rel="noopener noreferrer">
                                    <ExternalLink className="h-4 w-4" />
                                  </a>
                                </Button>
                                <Button variant="ghost" size="icon" onClick={() => openEditModal(insight)} title="Editar post">
                                  <SquarePen className="h-4 w-4" />
                                </Button>
                                {metricsUnlocked && (
                                  <Button variant="ghost" size="icon" onClick={() => openMetricsModal(insight)} title="Registrar métricas">
                                    <Pencil className="h-4 w-4" />
                                  </Button>
                                )}
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon">
                                      <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Excluir insight?</AlertDialogTitle>
                                      <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                      <AlertDialogAction onClick={() => deleteInsight.mutate(insight.id)}>Excluir</AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="dashboard" className="space-y-6">
          {/* Dashboard level tabs */}
          <Tabs value={dashboardLevel} onValueChange={setDashboardLevel}>
            <TabsList>
              <TabsTrigger value="geral">Geral</TabsTrigger>
              <TabsTrigger value="social_media">Por Social Media</TabsTrigger>
              <TabsTrigger value="cliente">Por Cliente</TabsTrigger>
            </TabsList>

            <TabsContent value="geral" className="space-y-6 mt-4">
              <DashboardCharts insights={filteredInsights} title="Visão Geral" granularity={granularity} />
            </TabsContent>

            <TabsContent value="social_media" className="space-y-6 mt-4">
              {socialMediaUsers.map(u => {
                const userInsights = filteredInsights.filter(i => i.responsible_user_id === u.id);
                if (userInsights.length === 0) return null;
                return <DashboardCharts key={u.id} insights={userInsights} title={u.name} granularity={granularity} />;
              })}
            </TabsContent>

            <TabsContent value="cliente" className="space-y-6 mt-4">
              {clients.filter(c => filteredInsights.some(i => i.client_id === c.id)).map(c => {
                const clientInsights = filteredInsights.filter(i => i.client_id === c.id);
                return <DashboardCharts key={c.id} insights={clientInsights} title={c.name} granularity={granularity} />;
              })}
            </TabsContent>
          </Tabs>
        </TabsContent>
      </Tabs>

      <InsightFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editInsight={editInsight}
        mode={formMode}
      />
    </div>
  );
}

// Extracted chart component
function DashboardCharts({ insights, title, granularity }: { insights: SocialMediaInsight[]; title: string; granularity: string }) {
  const buildData = (groupBy: 'content_type' | 'central_theme' | 'format', metric: 'count' | 'followers' | 'engagement') => {
    const groups: Record<string, { count: number; followers: number; engagement: number }> = {};
    insights.forEach(i => {
      const key = i[groupBy] || 'N/A';
      if (!groups[key]) groups[key] = { count: 0, followers: 0, engagement: 0 };
      groups[key].count++;
      groups[key].followers += i.followers_count || 0;
      groups[key].engagement += i.useful_engagement || 0;
    });
    return Object.entries(groups).map(([name, data]) => ({
      name,
      value: metric === 'count' ? data.count : metric === 'followers' ? data.followers : data.engagement,
    }));
  };

  const getTimePeriodKey = (dateStr: string) => {
    const date = parseISO(dateStr);
    switch (granularity) {
      case 'diario': return format(date, 'dd/MM/yy');
      case 'semanal': return format(startOfWeek(date, { weekStartsOn: 1 }), 'dd/MM/yy');
      case 'mensal': return format(date, 'MM/yyyy');
      case 'trimestral': {
        const q = Math.ceil((date.getMonth() + 1) / 3);
        return `Q${q}/${date.getFullYear()}`;
      }
      case 'anual': return `${date.getFullYear()}`;
      default: return format(date, 'MM/yyyy');
    }
  };

  const timeSeriesData = useMemo(() => {
    const map: Record<string, { period: string; posts: number; followers: number; engagement: number; comments: number; saves: number; shares: number }> = {};
    insights.forEach(i => {
      const key = getTimePeriodKey(i.post_date);
      if (!map[key]) map[key] = { period: key, posts: 0, followers: 0, engagement: 0, comments: 0, saves: 0, shares: 0 };
      map[key].posts++;
      if (i.followers_count !== null) {
        map[key].followers += i.followers_count || 0;
        map[key].engagement += i.useful_engagement || 0;
        map[key].comments += i.comments_count || 0;
        map[key].saves += i.saves_count || 0;
        map[key].shares += i.shares_count || 0;
      }
    });
    return Object.values(map).sort((a, b) => {
      // Sort chronologically
      const partsA = a.period.split('/');
      const partsB = b.period.split('/');
      if (partsA.length === 1) return Number(partsA[0]) - Number(partsB[0]); // anual
      if (a.period.startsWith('Q')) return a.period.localeCompare(b.period); // trimestral
      // dd/MM/yy or MM/yyyy
      const dateA = partsA.length === 3 ? `20${partsA[2]}-${partsA[1]}-${partsA[0]}` : `${partsA[1]}-${partsA[0]}-01`;
      const dateB = partsB.length === 3 ? `20${partsB[2]}-${partsB[1]}-${partsB[0]}` : `${partsB[1]}-${partsB[0]}-01`;
      return dateA.localeCompare(dateB);
    });
  }, [insights, granularity]);

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">{title}</h3>

      {/* Time-series charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">Posts por Período</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="posts" name="Posts" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Seguidores por Período</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="followers" name="Seguidores" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Engajamento Útil por Período</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="engagement" name="Eng. Útil" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">Detalhamento por Período</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={timeSeriesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="comments" name="Comentários" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="saves" name="Salvamentos" fill="hsl(var(--chart-4))" radius={[4, 4, 0, 0]} />
                <Bar dataKey="shares" name="Compartilh." fill="hsl(var(--chart-5))" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 1: By content_type */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChartCard title="Posts por Tipo de Conteúdo" data={buildData('content_type', 'count')} />
        <ChartCard title="Seguidores por Tipo de Conteúdo" data={buildData('content_type', 'followers')} />
        <ChartCard title="Engajamento por Tipo de Conteúdo" data={buildData('content_type', 'engagement')} />
      </div>

      {/* Row 2: By format */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ChartCard title="Posts por Formato" data={buildData('format', 'count')} />
        <ChartCard title="Seguidores por Formato" data={buildData('format', 'followers')} />
        <ChartCard title="Engajamento por Formato" data={buildData('format', 'engagement')} />
      </div>

      {/* Row 3: Themes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ChartCard title="Posts por Tema Central" data={buildData('central_theme', 'count')} type="bar" />
        <ChartCard title="Engajamento por Tema Central" data={buildData('central_theme', 'engagement')} type="bar" />
      </div>
    </div>
  );
}

function ChartCard({ title, data, type = 'pie' }: { title: string; data: { name: string; value: number }[]; type?: 'pie' | 'bar' }) {
  if (data.length === 0) {
    return (
      <Card>
        <CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
        <CardContent><p className="text-muted-foreground text-sm text-center py-4">Sem dados</p></CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader><CardTitle className="text-sm">{title}</CardTitle></CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={220}>
          {type === 'pie' ? (
            <PieChart>
              <Pie data={data} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} label={({ name, value }) => `${name}: ${value}`}>
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          ) : (
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} angle={-25} textAnchor="end" height={60} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          )}
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
