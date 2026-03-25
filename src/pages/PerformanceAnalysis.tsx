import { useMemo, useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useEkytePerformance } from '@/hooks/useEkytePerformance';
import { useEkyteSync } from '@/hooks/useEkyteSync';
import { useEkyteUsers } from '@/hooks/useEkyteUsers';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Clock, TrendingUp, AlertTriangle, Users, PieChart, BarChart3, Activity, Target, DollarSign, Brain, Zap, Search, ArrowRight, Wifi, WifiOff, RefreshCw, RotateCcw } from 'lucide-react';
import PerformanceHeader, { VariationBadge, calcVariation } from '@/components/PerformanceHeader';
import GapHeatmap from '@/components/GapHeatmap';
import { startOfMonth, endOfMonth, subDays, differenceInDays } from 'date-fns';
import {
  PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
  ScatterChart, Scatter, ZAxis,
} from 'recharts';
import { cn } from '@/lib/utils';

// ── Chart palette ──
const STEP_COLORS: Record<string, string> = {
  Briefing: 'hsl(45, 65%, 50%)',
  Criação: 'hsl(var(--primary))',
  Revisão: 'hsl(220, 55%, 55%)',
  Ajustes: 'hsl(270, 45%, 55%)',
  Aprovação: 'hsl(160, 45%, 45%)',
};

const COLORS_ARRAY = [
  'hsl(var(--primary))', 'hsl(220, 55%, 55%)', 'hsl(160, 45%, 45%)',
  'hsl(45, 65%, 50%)', 'hsl(270, 45%, 55%)', 'hsl(340, 45%, 50%)',
  'hsl(190, 50%, 48%)', 'hsl(30, 55%, 50%)',
];

function getStepColor(step: string, index: number): string {
  return STEP_COLORS[step] || COLORS_ARRAY[index % COLORS_ARRAY.length];
}

function formatHoursMinutes(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (m === 0) return `${h}h`;
  if (h === 0) return `${m}min`;
  return `${h}h ${m}min`;
}

const tooltipStyle = {
  backgroundColor: 'hsl(var(--popover))',
  border: '1px solid hsl(var(--border))',
  borderRadius: '0.75rem',
  fontSize: '0.8rem',
  boxShadow: 'var(--shadow-elevated)',
};

const axisTickStyle = { fontSize: 11, fill: 'hsl(var(--muted-foreground))' };
const axisLineStyle = { stroke: 'hsl(var(--border))' };
const legendStyle = { fontSize: '0.7rem', color: 'hsl(var(--muted-foreground))' };

// ── Bento card wrapper ──
function BentoCard({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <div
      className={cn(
        'rounded-3xl bg-card/50 border border-border/10 p-5 backdrop-blur-sm',
        'animate-fade-up',
        className
      )}
      style={{ animationDelay: `${delay}ms`, animationFillMode: 'both' }}
    >
      {children}
    </div>
  );
}

function SectionLabel({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description?: string }) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-0.5">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground tracking-tight">{title}</h3>
      </div>
      {description && <p className="text-[11px] text-muted-foreground leading-relaxed">{description}</p>}
    </div>
  );
}

