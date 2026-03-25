import { useState, useMemo, useRef, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { CalendarDays, AlertTriangle, Filter, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { GapGridCell, GapDay } from '@/types/ekyte';

type Granularity = 'day' | 'week' | 'month';

const LEVEL_STYLES = {
  green: 'bg-emerald-600/70 hover:bg-emerald-600',
  yellow: 'bg-amber-500/60 hover:bg-amber-500',
  red: 'bg-red-600/60 hover:bg-red-600',
  gray: 'bg-muted/40 hover:bg-muted/60',
} as const;

const LEVEL_TEXT = {
  green: 'text-white',
  yellow: 'text-white',
  red: 'text-white',
  gray: 'text-muted-foreground',
} as const;

interface HourlySlot {
  slot: string;
  hours: number;
  tasks: { task_name: string; logged_hours: number; estimated_hours: number }[];
  daysWithEntry: number;
}

interface HourlyRow {
  user_id: string;
  user_name: string;
  user_email: string;
  user_role?: string;
  dailyGoal: number;
  slots: HourlySlot[];
  totalHours: number;
  totalDays: number;
}

interface GapHeatmapProps {
  gapGrid: GapGridCell[];
  gapHourlyGrid: HourlyRow[];
  top5LeastHours: GapGridCell[];
  costPerHour: number;
}

// ── Aggregation helpers ──

function getISOWeek(dateStr: string): number {
  const d = new Date(dateStr + 'T12:00:00');
  const dayOfYear = Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 1).getTime()) / 86400000);
  return Math.ceil((dayOfYear + new Date(d.getFullYear(), 0, 1).getDay() + 1) / 7);
}

function getMonthKey(dateStr: string): string {
  return dateStr.substring(0, 7); // "2026-03"
}

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Abr',
  '05': 'Mai', '06': 'Jun', '07': 'Jul', '08': 'Ago',
  '09': 'Set', '10': 'Out', '11': 'Nov', '12': 'Dez',
};

interface AggregatedColumn {
  key: string;
  label: string;
  hours: number;
  goal: number;
  level: 'green' | 'yellow' | 'red' | 'gray';
  dayCount: number;
  zeroDays: number;
  avgProductivity: number;
  tasks: { task_name: string; logged_hours: number; estimated_hours: number }[];
  costInefficiency: number;
}

function computeLevel(hours: number, goal: number): 'green' | 'yellow' | 'red' | 'gray' {
  if (hours === 0) return 'gray';
  if (goal === 0) return 'green';
  const pct = (hours / goal) * 100;
  if (pct >= 100) return 'green';
  if (pct >= 50) return 'yellow';
  return 'red';
}

