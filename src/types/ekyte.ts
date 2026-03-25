export interface EkyteTaskData {
  squad_id: string;
  user_role: string;
  logged_hours: number;
  estimated_hours: number;
  task_status: 'em_execucao' | 'pausado' | 'concluido';
  task_category: string;
  /** Etapa do Fluxo eKyte (Briefing, Criação, Revisão, Ajustes, Aprovação) */
  workflow_step: string;
  user_id: string;
  user_name: string;
  user_email: string;
  task_id: string;
  task_name: string;
  date: string;
  log_time?: string;
  /** Quantas vezes esta etapa foi executada na mesma tarefa (refação) */
  step_executions: number;
  /** Jornada diária esperada em horas */
  daily_goal: number;
  /** Custo/hora do executor (vindo do eKyte users endpoint) */
  hourly_rate?: number;
  /** Data de início da fase na tarefa (ISO string) */
  phase_start_date?: string;
  /** Data de fim da fase na tarefa (ISO string) */
  phase_end_date?: string;
  /** Tempo real apontado na fase (minutos) - actualTime do eKyte */
  phase_actual_minutes?: number;
  /** Tempo estimado da fase (minutos) - effort do eKyte */
  phase_effort_minutes?: number;
}

export interface InvestorRow {
  user_id: string;
  user_name: string;
  user_role: string;
  total_tasks: number;
  logged_hours: number;
  capacity_hours: number;
  load_percent: number;
}

export interface TaskMix {
  em_execucao: number;
  pausado: number;
  concluido: number;
}

export interface BottleneckRow {
  task_id: string;
  task_name: string;
  user_name: string;
  estimated_hours: number;
  logged_hours: number;
  deviation_percent: number;
}

export interface CategoryHours {
  category: string;
  hours: number;
}

export interface InvestorCategoryRow {
  user_name: string;
  categories: Record<string, number>;
}

export interface SeasonalityPoint {
  day: string;
  planned: number;
  executed: number;
}

export interface TimeSlotData {
  slot: string;
  hours: number;
}

export interface GapDayTask {
  task_name: string;
  logged_hours: number;
  estimated_hours: number;
}

export interface GapDay {
  date: string;
  hours: number;
  goal: number;
  level: 'green' | 'yellow' | 'red' | 'gray';
  tasks: GapDayTask[];
  costInefficiency: number;
}

export interface GapGridCell {
  user_id: string;
  user_name: string;
  user_email: string;
  user_role?: string;
  days: GapDay[];
  totalWeekHours: number;
  totalWeekGoal: number;
}

export interface ScatterPoint {
  user_name: string;
  avg_hours_per_task: number;
  rework_percent: number;
  total_step_reruns: number;
}

export interface FunnelStep {
  step: string;
  avg_hours: number;
  task_count: number;
  total_reruns: number;
  /** Average queue/wait time in hours (total phase time - actual execution time) */
  avg_queue_hours: number;
  /** Average execution time in hours */
  avg_execution_hours: number;
  /** Average rework index (how many times tasks return to this step) */
  avg_rework_index: number;
  /** Estimate deviation percentage (positive = over estimate) */
  estimate_deviation_pct: number;
  /** Total estimated hours for this step */
  total_effort_hours: number;
  /** Total actual hours for this step */
  total_actual_hours: number;
  /** Composite bottleneck score (deviation + queue) for smart detection */
  bottleneck_score: number;
}

export interface CostInefficiencyRow {
  task_name: string;
  user_name: string;
  gap_hours: number;
  cost: number;
}

/** Horas por Etapa do Fluxo (workflow_step) */
export interface WorkflowStepHours {
  step: string;
  hours: number;
}

/** Investidor × Etapa do Fluxo para barras empilhadas */
export interface InvestorWorkflowRow {
  user_name: string;
  steps: Record<string, number>;
}
