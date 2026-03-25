import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Loader2, Plus, Lightbulb, TrendingUp, Clock, Users, Download, CalendarIcon, Eye, EyeOff, Filter } from "lucide-react";
import { useIdeas } from "@/hooks/useIdeas";
import { useAuth } from "@/hooks/useAuth";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import { IdeaKanban } from "@/components/IdeaKanban";
import { CreateIdeaModal } from "@/components/CreateIdeaModal";
import { format, isAfter, isBefore, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import * as XLSX from "xlsx";
import { IDEA_STATUS, IDEA_PRIORITY } from "@/types/idea";

const CACHE_KEY = 'ideas-filters';
const HIDDEN_COLS_KEY = 'ideas-hidden-columns';

interface IdeasFilters {
  client_id: string;
  squad_id: string;
  created_from: string | null;
  created_to: string | null;
  completion_from: string | null;
  completion_to: string | null;
}

const defaultFilters: IdeasFilters = {
  client_id: 'all',
  squad_id: 'all',
  created_from: null,
  created_to: null,
  completion_from: null,
  completion_to: null,
};

function loadFilters(): IdeasFilters {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) return { ...defaultFilters, ...JSON.parse(cached) };
  } catch {}
  return defaultFilters;
}

function loadHiddenColumns(): string[] {
  try {
    const cached = localStorage.getItem(HIDDEN_COLS_KEY);
    if (cached) return JSON.parse(cached);
  } catch {}
  return [];
}