function aggregateDays(
  days: GapDay[],
  granularity: Granularity,
): AggregatedColumn[] {
  if (granularity === 'day') {
    // For daily: limit to last 14 entries
    const limited = days.slice(-14);
    return limited.map(d => ({
      key: d.date,
      label: formatDateShort(d.date),
      hours: d.hours,
      goal: d.goal,
      level: d.level,
      dayCount: 1,
      zeroDays: d.hours === 0 ? 1 : 0,
      avgProductivity: d.goal > 0 ? Math.round((d.hours / d.goal) * 100) : 0,
      tasks: d.tasks,
      costInefficiency: d.costInefficiency,
    }));
  }

  // Group by week or month
  const groups = new Map<string, GapDay[]>();
  days.forEach(d => {
    const key = granularity === 'week'
      ? `${d.date.substring(0, 4)}-W${String(getISOWeek(d.date)).padStart(2, '0')}`
      : getMonthKey(d.date);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(d);
  });

  const sorted = [...groups.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  return sorted.map(([key, groupDays]) => {
    const totalHours = Math.round(groupDays.reduce((s, d) => s + d.hours, 0) * 100) / 100;
    const totalGoal = groupDays.reduce((s, d) => s + d.goal, 0);
    const zeroDays = groupDays.filter(d => d.hours === 0).length;
    const allTasks = groupDays.flatMap(d => d.tasks);
    const totalCost = Math.round(groupDays.reduce((s, d) => s + d.costInefficiency, 0) * 100) / 100;

    const label = granularity === 'week'
      ? `Sem ${key.split('-W')[1]}`
      : MONTH_LABELS[key.split('-')[1]] || key;

    return {
      key,
      label,
      hours: totalHours,
      goal: totalGoal,
      level: computeLevel(totalHours, totalGoal),
      dayCount: groupDays.length,
      zeroDays,
      avgProductivity: totalGoal > 0 ? Math.round((totalHours / totalGoal) * 100) : 0,
      tasks: allTasks,
      costInefficiency: totalCost,
    };
  });
}

function formatDateShort(d: string) {
  const [, m, day] = d.split('-');
  return `${day}/${m}`;
}

function formatHM(h: number): string {
  const hrs = Math.floor(h);
  const mins = Math.round((h - hrs) * 60);
  if (mins === 0) return `${hrs}h`;
  if (hrs === 0) return `${mins}min`;
  return `${hrs}h ${mins}min`;
}

export default function GapHeatmap({ gapGrid, gapHourlyGrid, top5LeastHours, costPerHour }: GapHeatmapProps) {
  const [criticalOnly, setCriticalOnly] = useState(false);
  const [roleFilter, setRoleFilter] = useState('all');
  const [granularity, setGranularity] = useState<Granularity>('day');
  const [transitioning, setTransitioning] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const roles = useMemo(() => {
    const set = new Set<string>();
    gapGrid.forEach(r => { if (r.user_role) set.add(r.user_role); });
    return [...set].sort();
  }, [gapGrid]);

  const filteredGrid = useMemo(() => {
    let data = gapGrid;
    if (roleFilter !== 'all') data = data.filter(r => r.user_role === roleFilter);
    if (criticalOnly) data = data.filter(r => {
      const pct = r.totalWeekGoal > 0 ? (r.totalWeekHours / r.totalWeekGoal) * 100 : 100;
      return pct < 50;
    });
    return data;
  }, [gapGrid, roleFilter, criticalOnly]);

  // Aggregate columns per row
  const aggregatedGrid = useMemo(() => {
    return filteredGrid.map(row => ({
      ...row,
      columns: aggregateDays(row.days, granularity),
    }));
  }, [filteredGrid, granularity]);

  // Column headers from first row
  const columnHeaders = useMemo(() => {
    if (aggregatedGrid.length === 0) return [];
    return aggregatedGrid[0].columns.map(c => ({ key: c.key, label: c.label }));
  }, [aggregatedGrid]);

  const handleGranularityChange = (g: Granularity) => {
    setTransitioning(true);
    setTimeout(() => {
      setGranularity(g);
      setTimeout(() => setTransitioning(false), 50);
    }, 150);
  };

  // Auto-scroll to end on daily view
  useEffect(() => {
    if (granularity === 'day' && scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [granularity, aggregatedGrid]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Heatmap */}
      <div className="lg:col-span-8 rounded-3xl bg-card/50 border border-border/10 p-5 backdrop-blur-sm">
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground tracking-tight">Gaps de Apontamento</h3>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground">Heatmap interativo — passe o mouse para detalhes.</p>

          {/* Filters row */}
          <div className="flex items-center gap-2 pt-3 flex-wrap">
            {/* Granularity segmented control */}
            <div className="flex items-center rounded-xl bg-muted/30 p-0.5 gap-0.5">
              {([
                { value: 'day' as Granularity, label: 'Dia' },
                { value: 'week' as Granularity, label: 'Semana' },
                { value: 'month' as Granularity, label: 'Mês' },
              ]).map(opt => (
                <button
                  key={opt.value}
                  onClick={() => handleGranularityChange(opt.value)}
                  className={cn(
                    'px-3 py-1.5 text-[10px] font-semibold rounded-lg transition-all duration-200',
                    granularity === opt.value
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => setCriticalOnly(v => !v)}
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-semibold rounded-lg transition-all duration-200',
                criticalOnly
                  ? 'bg-destructive/15 text-destructive border border-destructive/30'
                  : 'bg-muted/30 text-muted-foreground hover:bg-muted/50 border border-transparent'
              )}
            >
              <AlertTriangle className="h-3 w-3" />
              Gargalos Críticos
            </button>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="w-[150px] h-7 text-[10px] bg-card/50 border-border/10 rounded-lg">
                <Filter className="h-3 w-3 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Função" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas Funções</SelectItem>
                {roles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        {granularity === 'day' ? (
          /* ── Hourly view ── */
          gapHourlyGrid.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Sem dados para os filtros selecionados.</p>
          ) : (
            <TooltipProvider delayDuration={100}>
              <div className={cn('transition-opacity duration-200', transitioning ? 'opacity-0' : 'opacity-100')}>
                <div className="overflow-x-auto scroll-smooth" ref={scrollRef}>
                  <div className="min-w-[600px] space-y-1.5">
                    {/* Column header */}
                    <div className="flex items-center gap-1">
                      <div className="w-32 flex-shrink-0" />
                      {['08h','09h','10h','11h','12h','13h','14h','15h','16h','17h','18h+'].map(s => (
                        <div key={s} className="flex-1 text-center text-[9px] font-medium text-muted-foreground">{s}</div>
                      ))}
                      <div className="w-16 text-center text-[9px] font-medium text-muted-foreground">Total</div>
                    </div>

                    {/* Rows */}
                    {gapHourlyGrid.map(row => (
                      <div key={row.user_id} className="flex items-center gap-1">
                        <div className="w-32 flex-shrink-0 truncate" title={`${row.user_name} (${row.user_email})`}>
                          <span className="text-[11px] font-medium text-foreground">{row.user_name}</span>
                          <span className="text-[8px] text-muted-foreground ml-1">({row.totalDays}d)</span>
                        </div>
                        {row.slots.map(sl => {
                          const pct = row.totalDays > 0 ? (sl.daysWithEntry / row.totalDays) * 100 : 0;
                          const level: 'green' | 'yellow' | 'red' | 'gray' =
                            sl.daysWithEntry === 0 ? 'gray' : pct >= 80 ? 'green' : pct >= 50 ? 'yellow' : 'red';
                          return (
                            <Tooltip key={sl.slot}>
                              <TooltipTrigger asChild>
                                <div
                                  className={cn(
                                    'flex-1 aspect-square rounded-lg flex items-center justify-center text-[9px] font-bold cursor-default transition-all duration-150',
                                    LEVEL_STYLES[level],
                                    LEVEL_TEXT[level],
                                  )}
                                >
                                  {sl.daysWithEntry}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent side="top" sideOffset={6} className="w-56 p-0 rounded-xl border-border/20 shadow-elevated bg-popover">
                                <div className="p-3 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-foreground">{row.user_name}</span>
                                    <span className="text-[9px] text-muted-foreground">{sl.slot}</span>
                                  </div>
                                  <div className="text-[10px] font-bold text-foreground tabular-nums">
                                    {sl.daysWithEntry} de {row.totalDays} dias com apontamento
                                  </div>
                                  <div className="text-[9px] text-muted-foreground">
                                    Cobertura: {row.totalDays > 0 ? Math.round(pct) : 0}% · Total: {formatHM(sl.hours)}
                                  </div>
                                  {sl.tasks.length > 0 ? (
                                    <div className="space-y-1">
                                      <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Tarefas</span>
                                      {sl.tasks.slice(0, 3).map((t, i) => (
                                        <div key={i} className="flex items-center justify-between gap-2 text-[10px]">
                                          <span className="truncate text-foreground/90">{t.task_name}</span>
                                          <span className="text-muted-foreground whitespace-nowrap">{t.logged_hours}h</span>
                                        </div>
                                      ))}
                                      {sl.tasks.length > 3 && (
                                        <span className="text-[9px] text-muted-foreground">+{sl.tasks.length - 3} tarefas</span>
                                      )}
                                    </div>
                                  ) : (
                                    <div className="text-[10px] text-muted-foreground italic">Sem apontamento neste horário</div>
                                  )}
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          );
                        })}
                        <div className="w-16 text-center text-[10px] font-bold text-foreground tabular-nums">
                          {row.totalHours}h
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </TooltipProvider>
          )
        ) : aggregatedGrid.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Sem dados para os filtros selecionados.</p>
        ) : (
          <TooltipProvider delayDuration={100}>
            <div
              className={cn(
                'transition-opacity duration-200',
                transitioning ? 'opacity-0' : 'opacity-100'
              )}
            >
              <div ref={scrollRef} className="space-y-1.5">
                <div className="space-y-1.5">
                  {/* Column header */}
                  <div className="flex items-center gap-1">
                    <div className="w-32 flex-shrink-0" />
                    {columnHeaders.map(h => (
                      <div key={h.key} className="flex-1 text-center text-[9px] font-medium text-muted-foreground">
                        {h.label}
                      </div>
                    ))}
                    <div className="w-16 text-center text-[9px] font-medium text-muted-foreground">Total</div>
                  </div>

                  {/* Rows */}
                  {aggregatedGrid.map(row => (
                    <div key={row.user_id} className="flex items-center gap-1">
                      <div className="w-32 flex-shrink-0 truncate" title={`${row.user_name} (${row.user_email})`}>
                        <span className="text-[11px] font-medium text-foreground">{row.user_name}</span>
                        <span className="text-[8px] text-muted-foreground ml-1">({row.days[0]?.goal || 8}h)</span>
                      </div>
                      {row.columns.map(col => (
                        <Tooltip key={col.key}>
                          <TooltipTrigger asChild>
                            <div
                              className={cn(
                                'flex-1 rounded-lg flex items-center justify-center text-[9px] font-bold cursor-default transition-all duration-150 h-8',
                                LEVEL_STYLES[col.level],
                                LEVEL_TEXT[col.level],
                              )}
                            >
                              {col.hours > 0 ? formatHM(col.hours) : '0'}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent
                            side="top"
                            sideOffset={6}
                            className="w-64 p-0 rounded-xl border-border/20 shadow-elevated bg-popover"
                          >
                            <div className="p-3 space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-semibold text-foreground">{row.user_name}</span>
                                <span className="text-[9px] text-muted-foreground">{col.label}</span>
                              </div>

                              <div className="grid grid-cols-3 gap-2 py-1.5">
                                <div className="text-center">
                                  <div className="text-[10px] font-bold text-foreground tabular-nums">{formatHM(col.hours)}</div>
                                  <div className="text-[8px] text-muted-foreground">Total horas</div>
                                </div>
                                <div className="text-center">
                                  <div className={cn(
                                    'text-[10px] font-bold tabular-nums',
                                    col.avgProductivity >= 100 ? 'text-emerald-500' : col.avgProductivity >= 50 ? 'text-amber-500' : 'text-destructive'
                                  )}>
                                    {col.avgProductivity}%
                                  </div>
                                  <div className="text-[8px] text-muted-foreground">Produtividade</div>
                                </div>
                                <div className="text-center">
                                  <div className={cn(
                                    'text-[10px] font-bold tabular-nums',
                                    col.zeroDays > 0 ? 'text-destructive' : 'text-foreground'
                                  )}>
                                    {col.zeroDays}
                                  </div>
                                  <div className="text-[8px] text-muted-foreground">Dias s/ apt.</div>
                                </div>
                              </div>

                              {col.tasks.length > 0 && (
                                <div className="text-[10px] text-muted-foreground">
                                  {col.tasks.length} tarefa{col.tasks.length > 1 ? 's' : ''} no período
                                </div>
                              )}

                              <div className="flex items-center justify-between pt-2 border-t border-border/20">
                                <div className="text-[10px]">
                                  <span className="text-muted-foreground">Meta: </span>
                                  <span className="font-semibold text-foreground">
                                    {formatHM(col.hours)} / {formatHM(col.goal)}
                                  </span>
                                </div>
                                {col.costInefficiency > 0 && (
                                  <Badge variant="outline" className="text-[9px] gap-0.5 text-destructive border-destructive/20">
                                    <DollarSign className="h-2.5 w-2.5" />
                                    R$ {col.costInefficiency.toFixed(0)}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                      <div className="w-16 text-center text-[10px] font-bold text-foreground tabular-nums">
                        {row.totalWeekHours}h
                        <span className="text-muted-foreground font-normal">/{row.totalWeekGoal}h</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 pt-3 border-t border-border/10 mt-3">
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded bg-emerald-600/70" /><span className="text-[9px] text-muted-foreground">≥ Meta</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded bg-amber-500/60" /><span className="text-[9px] text-muted-foreground">50-99%</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded bg-red-600/60" /><span className="text-[9px] text-muted-foreground">&lt;50%</span></div>
                <div className="flex items-center gap-1.5"><div className="w-2.5 h-2.5 rounded bg-muted/40" /><span className="text-[9px] text-muted-foreground">0h (Gap)</span></div>
                <span className="text-[9px] text-muted-foreground ml-auto italic">Cores baseadas na média de batimento de meta do período</span>
              </div>
            </div>
          </TooltipProvider>
        )}
      </div>

      {/* Top 5 Alert */}
      <div className="lg:col-span-4 rounded-3xl bg-card/50 border border-border/10 p-5 backdrop-blur-sm">
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-0.5">
            <AlertTriangle className="h-4 w-4 text-destructive" />
            <h3 className="text-sm font-semibold text-foreground tracking-tight">Alerta de Inconsistência</h3>
          </div>
          <p className="text-[11px] text-muted-foreground">Top 5 investidores com menor % de meta atingida.</p>
        </div>

        {top5LeastHours.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Sem dados.</p>
        ) : (
          <div className="space-y-2.5">
            {top5LeastHours.map((inv, i) => {
              const goalPct = inv.totalWeekGoal > 0 ? Math.round((inv.totalWeekHours / inv.totalWeekGoal) * 100) : 0;
              return (
                <div key={inv.user_id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/20 transition-colors">
                  <div className={cn(
                    'w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-bold',
                    i === 0 ? 'bg-destructive/15 text-destructive' : 'bg-muted/50 text-muted-foreground',
                  )}>
                    {i + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{inv.user_name}</p>
                    <p className="text-[10px] text-muted-foreground">{inv.totalWeekHours}h / {inv.totalWeekGoal}h ({goalPct}%)</p>
                  </div>
                  <Badge variant={goalPct < 50 ? 'destructive' : 'secondary'} className="text-[9px] flex-shrink-0">
                    {goalPct < 50 ? 'Crítico' : 'Baixo'}
                  </Badge>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
