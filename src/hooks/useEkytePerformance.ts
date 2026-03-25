import { useState, useMemo, useEffect } from 'react';
import type {
  EkyteTaskData, InvestorRow, TaskMix, BottleneckRow,
  CategoryHours, InvestorCategoryRow,
  SeasonalityPoint, TimeSlotData, GapGridCell,
  ScatterPoint, FunnelStep, CostInefficiencyRow,
  WorkflowStepHours, InvestorWorkflowRow,
} from '@/types/ekyte';

// ══════════════════════════════════════════
// Mock data — used as fallback when no API data is available
// ══════════════════════════════════════════


const CAPACITY_PER_USER = 40;
const DAILY_CAPACITY = 8;
const DEFAULT_COST_PER_HOUR = 75;
const WORKFLOW_STEPS_ORDER = ['Briefing', 'Criação', 'Revisão', 'Ajustes', 'Aprovação'] as const;

const TIME_SLOTS = ['08h-10h', '10h-12h', '12h-14h', '14h-16h', '16h-18h', '18h+'];

const HOURLY_SLOTS = ['08h', '09h', '10h', '11h', '12h', '13h', '14h', '15h', '16h', '17h', '18h+'];

function getTimeSlot(time: string | undefined): string {
  if (!time) return '14h-16h';
  const hour = parseInt(time.split(':')[0], 10);
  if (hour < 10) return '08h-10h';
  if (hour < 12) return '10h-12h';
  if (hour < 14) return '12h-14h';
  if (hour < 16) return '14h-16h';
  if (hour < 18) return '16h-18h';
  return '18h+';
}

function getHourlySlot(time: string | undefined): string {
  if (!time) return '14h';
  const hour = parseInt(time.split(':')[0], 10);
  if (hour < 8) return '08h';
  if (hour >= 18) return '18h+';
  return `${String(hour).padStart(2, '0')}h`;
}

function normalizeWorkflowStepForFunnel(step?: string | null): string | null {
  const value = (step || '').toLowerCase();
  if (!value) return null;

  if (value.includes('briefing') || value.includes('reunião') || value.includes('planejamento') || value.includes('validação')) {
    return 'Briefing';
  }

  if (
    value.includes('cria') ||
    value.includes('criativo') ||
    value.includes('copy') ||
    value.includes('conteúdo') ||
    value.includes('conteudo') ||
    value.includes('execução') ||
    value.includes('execucao') ||
    value.includes('construção') ||
    value.includes('construcao')
  ) {
    return 'Criação';
  }

  if (value.includes('revis')) {
    return 'Revisão';
  }

  if (
    value.includes('ajuste') ||
    value.includes('refação') ||
    value.includes('refacao') ||
    value.includes('otimização') ||
    value.includes('otimizacao') ||
    value.includes('acomp.') ||
    value.includes('acomp ') ||
    value.includes('acompanh') ||
    value.includes('config.') ||
    value.includes('config ')
  ) {
    return 'Ajustes';
  }

  if (value.includes('aprova') || value.includes('veiculação') || value.includes('veiculacao')) {
    return 'Aprovação';
  }

  return null;
}

const EXCLUDED_USERS = [
  'Otávio Henrique',
  'Bruno Moreira',
  'Mateus Moreira',
  'Vinicius Nunes',
  'Vinicius Caetano',
];

export interface EkyteUserFinancial {
  ekyte_id: string;
  monthly_salary: number;
  planned_monthly_hours: number;
  is_active: boolean;
}

export interface CostDiscrepancyData {
  user_name: string;
  user_id: string;
  monthly_salary: number;
  planned_monthly_hours: number;
  planned_period_hours: number;
  actual_hours: number;
  planned_rate: number;
  actual_rate: number;
  discrepancy_percent: number;
  status: 'idle' | 'burnout' | 'balanced';
}

// Count business days (Mon-Fri) between two ISO date strings
function countBusinessDays(start: string, end: string): number {
  let count = 0;
  const d = new Date(start + 'T12:00:00');
  const endDate = new Date(end + 'T12:00:00');
  while (d <= endDate) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) count++;
    d.setDate(d.getDate() + 1);
  }
  return Math.max(count, 1);
}

const BUSINESS_DAYS_MONTH = 22;