export default function PerformanceAnalysis() {
  const now = new Date();

  // ── Date range state ──
  const [dateStart, setDateStart] = useState(() => {
    const d = new Date(now.getFullYear(), 1, 1);
    return d.toISOString().split('T')[0];
  });
  const [dateEnd, setDateEnd] = useState(() => {
    const d = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return d.toISOString().split('T')[0];
  });
   const [isComparing, setIsComparing] = useState(false);
   const [chartDimension, setChartDimension] = useState<'step' | 'category'>('step');
   const [costView, setCostView] = useState<'planned' | 'real'>('planned');

  const handleDateRangeChange = useCallback((start: string, end: string) => {
    setDateStart(start);
    setDateEnd(end);
  }, []);

  // eKyte API sync
  const { ekyteData, isLoading: isSyncLoading, isSyncing, lastSync, diagnostic, healthResult, isTestingConnection, syncNow, testConnection } = useEkyteSync(dateStart, dateEnd);
  const { users: ekyteUsers } = useEkyteUsers();

  // Fetch profiles to map email/name → cargo (job function)
  const { data: profilesCargo } = useQuery({
    queryKey: ['profiles-cargo'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('email, name, cargo');
      return data || [];
    },
  });

  const ekyteUserRates = useMemo(() =>
    ekyteUsers.map(u => ({ ekyte_id: u.ekyte_id, monthly_salary: u.monthly_salary, planned_monthly_hours: u.planned_monthly_hours, is_active: u.is_active })),
    [ekyteUsers]
  );

  // Enrich ekyteData: force user_role to come from /users (profiles.cargo)
  const enrichedEkyteData = useMemo(() => {
    if (!ekyteData?.length) return ekyteData;

    const normalizeName = (value?: string | null) =>
      (value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim();

    const canonicalizeCargo = (cargo?: string | null) => {
      if (!cargo) return null;
      const key = normalizeName(cargo).replace(/[^a-z0-9]/g, '');
      const aliases: Record<string, string> = {
        // Account / Coordenação
        account: 'Account',
        coordenador: 'Account',
        coordenadordepeg: 'Account',
        coordenadordepeeg: 'Account',
        coordenadordeadm: 'Account',
        coordenadordereceita: 'Account',
        cscx: 'Account',
        cs: 'Account',
        cx: 'Account',
        // Gestor de Projeto
        gestorprojeto: 'Gestor de Projeto',
        gestorprojetos: 'Gestor de Projeto',
        gestorprojetopeeg: 'Gestor de Projeto',
        gestordeprojeto: 'Gestor de Projeto',
        gestordeprojetos: 'Gestor de Projeto',
        // Gestor de Tráfego
        gestortrafego: 'Gestor de Tráfego',
        gestordetrafego: 'Gestor de Tráfego',
        // Social Media
        socialmedia: 'Social Media',
        social: 'Social Media',
        // Design
        design: 'Designer',
        designer: 'Designer',
        // Tech
        tech: 'Tech',
        tecnologia: 'Tech',
        desenvolvedor: 'Tech',
        dev: 'Tech',
        // Comercial / Receita
        bdr: 'BDR',
        sdr: 'SDR',
        closer: 'Closer',
        // Administrativo
        analista: 'Analista',
        analistafinanceiro: 'Analista',
        pp: 'P&P',
        pep: 'P&P',
        // Direção
        diretor: 'Diretor',
        gerente: 'Gerente',
        clevel: 'C-Level',
      };
      return aliases[key] || cargo; // fallback: use original cargo value
    };

    const cargoByEmail = new Map<string, string>();
    const cargoByName = new Map<string, string>();

    (profilesCargo || []).forEach((p: any) => {
      const cargo = canonicalizeCargo(p.cargo);
      if (!cargo) return;

      const emailKey = (p.email || '').toLowerCase().trim();
      const nameKey = normalizeName(p.name);

      if (emailKey) cargoByEmail.set(emailKey, cargo);
      if (nameKey) cargoByName.set(nameKey, cargo);
    });

    return ekyteData.map(d => {
      const emailKey = (d.user_email || '').toLowerCase().trim();
      const nameKey = normalizeName(d.user_name);
      const profileCargo = cargoByEmail.get(emailKey) || cargoByName.get(nameKey);

      return {
        ...d,
        user_role: profileCargo || 'Sem função',
      };
    });
  }, [ekyteData, profilesCargo]);

  const {
    squadFilter, setSquadFilter,
    roleFilter, setRoleFilter,
    investorFilter, setInvestorFilter,
    squads, roles, investors,
    totalLoggedHours, capacityHours,
    estimationEfficiency, taskMix, gapDays, investorRows,
    isUsingMockData,
    workflowStepHours, allWorkflowSteps, investorWorkflowRows,
    categoryHours, allCategories, investorCategoryRows, investorTopCategory, bottleneckRows,
    seasonalityData, timeSlotData, gapGrid, gapGridReal, gapHourlyGrid, top5LeastHours, top5LeastHoursReal,
    scatterData, funnelData, costInefficiencyPlanned, costInefficiencyReal, billableStats, aiInsightPlanned, aiInsightReal, COST_PER_HOUR,
    costDiscrepancy, squadCostDiscrepancy,
    excessHoursMetrics, costOverpaymentMetrics,
    excessHoursByInvestor, pendingHoursByInvestor,
  } = useEkytePerformance(enrichedEkyteData, ekyteUserRates, dateStart, dateEnd);

  // ── Previous period comparison ──
  const prevPeriodMetrics = useMemo(() => {
    if (!isComparing || !enrichedEkyteData || enrichedEkyteData.length === 0) return null;
    const start = new Date(dateStart + 'T12:00:00');
    const end = new Date(dateEnd + 'T12:00:00');
    const rangeDays = differenceInDays(end, start) + 1;
    const prevEnd = subDays(start, 1);
    const prevStart = subDays(prevEnd, rangeDays - 1);
    const ps = prevStart.toISOString().split('T')[0];
    const pe = prevEnd.toISOString().split('T')[0];

    let data = enrichedEkyteData.filter(d => d.date >= ps && d.date <= pe);
    if (squadFilter !== 'all') data = data.filter(d => d.squad_id === squadFilter);
    if (roleFilter !== 'all') data = data.filter(d => d.user_role === roleFilter);
    if (investorFilter !== 'all') data = data.filter(d => d.user_id === investorFilter);

    const logged = Math.round(data.reduce((s, d) => s + d.logged_hours, 0) * 100) / 100;
    const estimated = data.reduce((s, d) => s + d.estimated_hours, 0);
    const eff = estimated > 0 ? Math.round((logged / estimated) * 100) : 0;
    const tasks = data.length;
    const gapUsers = new Map<string, Set<string>>();
    data.forEach(d => {
      if (!gapUsers.has(d.user_id)) gapUsers.set(d.user_id, new Set());
      gapUsers.get(d.user_id)!.add(d.date);
    });

    return { logged, efficiency: eff, tasks, gapDays: 0 };
  }, [isComparing, enrichedEkyteData, dateStart, dateEnd, squadFilter, roleFilter, investorFilter]);

  const hoursPercent = capacityHours > 0 ? Math.min((totalLoggedHours / capacityHours) * 100, 100) : 0;
  const totalTasks = taskMix.em_execucao + taskMix.pausado + taskMix.concluido;

   // For 'category' dimension, use investorTopCategory (one bar per investor, colored by top category)
   const topCategoryBarData = useMemo(() => {
     const uniqueCategories = [...new Set(investorTopCategory.map(d => d.top_category))];
     const colorMap = new Map(uniqueCategories.map((cat, i) => [cat, COLORS_ARRAY[i % COLORS_ARRAY.length]]));
     return { data: investorTopCategory, colorMap, categories: uniqueCategories };
   }, [investorTopCategory]);

   const stackedBarData = investorWorkflowRows.map(row => ({ name: row.user_name.split(' ')[0], ...row.steps }));
   const stackedBarKeys = allWorkflowSteps;
   const getBarColor = (key: string, i: number) => getStepColor(key, i);


  // Computed KPIs
  const avgRework = scatterData.length > 0 ? Math.round(scatterData.reduce((s, d) => s + d.rework_percent, 0) / scatterData.length) : 0;
  const totalReruns = scatterData.reduce((s, d) => s + d.total_step_reruns, 0);
  const costInefficiency = costView === 'planned' ? costInefficiencyPlanned : costInefficiencyReal;
  const totalCost = costInefficiency.reduce((s, r) => s + r.cost, 0);
  const totalGapH = costInefficiency.reduce((s, r) => s + r.gap_hours, 0);
  const healthScore = Math.max(0, Math.min(100,
    Math.round(
      (billableStats.billablePercent * 0.3) +
      ((100 - Math.min(avgRework, 100)) * 0.3) +
      (Math.min(hoursPercent, 100) * 0.2) +
      ((gapDays <= 3 ? 100 : Math.max(0, 100 - (gapDays - 3) * 15)) * 0.2)
    )
  ));
  const healthLabel = healthScore >= 75 ? 'Excelente' : healthScore >= 50 ? 'Moderada' : 'Crítica';
  const healthVariant = healthScore >= 75 ? 'default' : healthScore >= 50 ? 'secondary' : 'destructive';

  return (
    <div className="space-y-6 pb-12">
      {/* ══════ Sticky Global Header ══════ */}
      <PerformanceHeader
        squadFilter={squadFilter}
        setSquadFilter={setSquadFilter}
        squads={squads}
        dateStart={dateStart}
        dateEnd={dateEnd}
        onDateRangeChange={handleDateRangeChange}
        isComparing={isComparing}
        onToggleCompare={() => setIsComparing(v => !v)}
        isUsingMockData={isUsingMockData}
        lastSync={lastSync}
        isSyncing={isSyncing}
        isSyncLoading={isSyncLoading}
        isTestingConnection={isTestingConnection}
        syncNow={syncNow}
        testConnection={testConnection}
      />

      {/* Health/Diagnostic Alerts */}
      {healthResult && healthResult.status === 'error' && (
        <Alert variant="destructive" className="rounded-2xl border-destructive/20 bg-destructive/5">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Teste de conexão falhou:</strong> {healthResult.message}
            <div className="flex gap-3 mt-1 text-xs">
              <span>URL válida: {healthResult.base_url_valid ? '✅' : '❌'}</span>
              <span>Token válido: {healthResult.token_valid ? '✅' : '❌'}</span>
            </div>
          </AlertDescription>
        </Alert>
      )}
      {healthResult && healthResult.status === 'ok' && (
        <Alert className="rounded-2xl border-primary/20 bg-primary/5">
          <Wifi className="h-4 w-4" />
          <AlertDescription className="text-primary font-medium">{healthResult.message}</AlertDescription>
        </Alert>
      )}
      {diagnostic && (
        <Alert variant="destructive" className="rounded-2xl border-destructive/20 bg-destructive/5">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Erro na sincronização:</strong> {diagnostic.message}
            {diagnostic.resolved_url && <div className="text-xs mt-1 opacity-70">URL: {diagnostic.resolved_url}</div>}
          </AlertDescription>
        </Alert>
      )}

      {/* ══════ Secondary Filters (Função + Investidor) ══════ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Função</label>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="bg-card/50 border-border/10 rounded-xl"><SelectValue placeholder="Todas as Funções" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as Funções</SelectItem>
              {roles.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <label className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">Investidor</label>
          <Select value={investorFilter} onValueChange={setInvestorFilter}>
            <SelectTrigger className="bg-card/50 border-border/10 rounded-xl"><SelectValue placeholder="Todos os Investidores" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {investors.map(i => <SelectItem key={i.id} value={i.id}>{i.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════
          BENTO GRID — 12-column system
          ══════════════════════════════════════════════════════════ */}

      {/* ── ROW 1: 4 Executive KPI Cards (span-3 each) ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* Eficiência Faturável */}
        <BentoCard delay={0}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Eficiência Faturável</span>
            <div className="p-2 rounded-xl bg-primary/10"><DollarSign className="h-4 w-4 text-primary" /></div>
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums tracking-tight">{billableStats.billablePercent}%</div>
          <Progress value={billableStats.billablePercent} className="h-1 mt-3" />
          <div className="flex items-center justify-between mt-3">
            <p className="text-[10px] text-muted-foreground">{formatHoursMinutes(billableStats.billable)} fat. · {formatHoursMinutes(billableStats.nonBillable)} int.</p>
            <Badge variant={billableStats.billablePercent >= 70 ? 'default' : 'destructive'} className="text-[9px] h-5 px-1.5">
              {billableStats.billablePercent >= 70 ? 'Saudável' : 'Atenção'}
            </Badge>
          </div>
        </BentoCard>

        {/* Taxa de Refação */}
        <BentoCard delay={50}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Taxa de Refação</span>
            <div className="p-2 rounded-xl bg-destructive/10"><AlertTriangle className="h-4 w-4 text-destructive" /></div>
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums tracking-tight">{avgRework}%</div>
          <div className="h-1 rounded-full bg-muted overflow-hidden mt-3">
            <div className={cn("h-full rounded-full transition-all duration-700", avgRework > 25 ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.min(avgRework, 100)}%` }} />
          </div>
          <div className="flex items-center justify-between mt-3">
            <p className="text-[10px] text-muted-foreground">{totalReruns} re-execuções</p>
            <Badge variant={avgRework > 25 ? 'destructive' : 'default'} className="text-[9px] h-5 px-1.5">
              {avgRework > 25 ? 'Alto' : 'Controlado'}
            </Badge>
          </div>
        </BentoCard>

        {/* Horas Excedentes */}
        <BentoCard delay={100}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Horas Excedentes</span>
            <div className="p-2 rounded-xl bg-destructive/10"><Clock className="h-4 w-4 text-destructive" /></div>
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums tracking-tight">{formatHoursMinutes(excessHoursMetrics.totalGapHours)}</div>
          <div className="h-1 rounded-full bg-muted overflow-hidden mt-3">
            <div className={cn("h-full rounded-full transition-all duration-700", excessHoursMetrics.excessPercent > 20 ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.min(excessHoursMetrics.excessPercent, 100)}%` }} />
          </div>
          <div className="flex items-center justify-between mt-3">
            <p className="text-[10px] text-muted-foreground">{excessHoursMetrics.excessPercent}% do total logado</p>
            <Badge variant={excessHoursMetrics.excessPercent > 20 ? 'destructive' : 'default'} className="text-[9px] h-5 px-1.5">{excessHoursMetrics.tasksWithExcessCount} tarefas</Badge>
          </div>
        </BentoCard>

        {/* Custo Excedente */}
        <BentoCard delay={120}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Custo Excedente</span>
            <div className="p-2 rounded-xl bg-destructive/10"><DollarSign className="h-4 w-4 text-destructive" /></div>
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums tracking-tight">R$ {costOverpaymentMetrics.totalOverpayment.toLocaleString('pt-BR')}</div>
          <div className="h-1 rounded-full bg-muted overflow-hidden mt-3">
            <div className={cn("h-full rounded-full transition-all duration-700", costOverpaymentMetrics.status === 'attention' ? "bg-destructive" : "bg-primary")} style={{ width: `${Math.min(costOverpaymentMetrics.totalOverpayment / 50, 100)}%` }} />
          </div>
          <div className="flex items-center justify-between mt-3">
            <p className="text-[10px] text-muted-foreground">Custo real vs planejado</p>
            <Badge variant={costOverpaymentMetrics.status === 'attention' ? 'destructive' : 'default'} className="text-[9px] h-5 px-1.5">
              {costOverpaymentMetrics.status === 'attention' ? 'Atenção' : 'Controlado'}
            </Badge>
          </div>
        </BentoCard>

        {/* Saúde do Squad */}
        <BentoCard delay={150}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Saúde do Squad</span>
            <div className="p-2 rounded-xl bg-primary/10"><Activity className="h-4 w-4 text-primary" /></div>
          </div>
          <div className="text-3xl font-extrabold text-foreground tabular-nums tracking-tight">{healthScore}</div>
          <Progress value={healthScore} className="h-1 mt-3" />
          <div className="flex items-center justify-between mt-3">
            <p className="text-[10px] text-muted-foreground">Score composto (0-100)</p>
            <Badge variant={healthVariant as any} className="text-[9px] h-5 px-1.5">{healthLabel}</Badge>
          </div>
        </BentoCard>
      </div>

      {/* ── Discrepância de Custo Card ── */}
      {costDiscrepancy.length > 0 && (
        <BentoCard delay={175}>
          <SectionLabel icon={DollarSign} title="Discrepância de Custo — Planejado vs Real" description="Diferença entre Custo Hora Planejado (salário ÷ carga prevista) e Custo Hora Real (salário ÷ horas apontadas)." />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <div className="rounded-2xl bg-muted/20 p-4 text-center">
              <p className="text-[10px] text-muted-foreground mb-1">Custo/h Planejado (Squad)</p>
              <p className="text-2xl font-bold text-foreground tabular-nums">R$ {squadCostDiscrepancy.plannedCost.toFixed(2)}</p>
            </div>
            <div className="rounded-2xl bg-muted/20 p-4 text-center">
              <p className="text-[10px] text-muted-foreground mb-1">Custo/h Real (Squad)</p>
              <p className="text-2xl font-bold text-foreground tabular-nums">R$ {squadCostDiscrepancy.actualCost.toFixed(2)}</p>
            </div>
            <div className={cn(
              "rounded-2xl p-4 text-center border",
              squadCostDiscrepancy.status === 'idle' ? "bg-destructive/5 border-destructive/20" :
              squadCostDiscrepancy.status === 'burnout' ? "bg-yellow-500/5 border-yellow-500/20" :
              "bg-primary/5 border-primary/20"
            )}>
              <p className="text-[10px] text-muted-foreground mb-1">Discrepância</p>
              <p className={cn(
                "text-2xl font-bold tabular-nums",
                squadCostDiscrepancy.status === 'idle' ? "text-destructive" :
                squadCostDiscrepancy.status === 'burnout' ? "text-yellow-600 dark:text-yellow-400" :
                "text-primary"
              )}>
                {squadCostDiscrepancy.discrepancyPercent > 0 ? '+' : ''}{squadCostDiscrepancy.discrepancyPercent}%
              </p>
              <Badge className={cn("text-[9px] mt-1",
                squadCostDiscrepancy.status === 'idle' ? "bg-destructive/10 text-destructive border-destructive/20" :
                squadCostDiscrepancy.status === 'burnout' ? "bg-yellow-500/10 text-yellow-600 border-yellow-500/20" :
                ""
              )} variant={squadCostDiscrepancy.status === 'balanced' ? 'default' : 'outline'}>
                {squadCostDiscrepancy.status === 'idle' ? '⚠ Horas ociosas' :
                 squadCostDiscrepancy.status === 'burnout' ? '⚠ Risco burnout' :
                 '✓ Equilibrado'}
              </Badge>
            </div>
          </div>

          {/* Per-investor breakdown (sem salário e custo planejado) */}
          <div className="overflow-auto max-h-[220px]">
            <Table>
              <TableHeader>
                <TableRow className="border-border/10">
                  <TableHead className="text-[10px]">Investidor</TableHead>
                  <TableHead className="text-center text-[10px]">Previsto</TableHead>
                  <TableHead className="text-center text-[10px]">Apontado</TableHead>
                  <TableHead className="text-center text-[10px]">C/h Plan.</TableHead>
                  <TableHead className="text-center text-[10px]">C/h Real</TableHead>
                  <TableHead className="text-center text-[10px]">Δ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costDiscrepancy.map(row => (
                  <TableRow key={row.user_id} className="border-border/5">
                    <TableCell className="font-medium text-xs">{row.user_name}</TableCell>
                    <TableCell className="text-center text-xs tabular-nums">{row.planned_period_hours}h</TableCell>
                    <TableCell className="text-center text-xs tabular-nums">{formatHoursMinutes(row.actual_hours)}</TableCell>
                    <TableCell className="text-center text-xs tabular-nums">R$ {row.planned_rate.toFixed(2)}</TableCell>
                    <TableCell className="text-center text-xs tabular-nums">R$ {row.actual_rate.toFixed(2)}</TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant={row.status === 'balanced' ? 'default' : 'outline'}
                        className={cn("text-[9px] font-mono",
                          row.status === 'idle' ? "text-destructive border-destructive/30" :
                          row.status === 'burnout' ? "text-yellow-600 border-yellow-500/30" : ""
                        )}
                      >
                        {row.discrepancy_percent > 0 ? '+' : ''}{row.discrepancy_percent}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </BentoCard>
      )}

      {/* ── ROW 2: Investidor vs Etapa (span-6) + Sazonalidade (span-6) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <BentoCard className="lg:col-span-6" delay={200}>
          <div className="flex items-center justify-between mb-1">
            <SectionLabel icon={BarChart3} title={chartDimension === 'step' ? "Investidor vs. Etapa do Fluxo" : "Investidor vs. Tipo de Tarefa"} description={chartDimension === 'step' ? "Horas segmentadas por etapa do fluxo." : "Horas segmentadas por tipo de tarefa."} />
            <div className="flex items-center gap-0.5 rounded-lg bg-muted/40 p-0.5 shrink-0">
              <button
                onClick={() => setChartDimension('step')}
                className={cn("px-2.5 py-1 text-[10px] font-medium rounded-md transition-all", chartDimension === 'step' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >Etapa</button>
              <button
                onClick={() => setChartDimension('category')}
                className={cn("px-2.5 py-1 text-[10px] font-medium rounded-md transition-all", chartDimension === 'category' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >Tipo</button>
            </div>
          </div>
          {chartDimension === 'step' ? (
            stackedBarData.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">Sem dados para exibir.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={stackedBarData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} />
                  <XAxis dataKey="name" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} />
                  <YAxis tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatHoursMinutes(value)]} />
                  <Legend verticalAlign="bottom" iconType="circle" iconSize={7} wrapperStyle={legendStyle} />
                  {stackedBarKeys.map((key, i) => (
                    <Bar key={key} dataKey={key} stackId="a" fill={getBarColor(key, i)} radius={i === stackedBarKeys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )
          ) : (
            topCategoryBarData.data.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-12">Sem dados para exibir.</p>
            ) : (
              <div>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={topCategoryBarData.data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} />
                    <XAxis dataKey="user_name" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} tickFormatter={(v: string) => v.split(' ')[0]} />
                    <YAxis tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" />
                    <Tooltip contentStyle={tooltipStyle} formatter={(value: number, _name: string, props: any) => [formatHoursMinutes(value), props.payload.top_category]} labelFormatter={(label: string) => label.split(' ')[0]} />
                    <Bar dataKey="hours" radius={[6, 6, 0, 0]}>
                      {topCategoryBarData.data.map((entry, i) => (
                        <Cell key={i} fill={topCategoryBarData.colorMap.get(entry.top_category) || COLORS_ARRAY[0]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-x-3 gap-y-1 justify-center mt-2">
                  {topCategoryBarData.categories.map(cat => (
                    <div key={cat} className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: topCategoryBarData.colorMap.get(cat) }} />
                      <span className="text-[10px] text-muted-foreground">{cat}</span>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </BentoCard>

        <BentoCard className="lg:col-span-6" delay={250}>
          <SectionLabel icon={Activity} title="Sazonalidade de Apontamento" description="Planejado vs. Executado por dia do mês." />
          {seasonalityData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem dados.</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={seasonalityData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} />
                <XAxis dataKey="day" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} />
                <YAxis tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number, name: string) => [formatHoursMinutes(value), name === 'planned' ? 'Planejado' : 'Executado']} />
                <Legend verticalAlign="bottom" iconType="line" iconSize={14} wrapperStyle={legendStyle} formatter={(value: string) => value === 'planned' ? 'Planejado' : 'Executado'} />
                <Line type="monotone" dataKey="planned" stroke="hsl(var(--muted-foreground))" strokeWidth={2} strokeDasharray="6 3" dot={false} />
                <Line type="monotone" dataKey="executed" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 2.5, fill: 'hsl(var(--primary))' }} activeDot={{ r: 5 }} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </BentoCard>
      </div>

      {/* ── ROW 3: Funil de Processo (span-12) ── */}
      <BentoCard className="p-6" delay={300}>
        <SectionLabel icon={BarChart3} title="Funil de Processo — Bottleneck View" description="Análise profunda por etapa do fluxo: desvio de estimativa, tempo de fila, índice de retrabalho. O ofensor principal é destacado automaticamente." />
        {funnelData.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-12">Sem dados.</p>
        ) : (() => {
          // Smart bottleneck: highest bottleneck_score with data
          const stepsWithData = funnelData.filter(s => s.task_count > 0);
          const maxBottleneckScore = Math.max(...stepsWithData.map(s => s.bottleneck_score), 0);
          const maxAvg = Math.max(...funnelData.map(s => s.avg_hours), 0.01);
          // Fallback: if no bottleneck_score data, use max avg_hours
          const offenderStep = maxBottleneckScore > 0
            ? stepsWithData.find(s => s.bottleneck_score === maxBottleneckScore)?.step
            : stepsWithData.find(s => s.avg_hours === maxAvg)?.step;

          return (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {funnelData.map((step, i) => {
                const fillPct = maxAvg > 0 ? (step.avg_hours / maxAvg) * 100 : 0;
                const isOffender = step.step === offenderStep && step.task_count > 0;
                const hasDeviation = step.estimate_deviation_pct > 0;
                const hasRework = step.avg_rework_index > 1;
                const hasQueueData = step.avg_queue_hours > 0 || step.avg_execution_hours > 0;
                const totalPhaseTime = step.avg_queue_hours + step.avg_execution_hours;
                const queuePct = totalPhaseTime > 0 ? (step.avg_queue_hours / totalPhaseTime) * 100 : 0;

                return (
                  <div key={step.step} className={cn(
                    "rounded-2xl p-4 space-y-3 border transition-all duration-300",
                    isOffender
                      ? "bg-destructive/[0.08] border-destructive/20 shadow-[0_0_20px_hsl(var(--destructive)/0.1)]"
                      : "bg-muted/20 border-transparent hover:border-border/20"
                  )}>
                    {/* Header */}
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold",
                        isOffender ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground"
                      )}>
                        {i + 1}
                      </span>
                      <span className="text-xs font-semibold text-foreground">{step.step}</span>
                    </div>

                    {/* Bar */}
                    <div className="h-28 flex items-end">
                      <div className="w-full rounded-xl bg-muted/30 relative overflow-hidden" style={{ height: '100%' }}>
                        {/* Queue portion (lighter) */}
                        {hasQueueData && queuePct > 0 && (
                          <div
                            className="absolute bottom-0 left-0 right-0 rounded-xl bg-muted-foreground/15"
                            style={{ height: `${Math.max(fillPct, 8)}%` }}
                          />
                        )}
                        {/* Execution portion */}
                        <div
                          className={cn(
                            "absolute bottom-0 left-0 right-0 rounded-xl transition-all duration-700",
                            isOffender ? "bg-destructive/60" : "bg-primary/50"
                          )}
                          style={{ height: `${Math.max((fillPct * (100 - queuePct)) / 100, 8)}%` }}
                        />
                      </div>
                    </div>

                    {/* Main metric */}
                    <div className="space-y-1">
                      <div className="text-lg font-bold text-foreground tabular-nums">{formatHoursMinutes(step.avg_hours)}</div>
                      <p className="text-[10px] text-muted-foreground">média · {step.task_count} tarefas</p>
                    </div>

                    {/* Queue vs Execution */}
                    {hasQueueData && (
                      <div className="space-y-1">
                        <p className="text-[9px] uppercase tracking-wider text-muted-foreground/60 font-medium">Fila vs Execução</p>
                        <div className="flex gap-1 h-1.5 rounded-full overflow-hidden bg-muted/30">
                          <div className="bg-muted-foreground/30 rounded-full" style={{ width: `${queuePct}%` }} />
                          <div className="bg-primary/60 rounded-full" style={{ width: `${100 - queuePct}%` }} />
                        </div>
                        <div className="flex justify-between text-[9px] text-muted-foreground">
                          <span>{formatHoursMinutes(step.avg_queue_hours)} fila</span>
                          <span>{formatHoursMinutes(step.avg_execution_hours)} exec</span>
                        </div>
                      </div>
                    )}

                    {/* Estimate Deviation */}
                    {step.total_effort_hours > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] text-muted-foreground">Desvio</span>
                        <span className={cn(
                          "text-[10px] font-bold tabular-nums",
                          hasDeviation ? "text-destructive" : "text-primary"
                        )}>
                          {hasDeviation ? '+' : ''}{step.estimate_deviation_pct}%
                        </span>
                      </div>
                    )}

                    {/* Badges */}
                    <div className="flex flex-wrap gap-1">
                      {isOffender && <Badge variant="destructive" className="text-[8px] px-1.5 py-0">Ofensor Principal</Badge>}
                      {hasRework && (
                        <Badge variant="secondary" className="text-[8px] px-1.5 py-0 gap-0.5">
                          <RotateCcw className="h-2.5 w-2.5" />
                          {step.avg_rework_index.toFixed(1)}x
                        </Badge>
                      )}
                      {step.total_reruns > 0 && !hasRework && (
                        <Badge variant="secondary" className="text-[8px] px-1.5 py-0">{step.total_reruns} refações</Badge>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}
      </BentoCard>

      {/* ── ROW 4: Donut (span-3) + Ritmo Diário (span-3) + Investidores (span-6) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <BentoCard className="lg:col-span-3" delay={350}>
          <SectionLabel icon={Clock} title="Horas por Executor" description="Distribuição de horas logadas por executor." />
          {investorRows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem dados.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={investorRows} layout="vertical" margin={{ top: 5, right: 15, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} horizontal={false} />
                <XAxis type="number" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} />
                <YAxis type="category" dataKey="user_name" tick={{ ...axisTickStyle, fontSize: 9 }} axisLine={axisLineStyle} tickLine={false} width={70} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatHoursMinutes(value), 'Horas']} />
                <Bar dataKey="logged_hours" name="Horas" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </BentoCard>

        <BentoCard className="lg:col-span-3" delay={375}>
          <SectionLabel icon={Users} title="Tarefas por Executor" description="Quantidade de tarefas por executor." />
          {investorRows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem dados.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={investorRows} layout="vertical" margin={{ top: 5, right: 15, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} horizontal={false} />
                <XAxis type="number" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} />
                <YAxis type="category" dataKey="user_name" tick={{ ...axisTickStyle, fontSize: 9 }} axisLine={axisLineStyle} tickLine={false} width={70} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [value, 'Tarefas']} />
                <Bar dataKey="total_tasks" name="Tarefas" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </BentoCard>

        <BentoCard className="lg:col-span-3" delay={400}>
          <SectionLabel icon={Clock} title="Ritmo Diário" description="Horas por faixa de horário." />
          {timeSlotData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem dados.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={timeSlotData} layout="vertical" margin={{ top: 5, right: 15, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} horizontal={false} />
                <XAxis type="number" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" />
                <YAxis type="category" dataKey="slot" tick={{ ...axisTickStyle, fontSize: 10 }} axisLine={axisLineStyle} tickLine={false} width={50} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatHoursMinutes(value), 'Horas']} />
                <Bar dataKey="hours" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} barSize={18} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </BentoCard>

        <BentoCard className="lg:col-span-3" delay={450}>
          <SectionLabel icon={Users} title="Investidores do Squad" description="Carga de horas e tarefas por colaborador." />
          {investorRows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum dado encontrado.</p>
          ) : (
            <div className="overflow-auto max-h-[280px]">
              <Table>
                <TableHeader>
                  <TableRow className="border-border/10">
                    <TableHead className="text-[10px]">Nome</TableHead>
                    <TableHead className="text-[10px]">Função</TableHead>
                    <TableHead className="text-center text-[10px]">Tarefas</TableHead>
                    <TableHead className="text-center text-[10px]">Horas</TableHead>
                    <TableHead className="text-[10px]">Carga</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {investorRows.map(row => (
                    <TableRow key={row.user_id} className="border-border/5">
                      <TableCell className="font-medium text-xs py-2">{row.user_name}</TableCell>
                      <TableCell><Badge variant="outline" className="text-[9px] border-border/20">{row.user_role}</Badge></TableCell>
                      <TableCell className="text-center text-xs">{row.total_tasks}</TableCell>
                      <TableCell className="text-center text-xs">{formatHoursMinutes(row.logged_hours)} / {formatHoursMinutes(row.capacity_hours)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={row.load_percent} className="h-1.5 flex-1" />
                          <span className="text-[10px] font-medium text-muted-foreground w-8 text-right tabular-nums">{row.load_percent}%</span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </BentoCard>
      </div>

      {/* ── ROW 4b: Horas Excedentes + Horas Pendentes por Investidor ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <BentoCard className="lg:col-span-6" delay={460}>
          <SectionLabel icon={AlertTriangle} title="Horas Excedentes por Investidor" description="Investidores que trabalharam mais horas do que a capacidade planejada no período. Critério: total logado > capacidade planejada (horas mensais × proporção do período)." />
          {excessHoursByInvestor.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem excedentes no período.</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(200, excessHoursByInvestor.length * 36)}>
              <BarChart data={excessHoursByInvestor} layout="vertical" margin={{ top: 5, right: 15, left: 5, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} horizontal={false} />
                <XAxis type="number" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" />
                <YAxis type="category" dataKey="user_name" tick={{ ...axisTickStyle, fontSize: 10 }} axisLine={axisLineStyle} tickLine={false} width={90} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatHoursMinutes(value), 'Excedente']} />
                <Bar dataKey="hours" name="Horas Excedentes" fill="hsl(0, 65%, 55%)" radius={[0, 6, 6, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </BentoCard>

        <BentoCard className="lg:col-span-6" delay={480}>
          <SectionLabel icon={Clock} title="Horas Pendentes por Investidor" description="Investidores que trabalharam menos horas do que a capacidade planejada no período. Critério: total logado < capacidade planejada. Mutuamente exclusivo com Horas Excedentes." />
          {pendingHoursByInvestor.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem horas pendentes.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={Math.max(200, pendingHoursByInvestor.length * 36)}>
                <BarChart data={pendingHoursByInvestor} layout="vertical" margin={{ top: 5, right: 15, left: 5, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} horizontal={false} />
                  <XAxis type="number" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" />
                  <YAxis type="category" dataKey="user_name" tick={{ ...axisTickStyle, fontSize: 10 }} axisLine={axisLineStyle} tickLine={false} width={90} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number) => [formatHoursMinutes(value), 'Pendente']} />
                  <Bar dataKey="hours" name="Horas Pendentes" fill="hsl(220, 55%, 55%)" radius={[0, 6, 6, 0]} barSize={14} />
                </BarChart>
              </ResponsiveContainer>

            </>
          )}
        </BentoCard>
      </div>

      {/* ── ROW 5: Gap Heatmap (span-12) ── */}
      <div className="animate-fade-up" style={{ animationDelay: '500ms', animationFillMode: 'both' }}>
        <GapHeatmap gapGrid={costView === 'planned' ? gapGrid : gapGridReal} gapHourlyGrid={gapHourlyGrid} top5LeastHours={costView === 'planned' ? top5LeastHours : top5LeastHoursReal} costPerHour={COST_PER_HOUR} />
      </div>

      {/* ── ROW 6: Gargalos (span-8) + IA Insights (span-4) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <BentoCard className="lg:col-span-8" delay={550}>
          <SectionLabel icon={AlertTriangle} title="Detalhamento de Gargalos" description="Top 10 tarefas que mais consumiram horas acima do estimado." />
          {bottleneckRows.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhuma tarefa com desvio positivo encontrada.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border/10">
                  <TableHead className="text-[10px]">Tarefa</TableHead>
                  <TableHead className="text-[10px]">Responsável</TableHead>
                  <TableHead className="text-center text-[10px]">Estimado</TableHead>
                  <TableHead className="text-center text-[10px]">Real</TableHead>
                  <TableHead className="text-center text-[10px]">Tempo Extra</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bottleneckRows.map(row => (
                  <TableRow key={row.task_id} className="border-border/5">
                    <TableCell className="font-medium text-xs">{row.task_name}</TableCell>
                    <TableCell className="text-xs">{row.user_name}</TableCell>
                    <TableCell className="text-center text-xs">{formatHoursMinutes(row.estimated_hours)}</TableCell>
                    <TableCell className="text-center text-xs">{formatHoursMinutes(row.logged_hours)}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant={row.deviation_percent > 20 ? 'destructive' : 'secondary'} className="text-[9px] font-mono">+{row.deviation_percent}%</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </BentoCard>

        {/* IA Insights */}
        <BentoCard className="lg:col-span-4 bg-primary/[0.02]" delay={600}>
          <SectionLabel icon={Brain} title="Recomendações da IA" description="Insights acionáveis do período." />
          <div className="space-y-2.5">
            {(costView === 'planned' ? aiInsightPlanned : aiInsightReal).map((item, i) => {
              const IconComp = item.icon === 'AlertTriangle' ? AlertTriangle
                : item.icon === 'TrendingUp' ? TrendingUp
                : item.icon === 'DollarSign' ? DollarSign
                : Search;
              const isWarning = item.type === 'warning' || item.type === 'cost' || item.type === 'bottleneck';
              return (
                <div
                  key={i}
                  className={cn(
                    'rounded-xl border p-3 flex items-start gap-3 transition-all duration-200 hover:shadow-sm group',
                    isWarning
                      ? 'bg-destructive/[0.03] border-destructive/10 hover:border-destructive/20'
                      : 'bg-card/30 border-border/10 hover:border-primary/20'
                  )}
                >
                  <div className={cn(
                    'p-2 rounded-lg flex-shrink-0',
                    isWarning ? 'bg-destructive/10' : 'bg-primary/10'
                  )}>
                    <IconComp className={cn('h-3.5 w-3.5', isWarning ? 'text-destructive' : 'text-primary')} />
                  </div>
                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h4 className="text-xs font-semibold text-foreground leading-snug">{item.title}</h4>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </BentoCard>
      </div>

      {/* ── ROW 7: Scatter (span-6) + Custo Ineficiência (span-6) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <BentoCard className="lg:col-span-6" delay={650}>
          <SectionLabel icon={Target} title="Velocidade vs. Qualidade" description="X: Média horas/tarefa · Y: % Retrabalho. Ideal: canto inferior esquerdo." />
          {scatterData.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">Sem dados.</p>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={280}>
                <ScatterChart margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.2} />
                  <XAxis type="number" dataKey="avg_hours_per_task" name="Média h/tarefa" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="h" label={{ value: 'Média h/tarefa', position: 'insideBottom', offset: -5, style: { fontSize: 10, fill: 'hsl(var(--muted-foreground))' } }} />
                  <YAxis type="number" dataKey="rework_percent" name="% Retrabalho" tick={axisTickStyle} axisLine={axisLineStyle} tickLine={false} unit="%" label={{ value: '% Retrabalho', angle: -90, position: 'insideLeft', offset: 10, style: { fontSize: 10, fill: 'hsl(var(--muted-foreground))' } }} />
                  <ZAxis range={[80, 200]} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value: number, name: string) => [name === 'avg_hours_per_task' ? formatHoursMinutes(value) : `${value}%`, name === 'avg_hours_per_task' ? 'Média h/tarefa' : '% Retrabalho']} labelFormatter={() => ''} />
                  <Scatter data={scatterData} fill="hsl(var(--primary))" shape="circle" name="Investidores">
                    {scatterData.map((entry, i) => (
                      <Cell key={i} fill={entry.rework_percent > 30 ? 'hsl(var(--destructive))' : 'hsl(var(--primary))'} />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
              {scatterData.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border/10">
                  {scatterData.map((d, i) => (
                    <Badge key={i} variant={d.rework_percent > 30 ? 'destructive' : 'outline'} className="text-[9px] border-border/20">
                      {d.user_name}: {formatHoursMinutes(d.avg_hours_per_task)} · {d.rework_percent}%
                    </Badge>
                  ))}
                </div>
              )}
            </>
          )}
        </BentoCard>

        <BentoCard className="lg:col-span-6" delay={700}>
          <div className="flex items-center justify-between mb-1">
            <SectionLabel icon={DollarSign} title="Top Custo de Ineficiência" description={`5 tarefas com maior GAP (Real - Estimado) × custo ${costView === 'planned' ? 'planejado' : 'real'}.`} />
            <div className="flex items-center gap-0.5 rounded-lg bg-muted/40 p-0.5 shrink-0">
              <button
                onClick={() => setCostView('planned')}
                className={cn("px-2.5 py-1 text-[10px] font-medium rounded-md transition-all", costView === 'planned' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >Planejado</button>
              <button
                onClick={() => setCostView('real')}
                className={cn("px-2.5 py-1 text-[10px] font-medium rounded-md transition-all", costView === 'real' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
              >Real</button>
            </div>
          </div>
          {costInefficiency.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhuma ineficiência detectada.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-border/10">
                  <TableHead className="text-[10px]">Tarefa</TableHead>
                  <TableHead className="text-[10px]">Investidor</TableHead>
                  <TableHead className="text-center text-[10px]">Gap</TableHead>
                  <TableHead className="text-right text-[10px]">Custo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costInefficiency.map((row, i) => (
                  <TableRow key={i} className="border-border/5">
                    <TableCell className="font-medium text-xs">{row.task_name}</TableCell>
                    <TableCell className="text-xs">{row.user_name}</TableCell>
                    <TableCell className="text-center">
                      <Badge variant="destructive" className="text-[9px] font-mono">+{row.gap_hours.toFixed(2)}h</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-destructive">
                      R$ {row.cost.toLocaleString('pt-BR')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </BentoCard>
      </div>
    </div>
  );
}