export default function Ideas() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [filters, setFilters] = useState<IdeasFilters>(loadFilters);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>(loadHiddenColumns);
  const [showFilters, setShowFilters] = useState(false);

  const { data: ideas = [], isLoading, error } = useIdeas();
  const { isAdmin, isEditor } = useAuth();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  // Persist filters
  useEffect(() => {
    localStorage.setItem(CACHE_KEY, JSON.stringify(filters));
  }, [filters]);

  useEffect(() => {
    localStorage.setItem(HIDDEN_COLS_KEY, JSON.stringify(hiddenColumns));
  }, [hiddenColumns]);

  const updateFilter = (key: keyof IdeasFilters, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const filteredIdeas = useMemo(() => {
    return ideas.filter(idea => {
      if (filters.client_id !== 'all' && idea.client_id !== filters.client_id) return false;
      if (filters.squad_id !== 'all' && idea.squad_id !== filters.squad_id) return false;
      
      if (filters.created_from) {
        const from = startOfDay(new Date(filters.created_from));
        if (isBefore(new Date(idea.created_at), from)) return false;
      }
      if (filters.created_to) {
        const to = startOfDay(new Date(filters.created_to));
        to.setDate(to.getDate() + 1);
        if (isAfter(new Date(idea.created_at), to)) return false;
      }
      if (filters.completion_from && idea.expected_completion_date) {
        const from = startOfDay(new Date(filters.completion_from));
        if (isBefore(new Date(idea.expected_completion_date + 'T12:00:00'), from)) return false;
      }
      if (filters.completion_to && idea.expected_completion_date) {
        const to = startOfDay(new Date(filters.completion_to));
        to.setDate(to.getDate() + 1);
        if (isAfter(new Date(idea.expected_completion_date + 'T12:00:00'), to)) return false;
      }
      // If completion filter is set but idea has no date, hide it
      if ((filters.completion_from || filters.completion_to) && !idea.expected_completion_date) return false;
      
      return true;
    });
  }, [ideas, filters]);

  const stats = useMemo(() => {
    const total = filteredIdeas.length;
    const byStatus = filteredIdeas.reduce((acc, idea) => {
      acc[idea.status] = (acc[idea.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    return {
      total,
      ideia: byStatus.ideia || 0,
      andamento: byStatus.andamento || 0,
      concluido: byStatus.concluido || 0,
      arquivado: byStatus.arquivado || 0,
    };
  }, [filteredIdeas]);

  const canManageIdeas = isAdmin || isEditor;

  const allColumns = [
    { key: 'ideia', label: 'Ideia' },
    { key: 'andamento', label: 'Andamento' },
    { key: 'concluido', label: 'Concluído' },
    { key: 'arquivado', label: 'Arquivado' },
  ];

  const toggleColumn = (key: string) => {
    setHiddenColumns(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const handleExportExcel = () => {
    const rows = filteredIdeas.map(idea => ({
      'Título': idea.title,
      'Descrição': idea.description || '',
      'Status': IDEA_STATUS[idea.status] || idea.status,
      'Prioridade': IDEA_PRIORITY[idea.priority] || idea.priority,
      'Cliente': idea.client_name || '',
      'Squad': idea.squad_name || '',
      'Atribuído para': idea.assigned_profile?.name || '',
      'Data Criação': format(new Date(idea.created_at), 'dd/MM/yyyy', { locale: ptBR }),
      'Data Prevista Conclusão': idea.expected_completion_date ? format(new Date(idea.expected_completion_date + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR }) : '',
      'Links': (idea.links || []).map(l => l.url).join(', '),
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ideias');
    XLSX.writeFile(wb, `ideias_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const DateFilter = ({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) => (
    <div>
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className={cn("w-full justify-start text-left font-normal text-xs", !value && "text-muted-foreground")}>
            <CalendarIcon className="mr-1 h-3 w-3" />
            {value ? format(new Date(value), 'dd/MM/yy', { locale: ptBR }) : "Selecionar"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            selected={value ? new Date(value) : undefined}
            onSelect={(date) => onChange(date ? format(date, 'yyyy-MM-dd') : null)}
            initialFocus
            className="p-3 pointer-events-auto"
          />
        </PopoverContent>
      </Popover>
      {value && <Button variant="ghost" size="sm" className="text-xs p-0 h-auto mt-1" onClick={() => onChange(null)}>Limpar</Button>}
    </div>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <p className="text-muted-foreground text-lg">Carregando ideias...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-6 max-w-md mx-auto p-6">
          <div className="text-destructive text-6xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-foreground">Erro ao carregar ideias</h2>
          <p className="text-muted-foreground">{error instanceof Error ? error.message : 'Falha na conexão.'}</p>
          <Button onClick={() => window.location.reload()} size="lg" className="w-full">Tentar Novamente</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-gradient-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Kanban</p>
              <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">
                Gestão de <span className="text-primary">Ideias</span>
              </h1>
              <p className="text-sm text-muted-foreground/60 font-normal">CRM de ideias e melhorias</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)}>
                <Filter className="h-4 w-4 mr-1" />
                Filtros
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportExcel}>
                <Download className="h-4 w-4 mr-1" />
                Exportar Excel
              </Button>
              {canManageIdeas && (
                <Button onClick={() => setIsCreateModalOpen(true)} className="bg-primary hover:bg-primary/90" size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Nova Ideia
                </Button>
              )}
            </div>
          </div>

          {/* Filters */}
          {showFilters && (
            <Card className="mt-4">
              <CardContent className="pt-4 pb-4">
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Cliente</Label>
                    <Select value={filters.client_id} onValueChange={(v) => updateFilter('client_id', v)}>
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {clients.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Squad</Label>
                    <Select value={filters.squad_id} onValueChange={(v) => updateFilter('squad_id', v)}>
                      <SelectTrigger className="text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {squads.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <DateFilter label="Criação de" value={filters.created_from} onChange={(v) => updateFilter('created_from', v)} />
                  <DateFilter label="Criação até" value={filters.created_to} onChange={(v) => updateFilter('created_to', v)} />
                  <DateFilter label="Conclusão de" value={filters.completion_from} onChange={(v) => updateFilter('completion_from', v)} />
                  <DateFilter label="Conclusão até" value={filters.completion_to} onChange={(v) => updateFilter('completion_to', v)} />
                  <div>
                    <Label className="text-xs text-muted-foreground">Colunas visíveis</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" size="sm" className="w-full text-xs">
                          <Eye className="h-3 w-3 mr-1" />
                          {allColumns.length - hiddenColumns.length}/{allColumns.length}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-48" align="start">
                        <div className="space-y-2">
                          {allColumns.map(col => (
                            <div key={col.key} className="flex items-center gap-2">
                              <Checkbox
                                id={`col-${col.key}`}
                                checked={!hiddenColumns.includes(col.key)}
                                onCheckedChange={() => toggleColumn(col.key)}
                              />
                              <label htmlFor={`col-${col.key}`} className="text-sm cursor-pointer">{col.label}</label>
                            </div>
                          ))}
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                  <div className="flex items-end">
                    <Button variant="ghost" size="sm" className="text-xs" onClick={() => setFilters(defaultFilters)}>
                      Limpar filtros
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-4">
            {[
              { label: "Total", value: stats.total, icon: Lightbulb, color: "text-primary" },
              { label: "Ideias", value: stats.ideia, icon: Lightbulb, color: "text-muted-foreground" },
              { label: "Andamento", value: stats.andamento, icon: TrendingUp, color: "text-amber-500" },
              { label: "Concluído", value: stats.concluido, icon: Clock, color: "text-emerald-500" },
              { label: "Arquivado", value: stats.arquivado, icon: Users, color: "text-purple-500" },
            ].map((stat) => (
              <Card key={stat.label} className="bg-card/50 border-border/50">
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center space-x-3">
                    <stat.icon className={`h-4 w-4 ${stat.color} opacity-60`} />
                    <div>
                      <p className="text-[10px] font-medium text-muted-foreground/50 uppercase tracking-[0.06em]">{stat.label}</p>
                      <p className={`text-[1.5rem] font-extrabold tracking-[-0.04em] leading-none ${stat.color}`}>{stat.value}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <IdeaKanban ideas={filteredIdeas} canManage={canManageIdeas} hiddenColumns={hiddenColumns} />
      </main>

      <CreateIdeaModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} />
    </div>
  );
}