export function useEkytePerformance(externalData?: EkyteTaskData[], ekyteUsers?: EkyteUserFinancial[], dateStart?: string, dateEnd?: string) {
  const [squadFilter, setSquadFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  const [investorFilter, setInvestorFilter] = useState('all');

  // Build financial lookup from local ekyte_users table
  const userFinancialMap = useMemo(() => {
    const map = new Map<string, { monthly_salary: number; planned_monthly_hours: number }>();
    if (ekyteUsers) {
      ekyteUsers.forEach(u => {
        if (u.monthly_salary > 0) {
          map.set(u.ekyte_id, { monthly_salary: u.monthly_salary, planned_monthly_hours: u.planned_monthly_hours || 160 });
        }
      });
    }
    return map;
  }, [ekyteUsers]);

  // Compute planned hourly rate per user
  const userPlannedRateMap = useMemo(() => {
    const map = new Map<string, number>();
    userFinancialMap.forEach((fin, ekyteId) => {
      if (fin.planned_monthly_hours > 0) {
        map.set(ekyteId, fin.monthly_salary / fin.planned_monthly_hours);
      }
    });
    return map;
  }, [userFinancialMap]);

  // Use external (API) data when available — exclude coordinators
  const rawData = useMemo(() =>
    (externalData && externalData.length > 0 ? externalData : [])
      .filter(d => !EXCLUDED_USERS.includes(d.user_name)),
    [externalData]
  );
  const isUsingMockData = !externalData || externalData.length === 0;

  const squads = useMemo(() => {
    const ids = [...new Set(rawData.map(d => d.squad_id))];
    return ids.map(id => ({ id, name: id }));
  }, [rawData]);

  const roles = useMemo(() => {
    const base = squadFilter !== 'all' ? rawData.filter(d => d.squad_id === squadFilter) : rawData;
    return [...new Set(base.map(d => d.user_role))].sort();
  }, [rawData, squadFilter]);

  const investors = useMemo(() => {
    let base = rawData;
    if (squadFilter !== 'all') base = base.filter(d => d.squad_id === squadFilter);
    if (roleFilter !== 'all') base = base.filter(d => d.user_role === roleFilter);
    const map = new Map<string, string>();
    base.forEach(d => { if (d.user_id && d.user_name) map.set(d.user_id, d.user_name); });
    return [...map.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [rawData, squadFilter, roleFilter]);

  // Reset investorFilter when role/squad changes and the selected investor is no longer available
  useEffect(() => {
    if (investorFilter !== 'all' && !investors.some(i => i.id === investorFilter)) {
      setInvestorFilter('all');
    }
  }, [investors, investorFilter]);

  // Reset roleFilter when squad changes and the selected role is no longer available
  useEffect(() => {
    if (roleFilter !== 'all' && !roles.includes(roleFilter)) {
      setRoleFilter('all');
    }
  }, [roles, roleFilter]);

  const filteredData = useMemo(() => {
    let data = rawData;
    if (squadFilter !== 'all') data = data.filter(d => d.squad_id === squadFilter);
    if (roleFilter !== 'all') data = data.filter(d => d.user_role === roleFilter);
    if (investorFilter !== 'all') data = data.filter(d => d.user_id === investorFilter);
    return data;
  }, [rawData, squadFilter, roleFilter, investorFilter]);

  const uniqueUsers = useMemo(() => new Set(filteredData.map(d => d.user_id)).size, [filteredData]);
  const totalLoggedHours = useMemo(() => Math.round(filteredData.reduce((s, d) => s + d.logged_hours, 0) * 100) / 100, [filteredData]);
  const capacityHours = uniqueUsers * CAPACITY_PER_USER;

  const estimationEfficiency = useMemo(() => {
    const totalEstimated = filteredData.reduce((s, d) => s + d.estimated_hours, 0);
    const totalLogged = filteredData.reduce((s, d) => s + d.logged_hours, 0);
    if (totalEstimated === 0) return 0;
    return Math.round((totalLogged / totalEstimated) * 100);
  }, [filteredData]);

  const taskMix: TaskMix = useMemo(() => {
    const mix: TaskMix = { em_execucao: 0, pausado: 0, concluido: 0 };
    filteredData.forEach(d => { mix[d.task_status]++; });
    return mix;
  }, [filteredData]);

  const gapDays = useMemo(() => {
    const userDates = new Map<string, Set<string>>();
    filteredData.forEach(d => {
      if (!userDates.has(d.user_id)) userDates.set(d.user_id, new Set());
      if (d.logged_hours > 0) userDates.get(d.user_id)!.add(d.date);
    });
    const allDates = [...new Set(filteredData.map(d => d.date))];
    let gaps = 0;
    userDates.forEach((dates) => {
      allDates.forEach(date => { if (!dates.has(date)) gaps++; });
    });
    return gaps;
  }, [filteredData]);

  const investorRows: InvestorRow[] = useMemo(() => {
    const map = new Map<string, InvestorRow>();
    filteredData.forEach(d => {
      if (!map.has(d.user_id)) {
        map.set(d.user_id, { user_id: d.user_id, user_name: d.user_name, user_role: d.user_role, total_tasks: 0, logged_hours: 0, capacity_hours: CAPACITY_PER_USER, load_percent: 0 });
      }
      const row = map.get(d.user_id)!;
      row.total_tasks++;
      row.logged_hours += d.logged_hours;
    });
    map.forEach(row => {
      row.logged_hours = Math.round(row.logged_hours * 100) / 100;
      row.load_percent = row.capacity_hours > 0 ? Math.round((row.logged_hours / row.capacity_hours) * 100) : 0;
    });
    return [...map.values()].sort((a, b) => b.load_percent - a.load_percent);
  }, [filteredData]);

  // ══════════════════════════════════════════
  // Cost Discrepancy: Planned vs Real hourly cost
  // ══════════════════════════════════════════

  const costDiscrepancy: CostDiscrepancyData[] = useMemo(() => {
    const userHoursMap = new Map<string, number>();
    filteredData.forEach(d => {
      userHoursMap.set(d.user_id, (userHoursMap.get(d.user_id) || 0) + d.logged_hours);
    });

    const results: CostDiscrepancyData[] = [];
    const userNames = new Map<string, string>();
    filteredData.forEach(d => userNames.set(d.user_id, d.user_name));

    const businessDays = (dateStart && dateEnd) ? countBusinessDays(dateStart, dateEnd) : BUSINESS_DAYS_MONTH;
    const periodProportion = businessDays / BUSINESS_DAYS_MONTH;

    userHoursMap.forEach((actualHours, userId) => {
      const fin = userFinancialMap.get(userId);
      if (!fin || fin.monthly_salary <= 0) return;

      // Normalize planned hours to the selected period scale
      const plannedPeriodHours = fin.planned_monthly_hours * periodProportion;
      const plannedRate = fin.planned_monthly_hours > 0 ? fin.monthly_salary / fin.planned_monthly_hours : 0;

      // Actual rate: salary proportional to period / actual hours worked
      const salaryForPeriod = fin.monthly_salary * periodProportion;
      const actualRate = actualHours > 0 ? salaryForPeriod / actualHours : 0;

      // Discrepancy based on COST perspective (positive = actual cost higher than planned = idle)
      const discrepancyPercent = plannedRate > 0 ? Math.round(((actualRate - plannedRate) / plannedRate) * 100) : 0;

      let status: 'idle' | 'burnout' | 'balanced' = 'balanced';
      if (discrepancyPercent > 10) status = 'idle';
      else if (discrepancyPercent < -10) status = 'burnout';

      results.push({
        user_name: userNames.get(userId) || userId,
        user_id: userId,
        monthly_salary: fin.monthly_salary,
        planned_monthly_hours: fin.planned_monthly_hours,
        planned_period_hours: Math.round(plannedPeriodHours * 100) / 100,
        actual_hours: Math.round(actualHours * 100) / 100,
        planned_rate: Math.round(plannedRate * 100) / 100,
        actual_rate: Math.round(actualRate * 100) / 100,
        discrepancy_percent: discrepancyPercent,
        status,
      });
    });

    return results.sort((a, b) => Math.abs(b.discrepancy_percent) - Math.abs(a.discrepancy_percent));
  }, [filteredData, userFinancialMap, dateStart, dateEnd]);

  // Squad-level aggregated cost discrepancy
  const squadCostDiscrepancy = useMemo(() => {
    if (costDiscrepancy.length === 0) return { plannedCost: 0, actualCost: 0, discrepancyPercent: 0, status: 'balanced' as const };
    const totalSalary = costDiscrepancy.reduce((s, d) => s + d.monthly_salary, 0);
    const totalPlannedPeriodHours = costDiscrepancy.reduce((s, d) => s + d.planned_period_hours, 0);
    const totalActualHours = costDiscrepancy.reduce((s, d) => s + d.actual_hours, 0);
    const businessDays = (dateStart && dateEnd) ? countBusinessDays(dateStart, dateEnd) : BUSINESS_DAYS_MONTH;
    const periodProportion = businessDays / BUSINESS_DAYS_MONTH;
    const totalSalaryForPeriod = totalSalary * periodProportion;
    const avgPlannedRate = totalPlannedPeriodHours > 0 ? totalSalaryForPeriod / totalPlannedPeriodHours : 0;
    const avgActualRate = totalActualHours > 0 ? totalSalaryForPeriod / totalActualHours : 0;
    // Discrepancy based on COST perspective (positive = actual cost higher = idle)
    const disc = avgPlannedRate > 0 ? Math.round(((avgActualRate - avgPlannedRate) / avgPlannedRate) * 100) : 0;
    let status: 'idle' | 'burnout' | 'balanced' = 'balanced';
    if (disc > 10) status = 'idle';
    else if (disc < -10) status = 'burnout';
    return { plannedCost: Math.round(avgPlannedRate * 100) / 100, actualCost: Math.round(avgActualRate * 100) / 100, discrepancyPercent: disc, status };
  }, [costDiscrepancy, dateStart, dateEnd]);

  // ══════════════════════════════════════════
  // Part 2: Time Allocation by Workflow Step
  // ══════════════════════════════════════════

  const workflowStepHours: WorkflowStepHours[] = useMemo(() => {
    const map = new Map<string, number>();
    filteredData.forEach(d => { map.set(d.workflow_step, (map.get(d.workflow_step) || 0) + d.logged_hours); });
    return WORKFLOW_STEPS_ORDER
      .filter(step => map.has(step))
      .map(step => ({ step, hours: Math.round(map.get(step)! * 100) / 100 }));
  }, [filteredData]);

  const allWorkflowSteps = useMemo(() => {
    const steps = [...new Set(filteredData.map(d => d.workflow_step))];
    return WORKFLOW_STEPS_ORDER.filter(s => steps.includes(s));
  }, [filteredData]);

  const investorWorkflowRows: InvestorWorkflowRow[] = useMemo(() => {
    const map = new Map<string, InvestorWorkflowRow>();
    filteredData.forEach(d => {
      if (!map.has(d.user_id)) map.set(d.user_id, { user_name: d.user_name, steps: {} });
      const row = map.get(d.user_id)!;
      row.steps[d.workflow_step] = (row.steps[d.workflow_step] || 0) + d.logged_hours;
    });
    for (const row of map.values()) {
      for (const step of Object.keys(row.steps)) {
        row.steps[step] = Math.round(row.steps[step] * 100) / 100;
      }
    }
    return [...map.values()].sort((a, b) => a.user_name.localeCompare(b.user_name));
  }, [filteredData]);

  const categoryHours: CategoryHours[] = useMemo(() => {
    const map = new Map<string, number>();
    filteredData.forEach(d => { map.set(d.task_category, (map.get(d.task_category) || 0) + d.logged_hours); });
    return [...map.entries()].map(([category, hours]) => ({ category, hours: Math.round(hours * 100) / 100 })).sort((a, b) => b.hours - a.hours);
  }, [filteredData]);

  const allCategories = useMemo(() => [...new Set(filteredData.map(d => d.task_category))].sort(), [filteredData]);

  const investorCategoryRows: InvestorCategoryRow[] = useMemo(() => {
    const map = new Map<string, InvestorCategoryRow>();
    filteredData.forEach(d => {
      if (!map.has(d.user_id)) map.set(d.user_id, { user_name: d.user_name, categories: {} });
      const row = map.get(d.user_id)!;
      row.categories[d.task_category] = (row.categories[d.task_category] || 0) + d.logged_hours;
    });
    return [...map.values()].sort((a, b) => a.user_name.localeCompare(b.user_name));
  }, [filteredData]);

  const investorTopCategory: { user_name: string; top_category: string; hours: number }[] = useMemo(() => {
    return investorCategoryRows.map(row => {
      let topCat = '';
      let topHours = 0;
      for (const [cat, hrs] of Object.entries(row.categories)) {
        if (hrs > topHours) { topCat = cat; topHours = hrs; }
      }
      return { user_name: row.user_name, top_category: topCat, hours: Math.round(topHours * 100) / 100 };
    }).sort((a, b) => b.hours - a.hours);
  }, [investorCategoryRows]);

  const bottleneckRows: BottleneckRow[] = useMemo(() => {
    return filteredData
      .filter(d => d.estimated_hours > 0 && d.logged_hours > 0)
      .map(d => ({ task_id: d.task_id, task_name: d.task_name, user_name: d.user_name, estimated_hours: d.estimated_hours, logged_hours: d.logged_hours, deviation_percent: Math.round(((d.logged_hours - d.estimated_hours) / d.estimated_hours) * 100) }))
      .filter(r => r.deviation_percent > 0)
      .sort((a, b) => b.deviation_percent - a.deviation_percent)
      .slice(0, 10);
  }, [filteredData]);

  // ══════════════════════════════════════════
  // Part 3: Workload & Logs
  // ══════════════════════════════════════════

  const seasonalityData: SeasonalityPoint[] = useMemo(() => {
    const allDates = [...new Set(filteredData.map(d => d.date))].sort();
    return allDates.map(date => {
      const dayTasks = filteredData.filter(d => d.date === date);
      const dayHours = dayTasks.reduce((s, d) => s + d.logged_hours, 0);
      const userGoals = new Map<string, number>();
      dayTasks.forEach(d => { if (!userGoals.has(d.user_id)) userGoals.set(d.user_id, d.daily_goal); });
      const dailyPlanned = userGoals.size > 0 ? [...userGoals.values()].reduce((s, g) => s + g, 0) : uniqueUsers * DAILY_CAPACITY;
      const dayNum = date.split('-')[2];
      return { day: dayNum, planned: Math.round(dailyPlanned * 100) / 100, executed: Math.round(dayHours * 100) / 100 };
    });
  }, [filteredData, uniqueUsers]);

  const timeSlotData: TimeSlotData[] = useMemo(() => {
    const map = new Map<string, number>();
    TIME_SLOTS.forEach(s => map.set(s, 0));
    filteredData.forEach(d => {
      if (d.logged_hours > 0) {
        const slot = getTimeSlot(d.log_time);
        map.set(slot, (map.get(slot) || 0) + d.logged_hours);
      }
    });
    return TIME_SLOTS.map(slot => ({ slot, hours: Math.round((map.get(slot) || 0) * 100) / 100 }));
  }, [filteredData]);

  const gapGrid: GapGridCell[] = useMemo(() => {
    const allDates = [...new Set(filteredData.map(d => d.date))].sort();
    const userIds = [...new Set(filteredData.map(d => d.user_id))];
    const userMeta = new Map<string, { name: string; email: string; dailyGoal: number; role: string }>();
    filteredData.forEach(d => {
      if (!userMeta.has(d.user_id)) userMeta.set(d.user_id, { name: d.user_name, email: d.user_email, dailyGoal: d.daily_goal, role: d.user_role });
    });

    return userIds.map(uid => {
      const meta = userMeta.get(uid)!;
      let totalWeekHours = 0;
      let totalWeekGoal = 0;
      const days = allDates.map(date => {
        const dayTasks = filteredData.filter(d => d.user_id === uid && d.date === date);
        const dayHours = dayTasks.reduce((s, d) => s + d.logged_hours, 0);
        const dayEstimated = dayTasks.reduce((s, d) => s + d.estimated_hours, 0);
        totalWeekHours += dayHours;
        totalWeekGoal += meta.dailyGoal;
        let level: 'green' | 'yellow' | 'red' | 'gray';
        if (dayHours === 0) level = 'gray';
        else if (dayHours < meta.dailyGoal * 0.5) level = 'red';
        else if (dayHours < meta.dailyGoal) level = 'yellow';
        else level = 'green';

        const tasks = dayTasks.map(d => ({
          task_name: d.task_name,
          logged_hours: d.logged_hours,
          estimated_hours: d.estimated_hours,
        }));
        const gapHours = Math.max(0, dayHours - dayEstimated);
        const userRate = userPlannedRateMap.get(uid) || DEFAULT_COST_PER_HOUR;
        const costInefficiency = Math.round(gapHours * userRate * 100) / 100;

        return { date, hours: Math.round(dayHours * 100) / 100, goal: meta.dailyGoal, level, tasks, costInefficiency };
      });
      return { user_id: uid, user_name: meta.name, user_email: meta.email, user_role: meta.role, days, totalWeekHours: Math.round(totalWeekHours * 100) / 100, totalWeekGoal };
    }).sort((a, b) => a.totalWeekHours - b.totalWeekHours);
  }, [filteredData, userPlannedRateMap]);

  const top5LeastHours = useMemo(() => {
    return [...gapGrid].sort((a, b) => a.totalWeekHours - b.totalWeekHours).slice(0, 5);
  }, [gapGrid]);

  const gapHourlyGrid = useMemo(() => {
    const userIds = [...new Set(filteredData.map(d => d.user_id))];
    const userMeta = new Map<string, { name: string; email: string; dailyGoal: number; role: string }>();
    filteredData.forEach(d => {
      if (!userMeta.has(d.user_id)) userMeta.set(d.user_id, { name: d.user_name, email: d.user_email, dailyGoal: d.daily_goal, role: d.user_role });
    });

    // Count total distinct days in the period for each user
    const userDaysMap = new Map<string, Set<string>>();
    filteredData.forEach(d => {
      if (!userDaysMap.has(d.user_id)) userDaysMap.set(d.user_id, new Set());
      userDaysMap.get(d.user_id)!.add(d.date);
    });

    return userIds.map(uid => {
      const meta = userMeta.get(uid)!;
      const totalDays = userDaysMap.get(uid)?.size ?? 0;
      const slots = HOURLY_SLOTS.map(slot => {
        const slotTasks = filteredData.filter(d => d.user_id === uid && getHourlySlot(d.log_time) === slot);
        const slotHours = Math.round(slotTasks.reduce((s, d) => s + d.logged_hours, 0) * 100) / 100;
        const tasks = slotTasks.map(d => ({ task_name: d.task_name, logged_hours: d.logged_hours, estimated_hours: d.estimated_hours }));
        // Count distinct days with entries in this slot
        const daysWithEntry = new Set(slotTasks.map(d => d.date)).size;
        return { slot, hours: slotHours, tasks, daysWithEntry };
      });
      const totalHours = Math.round(slots.reduce((s, sl) => s + sl.hours, 0) * 100) / 100;
      return {
        user_id: uid,
        user_name: meta.name,
        user_email: meta.email,
        user_role: meta.role,
        dailyGoal: meta.dailyGoal,
        slots,
        totalHours,
        totalDays,
      };
    }).sort((a, b) => a.user_name.localeCompare(b.user_name));
  }, [filteredData]);

  // ══════════════════════════════════════════
  // Part 4: Diagnostics & Financial Health
  // ══════════════════════════════════════════

  const scatterData: ScatterPoint[] = useMemo(() => {
    const userMap = new Map<string, { tasks: number; totalHours: number; reworkTasks: number; totalReruns: number }>();
    filteredData.forEach(d => {
      if (!userMap.has(d.user_id)) userMap.set(d.user_id, { tasks: 0, totalHours: 0, reworkTasks: 0, totalReruns: 0 });
      const u = userMap.get(d.user_id)!;
      u.tasks++;
      u.totalHours += d.logged_hours;
      if (d.step_executions > 1) {
        u.reworkTasks++;
        u.totalReruns += d.step_executions - 1;
      }
    });
    const nameMap = new Map<string, string>();
    filteredData.forEach(d => nameMap.set(d.user_id, d.user_name));
    return [...userMap.entries()].map(([uid, u]) => ({
      user_name: nameMap.get(uid) || uid,
      avg_hours_per_task: u.tasks > 0 ? Math.round((u.totalHours / u.tasks) * 10) / 10 : 0,
      rework_percent: u.tasks > 0 ? Math.round((u.reworkTasks / u.tasks) * 100) : 0,
      total_step_reruns: u.totalReruns,
    }));
  }, [filteredData]);

  const funnelData: FunnelStep[] = useMemo(() => {
    const acc = new Map<string, {
      hours: number; count: number; reruns: number;
      totalQueueHours: number; totalExecHours: number;
      totalEffortMinutes: number; totalActualMinutes: number;
      taskStepExecutions: Map<string, number>; // task_id → max step_executions
      hasPhaseData: boolean;
    }>();
    WORKFLOW_STEPS_ORDER.forEach(s => acc.set(s, {
      hours: 0, count: 0, reruns: 0,
      totalQueueHours: 0, totalExecHours: 0,
      totalEffortMinutes: 0, totalActualMinutes: 0,
      taskStepExecutions: new Map(),
      hasPhaseData: false,
    }));

    filteredData.forEach(d => {
      const normalizedStep = normalizeWorkflowStepForFunnel(d.workflow_step);
      if (!normalizedStep) return;

      const s = acc.get(normalizedStep);
      if (!s) return;
      s.hours += d.logged_hours;
      s.count++;
      if (d.step_executions > 1) s.reruns += d.step_executions - 1;

      const prev = s.taskStepExecutions.get(d.task_id) || 0;
      if (d.step_executions > prev) s.taskStepExecutions.set(d.task_id, d.step_executions);

      if (d.phase_actual_minutes != null) {
        s.hasPhaseData = true;
        const actualHours = d.phase_actual_minutes / 60;
        s.totalActualMinutes += d.phase_actual_minutes;

        if (d.phase_start_date && d.phase_end_date) {
          const start = new Date(d.phase_start_date).getTime();
          const end = new Date(d.phase_end_date).getTime();
          if (!isNaN(start) && !isNaN(end) && end > start) {
            const totalPhaseHours = (end - start) / (1000 * 60 * 60);
            const queueHours = Math.max(0, totalPhaseHours - actualHours);
            s.totalQueueHours += queueHours;
            s.totalExecHours += actualHours;
          }
        }
      }

      if (d.phase_effort_minutes != null) {
        s.totalEffortMinutes += d.phase_effort_minutes;
      }
    });

    return WORKFLOW_STEPS_ORDER.map(step => {
      const s = acc.get(step)!;
      const avgHours = s.count > 0 ? Math.round((s.hours / s.count) * 10) / 10 : 0;
      const taskCount = s.taskStepExecutions.size || s.count;

      // Rework index: average step_executions across unique tasks
      let avgReworkIndex = 0;
      if (s.taskStepExecutions.size > 0) {
        const totalExecs = Array.from(s.taskStepExecutions.values()).reduce((a, b) => a + b, 0);
        avgReworkIndex = Math.round((totalExecs / s.taskStepExecutions.size) * 10) / 10;
      }

      // Estimate deviation: (actual - effort) / effort * 100
      const totalEffortHours = Math.round((s.totalEffortMinutes / 60) * 100) / 100;
      const totalActualHours = Math.round((s.totalActualMinutes / 60) * 100) / 100;
      let estimateDeviationPct = 0;
      if (s.totalEffortMinutes > 0) {
        estimateDeviationPct = Math.round(((s.totalActualMinutes - s.totalEffortMinutes) / s.totalEffortMinutes) * 100);
      }

      // Queue vs execution averages
      const avgQueueHours = s.count > 0 ? Math.round((s.totalQueueHours / s.count) * 10) / 10 : 0;
      const avgExecHours = s.count > 0 ? Math.round((s.totalExecHours / s.count) * 10) / 10 : 0;

      // Bottleneck score: weighted combination of deviation + queue proportion
      const deviationScore = Math.max(0, estimateDeviationPct) / 100; // normalized
      const queueScore = s.totalExecHours > 0 ? s.totalQueueHours / (s.totalQueueHours + s.totalExecHours) : 0;
      const bottleneckScore = Math.round((deviationScore * 0.6 + queueScore * 0.4) * 100);

      return {
        step,
        avg_hours: avgHours,
        task_count: taskCount,
        total_reruns: s.reruns,
        avg_queue_hours: avgQueueHours,
        avg_execution_hours: avgExecHours,
        avg_rework_index: avgReworkIndex,
        estimate_deviation_pct: estimateDeviationPct,
        total_effort_hours: totalEffortHours,
        total_actual_hours: totalActualHours,
        bottleneck_score: bottleneckScore,
      };
    });
  }, [filteredData]);

  // Compute actual hourly rate per user: salary / total_logged_hours in period
  const userActualRateMap = useMemo(() => {
    const hoursMap = new Map<string, number>();
    filteredData.forEach(d => {
      hoursMap.set(d.user_id, (hoursMap.get(d.user_id) || 0) + d.logged_hours);
    });
    const map = new Map<string, number>();
    hoursMap.forEach((totalHours, userId) => {
      const fin = userFinancialMap.get(userId);
      if (fin && fin.monthly_salary > 0 && totalHours > 0) {
        map.set(userId, fin.monthly_salary / totalHours);
      }
    });
    return map;
  }, [filteredData, userFinancialMap]);

  // Gap grid using REAL (actual) rates
  const gapGridReal: GapGridCell[] = useMemo(() => {
    const allDates = [...new Set(filteredData.map(d => d.date))].sort();
    const userIds = [...new Set(filteredData.map(d => d.user_id))];
    const userMeta = new Map<string, { name: string; email: string; dailyGoal: number; role: string }>();
    filteredData.forEach(d => {
      if (!userMeta.has(d.user_id)) userMeta.set(d.user_id, { name: d.user_name, email: d.user_email, dailyGoal: d.daily_goal, role: d.user_role });
    });

    return userIds.map(uid => {
      const meta = userMeta.get(uid)!;
      let totalWeekHours = 0;
      let totalWeekGoal = 0;
      const days = allDates.map(date => {
        const dayTasks = filteredData.filter(d => d.user_id === uid && d.date === date);
        const dayHours = dayTasks.reduce((s, d) => s + d.logged_hours, 0);
        const dayEstimated = dayTasks.reduce((s, d) => s + d.estimated_hours, 0);
        totalWeekHours += dayHours;
        totalWeekGoal += meta.dailyGoal;
        let level: 'green' | 'yellow' | 'red' | 'gray';
        if (dayHours === 0) level = 'gray';
        else if (dayHours < meta.dailyGoal * 0.5) level = 'red';
        else if (dayHours < meta.dailyGoal) level = 'yellow';
        else level = 'green';
        const tasks = dayTasks.map(d => ({ task_name: d.task_name, logged_hours: d.logged_hours, estimated_hours: d.estimated_hours }));
        const gapHours = Math.max(0, dayHours - dayEstimated);
        const userRate = userActualRateMap.get(uid) || DEFAULT_COST_PER_HOUR;
        const costInefficiency = Math.round(gapHours * userRate * 100) / 100;
        return { date, hours: Math.round(dayHours * 100) / 100, goal: meta.dailyGoal, level, tasks, costInefficiency };
      });
      return { user_id: uid, user_name: meta.name, user_email: meta.email, user_role: meta.role, days, totalWeekHours: Math.round(totalWeekHours * 100) / 100, totalWeekGoal };
    }).sort((a, b) => a.totalWeekHours - b.totalWeekHours);
  }, [filteredData, userActualRateMap]);

  const top5LeastHoursReal = useMemo(() => {
    return [...gapGridReal].sort((a, b) => a.totalWeekHours - b.totalWeekHours).slice(0, 5);
  }, [gapGridReal]);

  const costInefficiencyPlanned: CostInefficiencyRow[] = useMemo(() => {
    return filteredData
      .filter(d => d.logged_hours > d.estimated_hours && d.estimated_hours > 0)
      .map(d => {
        const gap = Math.round((d.logged_hours - d.estimated_hours) * 100) / 100;
        return {
          task_name: d.task_name,
          user_name: d.user_name,
          gap_hours: gap,
          cost: Math.round(gap * (userPlannedRateMap.get(d.user_id) || d.hourly_rate || DEFAULT_COST_PER_HOUR) * 100) / 100,
        };
      })
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 5);
  }, [filteredData, userPlannedRateMap]);

  const costInefficiencyReal: CostInefficiencyRow[] = useMemo(() => {
    return filteredData
      .filter(d => d.logged_hours > d.estimated_hours && d.estimated_hours > 0)
      .map(d => {
        const gap = Math.round((d.logged_hours - d.estimated_hours) * 100) / 100;
        return {
          task_name: d.task_name,
          user_name: d.user_name,
          gap_hours: gap,
          cost: Math.round(gap * (userActualRateMap.get(d.user_id) || d.hourly_rate || DEFAULT_COST_PER_HOUR) * 100) / 100,
        };
      })
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 5);
  }, [filteredData, userActualRateMap]);

  const billableStats = useMemo(() => {
    const nonBillableSteps = ['Aprovação', 'Briefing'];
    let billable = 0;
    let nonBill = 0;
    filteredData.forEach(d => {
      if (nonBillableSteps.includes(d.workflow_step)) nonBill += d.logged_hours;
      else billable += d.logged_hours;
    });
    const total = billable + nonBill;
    return {
      billable,
      nonBillable: nonBill,
      billablePercent: total > 0 ? Math.round((billable / total) * 100) : 0,
    };
  }, [filteredData]);

  const buildAiInsight = (costIneff: CostInefficiencyRow[]) => {
    const totalReruns = filteredData.filter(d => d.step_executions > 1).reduce((s, d) => s + (d.step_executions - 1), 0);
    const totalTasks = filteredData.length;
    const reworkRatio = totalTasks > 0 ? Math.round((filteredData.filter(d => d.step_executions > 1).length / totalTasks) * 100) : 0;
    const totalIneffCost = costIneff.reduce((s, r) => s + r.cost, 0);

    const items: { type: 'warning' | 'success' | 'cost' | 'bottleneck'; icon: string; title: string; description: string; action: string }[] = [];

    if (reworkRatio > 15) {
      items.push({ type: 'warning', icon: 'AlertTriangle', title: `${reworkRatio}% das tarefas tiveram refação`, description: `${totalReruns} re-execuções de etapas detectadas — acima do ideal de 15%. Revisar briefings e alinhamentos.`, action: 'Investigar Refação' });
    } else {
      items.push({ type: 'success', icon: 'TrendingUp', title: `Taxa de refação em ${reworkRatio}%`, description: `${totalReruns} re-execuções — dentro do esperado.`, action: 'Ver Detalhes' });
    }

    const ajustesHours = filteredData.filter(d => d.workflow_step === 'Ajustes').reduce((s, d) => s + d.logged_hours, 0);
    const criacaoHours = filteredData.filter(d => d.workflow_step === 'Criação').reduce((s, d) => s + d.logged_hours, 0);
    if (criacaoHours > 0) {
      const ajusteRatio = Math.round((ajustesHours / criacaoHours) * 100);
      if (ajusteRatio > 30) {
        items.push({ type: 'warning', icon: 'AlertTriangle', title: `Ajustes = ${ajusteRatio}% de Criação`, description: 'Horas de ajustes muito altas em relação à criação — indica excesso de retrabalho na produção.', action: 'Analisar Fluxo' });
      } else {
        items.push({ type: 'success', icon: 'TrendingUp', title: `Ajustes/Criação em ${ajusteRatio}%`, description: 'Proporção saudável entre ajustes e criação.', action: 'Ver Fluxo' });
      }
    }

    if (billableStats.billablePercent < 70) {
      items.push({ type: 'warning', icon: 'AlertTriangle', title: `Apenas ${billableStats.billablePercent}% faturável`, description: 'Reduzir horas internas (Briefing/Aprovação) pode liberar capacidade produtiva.', action: 'Otimizar Capacidade' });
    } else {
      items.push({ type: 'success', icon: 'TrendingUp', title: `${billableStats.billablePercent}% faturável`, description: 'Aproveitamento excelente de horas produtivas.', action: 'Manter Padrão' });
    }

    if (totalIneffCost > 500) {
      items.push({ type: 'cost', icon: 'DollarSign', title: `R$ ${totalIneffCost.toLocaleString('pt-BR')} em ineficiência`, description: 'Custo acumulado de horas excedentes em relação ao estimado.', action: 'Reduzir Custos' });
    }

    // Add cost discrepancy insight
    if (squadCostDiscrepancy.discrepancyPercent !== 0 && costDiscrepancy.length > 0) {
      if (squadCostDiscrepancy.status === 'idle') {
        items.push({ type: 'warning', icon: 'DollarSign', title: `Custo Real +${squadCostDiscrepancy.discrepancyPercent}% vs Planejado`, description: `Investidores apontaram menos horas que o previsto — horas ociosas ou não apontadas estão inflando o custo real.`, action: 'Verificar Apontamentos' });
      } else if (squadCostDiscrepancy.status === 'burnout') {
        items.push({ type: 'warning', icon: 'AlertTriangle', title: `Custo Real ${squadCostDiscrepancy.discrepancyPercent}% vs Planejado`, description: `Investidores trabalharam mais que o previsto — risco de burnout e horas extras não remuneradas.`, action: 'Redistribuir Carga' });
      }
    }

    const topGap = costIneff[0];
    if (topGap) {
      items.push({ type: 'bottleneck', icon: 'Search', title: `Gargalo: ${topGap.task_name}`, description: `${topGap.user_name} — ${topGap.gap_hours}h acima do estimado.`, action: `Ajustar Estimativa de ${topGap.user_name.split(' ')[0]}` });
    }

    return items;
  };

  const aiInsightPlanned = useMemo(() => buildAiInsight(costInefficiencyPlanned), [filteredData, costInefficiencyPlanned, billableStats, squadCostDiscrepancy, costDiscrepancy]);
  const aiInsightReal = useMemo(() => buildAiInsight(costInefficiencyReal), [filteredData, costInefficiencyReal, billableStats, squadCostDiscrepancy, costDiscrepancy]);

  // ══════════════════════════════════════════
  // Excess Hours metrics
  // ══════════════════════════════════════════
  const excessHoursMetrics = useMemo(() => {
    const tasksWithExcess = filteredData.filter(d => d.logged_hours > d.estimated_hours && d.estimated_hours > 0);
    const totalGapHours = tasksWithExcess.reduce((s, d) => s + (d.logged_hours - d.estimated_hours), 0);
    const totalLogged = filteredData.reduce((s, d) => s + d.logged_hours, 0);
    const excessPercent = totalLogged > 0 ? Math.round((totalGapHours / totalLogged) * 1000) / 10 : 0;
    return {
      totalGapHours: Math.round(totalGapHours * 100) / 100,
      excessPercent,
      tasksWithExcessCount: tasksWithExcess.length,
    };
  }, [filteredData]);

  // ══════════════════════════════════════════
  // Cost Overpayment: real vs planned cost per investor
  // ══════════════════════════════════════════
  const costOverpaymentMetrics = useMemo(() => {
    let totalOverpayment = 0;
    let investorsOverpaying = 0;
    costDiscrepancy.forEach(d => {
      if (d.actual_rate > d.planned_rate && d.planned_rate > 0) {
        totalOverpayment += (d.actual_rate - d.planned_rate) * d.actual_hours;
        investorsOverpaying++;
      }
    });
    const status = totalOverpayment > 500 ? 'attention' : 'controlled';
    return {
      totalOverpayment: Math.round(totalOverpayment * 100) / 100,
      investorsOverpaying,
      status: status as 'attention' | 'controlled',
    };
  }, [costDiscrepancy]);

  // ══════════════════════════════════════════
  // Excess & Pending Hours by Investor — MUTUALLY EXCLUSIVE
  // Uses net capacity position: logged vs planned capacity for the period.
  // If logged > plannedCapacity → Excess (appears only in excessHoursByInvestor)
  // If logged < plannedCapacity → Pending (appears only in pendingHoursByInvestor)
  // ══════════════════════════════════════════
  const { excessHoursByInvestor, pendingHoursByInvestor } = useMemo(() => {
    const businessDays = (dateStart && dateEnd) ? countBusinessDays(dateStart, dateEnd) : BUSINESS_DAYS_MONTH;
    const periodProportion = businessDays / BUSINESS_DAYS_MONTH;

    // Build rate lookup from costDiscrepancy
    const rateMap = new Map<string, { planned_rate: number; actual_rate: number; planned_monthly_hours: number }>();
    costDiscrepancy.forEach(cd => {
      rateMap.set(cd.user_name, { planned_rate: cd.planned_rate, actual_rate: cd.actual_rate, planned_monthly_hours: cd.planned_monthly_hours });
    });

    // Sum logged hours per user
    const loggedMap = new Map<string, number>();
    const userIdMap = new Map<string, string>();
    filteredData.forEach(d => {
      loggedMap.set(d.user_name, (loggedMap.get(d.user_name) || 0) + d.logged_hours);
      userIdMap.set(d.user_name, d.user_id);
    });

    const excess: { user_name: string; hours: number }[] = [];
    const pending: { user_name: string; hours: number; cost_logged: number; cost_estimated: number }[] = [];

    // Users WITH financial data: use capacity-based classification
    rateMap.forEach((rates, user_name) => {
      const plannedPeriod = rates.planned_monthly_hours * periodProportion;
      const logged = loggedMap.get(user_name) || 0;

      if (logged > plannedPeriod) {
        // Worked MORE than planned capacity → Excess
        excess.push({ user_name, hours: Math.round((logged - plannedPeriod) * 100) / 100 });
      } else if (logged < plannedPeriod) {
        // Worked LESS than planned capacity → Pending
        const cost_logged = Math.round(logged * rates.actual_rate * 100) / 100;
        const cost_estimated = Math.round(plannedPeriod * rates.planned_rate * 100) / 100;
        pending.push({ user_name, hours: Math.round((plannedPeriod - logged) * 100) / 100, cost_logged, cost_estimated });
      }
      // If exactly equal, user appears in neither
    });

    // Users WITHOUT financial data: fallback to task-level excess only
    loggedMap.forEach((logged, user_name) => {
      if (rateMap.has(user_name)) return; // already handled above
      // No planned capacity → use task-level excess (logged > estimated per task)
      let taskExcess = 0;
      filteredData.forEach(d => {
        if (d.user_name === user_name && d.logged_hours > d.estimated_hours && d.estimated_hours > 0) {
          taskExcess += d.logged_hours - d.estimated_hours;
        }
      });
      if (taskExcess > 0) {
        excess.push({ user_name, hours: Math.round(taskExcess * 100) / 100 });
      }
    });

    return {
      excessHoursByInvestor: excess.sort((a, b) => b.hours - a.hours),
      pendingHoursByInvestor: pending.filter(r => r.hours > 0).sort((a, b) => b.hours - a.hours),
    };
  }, [filteredData, costDiscrepancy, dateStart, dateEnd]);

  return {
    squadFilter, setSquadFilter,
    roleFilter, setRoleFilter,
    investorFilter, setInvestorFilter,
    squads, roles, investors,
    totalLoggedHours, capacityHours,
    estimationEfficiency,
    taskMix,
    gapDays,
    investorRows,
    isUsingMockData,
    // Part 2
    workflowStepHours,
    allWorkflowSteps,
    investorWorkflowRows,
    categoryHours,
    allCategories,
    investorCategoryRows,
    investorTopCategory,
    bottleneckRows,
    filteredData,
    // Part 3
    seasonalityData,
    timeSlotData,
    gapGrid,
    gapGridReal,
    gapHourlyGrid,
    top5LeastHours,
    top5LeastHoursReal,
    // Part 4
    scatterData,
    funnelData,
    costInefficiencyPlanned,
    costInefficiencyReal,
    billableStats,
    aiInsightPlanned,
    aiInsightReal,
    COST_PER_HOUR: DEFAULT_COST_PER_HOUR,
    // Cost Discrepancy
    costDiscrepancy,
    squadCostDiscrepancy,
    // New: Excess Hours & Cost Overpayment
    excessHoursMetrics,
    costOverpaymentMetrics,
    // New: By-investor breakdowns
    excessHoursByInvestor,
    pendingHoursByInvestor,
  };
}
