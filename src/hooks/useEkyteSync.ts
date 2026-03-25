import { useState, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import type { EkyteTaskData } from '@/types/ekyte';

// ── Types ──

interface EkyteWorkspace { id: string; name: string; squadId?: string; }

export interface EkyteDiagnostic {
  error_code: string;
  message: string;
  upstream_status?: number;
  endpoint?: string;
  resolved_url?: string;
  base_url_valid?: boolean;
  token_valid?: boolean;
}

export interface EkyteHealthResult {
  status: 'ok' | 'error';
  message: string;
  error_code?: string;
  base_url_valid?: boolean;
  token_valid?: boolean;
  workspaces_count?: number;
}

// ── Cache ──
const CACHE_KEY_PREFIX = 'ekyte_sync_';
const CACHE_KEY_TIMESTAMP = 'ekyte_sync_timestamp';
const MAX_CACHED_RANGES = 3;

function getCacheKey(start: string, end: string) {
  return `${CACHE_KEY_PREFIX}${start}_${end}`;
}

function getCachedData(start: string, end: string): EkyteTaskData[] | null {
  try { const raw = localStorage.getItem(getCacheKey(start, end)); return raw ? JSON.parse(raw) : null; } catch { return null; }
}

function setCachedData(start: string, end: string, data: EkyteTaskData[]) {
  try {
    // Clean old cached ranges to avoid localStorage bloat
    const allKeys = Object.keys(localStorage).filter(k => k.startsWith(CACHE_KEY_PREFIX) && k !== CACHE_KEY_TIMESTAMP);
    if (allKeys.length >= MAX_CACHED_RANGES) {
      allKeys.slice(0, allKeys.length - MAX_CACHED_RANGES + 1).forEach(k => localStorage.removeItem(k));
    }
    localStorage.setItem(getCacheKey(start, end), JSON.stringify(data));
    localStorage.setItem(CACHE_KEY_TIMESTAMP, new Date().toISOString());
  } catch {}
}

function getLastSyncTimestamp(): string | null { return localStorage.getItem(CACHE_KEY_TIMESTAMP); }

// ── API caller (with auto-pagination support) ──

async function callEkyteProxy(endpoint: string, params?: Record<string, string>, paginate = false) {
  const { data, error } = await supabase.functions.invoke('ekyte-proxy', {
    body: { endpoint, params, paginate },
  });

  if (error) {
    const fnError = error as { message?: string; context?: Response };
    if (fnError.context && typeof fnError.context.json === 'function') {
      try {
        const parsed = await fnError.context.json();
        if (parsed?.error_code) {
          const diag: EkyteDiagnostic = parsed;
          const err = new Error(diag.message || diag.error_code);
          (err as any).diagnostic = diag;
          throw err;
        }
      } catch (e) {
        if ((e as any).diagnostic) throw e;
      }
    }
    throw new Error(fnError.message || String(error));
  }

  if (data?.error_code) {
    const diag: EkyteDiagnostic = data;
    const err = new Error(diag.message || diag.error_code);
    (err as any).diagnostic = diag;
    throw err;
  }

  // When paginate=true, proxy returns { data: [...], totalPages, totalSize }
  // When paginate=false, proxy returns { data: ..., paging: ... }
  return paginate ? data.data : data.data;
}

// ── Sync logic ──

async function fetchAllEkyteData(dateStart: string, dateEnd: string): Promise<EkyteTaskData[]> {
  // 1. Fetch workspaces first (needed for user squad context)
  const workspacesRaw = await callEkyteProxy('v1.0/workspaces', {}, true);

  const workspaces: EkyteWorkspace[] = Array.isArray(workspacesRaw)
    ? workspacesRaw.map((w: any) => ({ id: String(w.id), name: w.name || '', squadId: w.squadId ? String(w.squadId) : undefined }))
    : [];
  const wsMap = new Map(workspaces.map(w => [String(w.id), w]));

  // Extract companyIds: try /v1.0/companies first, fallback to squad.id from workspaces
  let companyIds: string[] = [];
  try {
    const companiesRaw = await callEkyteProxy('v1.0/companies', {}, true);
    if (Array.isArray(companiesRaw) && companiesRaw.length > 0) {
      companyIds = [...new Set(companiesRaw.map((c: any) => String(c.id)).filter(Boolean))];
    }
  } catch {
    // Companies endpoint not available, use squad IDs as fallback
  }

  if (companyIds.length === 0) {
    companyIds = [...new Set(
      (Array.isArray(workspacesRaw) ? workspacesRaw : [])
        .map((w: any) => {
          const sid = w.squad?.id || w.squadId;
          return sid ? String(sid) : null;
        })
        .filter(Boolean)
    )] as string[];
  }

  // 2. Fetch users - try without params; if fails with companyId error, retry per companyId
  let usersRaw: any[] = [];
  try {
    usersRaw = await callEkyteProxy('v1.0/users', {}, true);
    if (!Array.isArray(usersRaw)) usersRaw = [];
  } catch (err: any) {
    const msg = err?.message || err?.diagnostic?.message || '';
    if (msg.includes('companyId') && companyIds.length > 0) {
      const seenIds = new Set<string>();
      for (const cid of companyIds) {
        try {
          const companyUsers = await callEkyteProxy('v1.0/users', { companyId: cid }, true);
          if (Array.isArray(companyUsers)) {
            companyUsers.forEach((u: any) => {
              const uid = String(u.id);
              if (!seenIds.has(uid)) { seenIds.add(uid); usersRaw.push(u); }
            });
          }
        } catch { /* skip */ }
      }
    }
    // If still empty, continue without user data
  }

  const [taskTypesRaw, timeTrackingsRaw, tasksRaw] = await Promise.all([
    callEkyteProxy('v1.0/task-types', {}, true),
    callEkyteProxy('v1.0/time-trackings', { createdFrom: dateStart, createdTo: dateEnd }, true),
    callEkyteProxy('v1.1/tasks', { createdFrom: dateStart, status: '0', includePhases: '1' }, true),
  ]);

  // Build users map: executorId → { name, email, positionId, hourlyRate }
  interface EkyteUser { id: string; name: string; email: string; positionId?: string; hourlyRate?: number; }
  const usersMap = new Map<string, EkyteUser>();
  if (Array.isArray(usersRaw)) {
    usersRaw.forEach((u: any) => {
      usersMap.set(String(u.id), {
        id: String(u.id),
        name: u.name || u.username || '',
        email: u.email || '',
        positionId: u.positionId ? String(u.positionId) : undefined,
        hourlyRate: u.hourlyRate != null ? Number(u.hourlyRate) : undefined,
      });
    });
  }

  // Build task-types map: ctcTaskTypeId → { name, groupName, flowPhases }
  interface EkyteTaskType {
    id: string;
    name: string;
    groupName: string;
    flowPhases: { phaseId: string; phaseName: string }[];
  }
  const taskTypesMap = new Map<string, EkyteTaskType>();
  if (Array.isArray(taskTypesRaw)) {
    taskTypesRaw.forEach((tt: any) => {
      const phases: { phaseId: string; phaseName: string }[] = [];
      if (Array.isArray(tt.flowPhases)) {
        tt.flowPhases.forEach((fp: any) => {
          phases.push({
            phaseId: String(fp.phaseId || fp.id || ''),
            phaseName: fp.phase?.name || fp.phaseName || '',
          });
        });
      }
      taskTypesMap.set(String(tt.id), {
        id: String(tt.id),
        name: tt.name || '',
        groupName: tt.ctcTaskTypeGroup?.name || tt.name || 'Geral',
        flowPhases: phases,
      });
    });
  }

  // Time-trackings and tasks already fetched above

  const timeTrackings = Array.isArray(timeTrackingsRaw)
    ? timeTrackingsRaw.filter((t: any) => t.status !== 30)
    : [];

  const tasksMap = new Map<string, any>();
  if (Array.isArray(tasksRaw)) {
    tasksRaw.forEach((t: any) => tasksMap.set(String(t.id), t));
  }

  // 3. Build EkyteTaskData[] from time-trackings crossed with tasks, users & task-types
  const result: EkyteTaskData[] = timeTrackings.map((entry: any) => {
    const taskId = String(entry.ctcTaskId || '');
    const task = tasksMap.get(taskId);
    const executorId = String(entry.executorId || task?.executorId || '');
    const user = usersMap.get(executorId);

    const effortMinutes = Number(entry.effort) || 0;
    const loggedHours = Math.round((effortMinutes / 60) * 100) / 100;

    const estimatedMinutes = task ? (Number(task.estimatedTime) || 0) : 0;
    const estimatedHours = Math.round((estimatedMinutes / 60) * 100) / 100;

    const taskSituation = task ? Number(task.situation) : 10;
    const taskStatus = mapSituation(taskSituation);

    const workspaceId = String(entry.workspaceId || task?.workspaceId || 'unknown');
    const ws = wsMap.get(workspaceId);

    // Resolve task category from task-types (CtcTaskTypeGroup.name)
    const ctcTaskTypeId = String(entry.ctcTaskTypeId || task?.ctcTaskTypeId || '');
    const taskType = taskTypesMap.get(ctcTaskTypeId);
    const taskCategory = taskType?.groupName || entry.ctcTaskType || task?.ctcTaskType || 'Geral';

    // Resolve workflow step from phaseId → task-type flow phases
    const phaseId = String(entry.phaseId || task?.phaseId || '');
    let workflowStep = entry.phase || task?.phase || 'Criação';
    if (taskType && phaseId) {
      const matchedPhase = taskType.flowPhases.find(fp => fp.phaseId === phaseId);
      if (matchedPhase?.phaseName) workflowStep = matchedPhase.phaseName;
    }

    // Resolve user role from user position or task-type name
    const userRole = taskType?.name || user?.positionId || 'Operacional';

    const entryDate = entry.startDate
      ? String(entry.startDate).substring(0, 10)
      : entry.createdIn
      ? String(entry.createdIn).substring(0, 10)
      : dateStart;

    const logTime = entry.startDate
      ? String(entry.startDate).substring(11, 16)
      : undefined;

    const matchingPhases = task?.phases
      ? task.phases.filter((p: any) => String(p.phaseId) === String(entry.phaseId))
      : [];
    const stepExecutions = matchingPhases.length || 1;

    // Extract phase-level timing data from the most relevant phase entry
    const currentPhase = matchingPhases.length > 0 ? matchingPhases[matchingPhases.length - 1] : null;
    const phaseStartDate = currentPhase?.startDate || currentPhase?.phaseStartDate || undefined;
    const phaseEndDate = currentPhase?.endDate || currentPhase?.phaseEndDate || undefined;
    const phaseActualMinutes = currentPhase?.actualTime != null ? Number(currentPhase.actualTime) : undefined;
    const phaseEffortMinutes = currentPhase?.effort != null ? Number(currentPhase.effort) : undefined;

    return {
      squad_id: ws?.squadId || workspaceId,
      user_role: userRole,
      logged_hours: loggedHours,
      estimated_hours: estimatedHours,
      task_status: taskStatus,
      task_category: taskCategory,
      workflow_step: workflowStep,
      user_id: executorId,
      user_name: user?.name || entry.executor || '',
      user_email: user?.email || entry.executorEmail || '',
      task_id: taskId,
      task_name: entry.ctcTask || task?.title || `Tarefa ${taskId}`,
      date: entryDate,
      log_time: logTime,
      step_executions: stepExecutions,
      daily_goal: 8,
      hourly_rate: user?.hourlyRate,
      phase_start_date: phaseStartDate ? String(phaseStartDate) : undefined,
      phase_end_date: phaseEndDate ? String(phaseEndDate) : undefined,
      phase_actual_minutes: phaseActualMinutes,
      phase_effort_minutes: phaseEffortMinutes,
    };
  });

  return result;
}

function mapSituation(situation: number): 'em_execucao' | 'pausado' | 'concluido' {
  if (situation === 30) return 'concluido';
  if (situation === 20) return 'pausado';
  return 'em_execucao'; // 10 or any other
}

function diagnosticToMessage(diag: EkyteDiagnostic): string {
  switch (diag.error_code) {
    case 'invalid_token': return 'Token do eKyte inválido ou expirado. Atualize o EKYTE_API_TOKEN nas configurações.';
    case 'endpoint_not_found': return 'URL base do eKyte incorreta (retornou 404). Use https://api.ekyte.com';
    case 'rate_limit': return 'Rate limit atingido na API do eKyte. Aguarde alguns minutos.';
    case 'invalid_base_url': return 'EKYTE_BASE_URL não é uma URL válida. Use https://api.ekyte.com';
    case 'missing_config': return diag.message;
    case 'connection_failed': return `Não foi possível conectar ao eKyte: ${diag.message}`;
    default: return diag.message || 'Erro desconhecido ao conectar com eKyte.';
  }
}

// ── Hook ──

export function useEkyteSync(dateStart: string, dateEnd: string) {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<string | null>(() => getLastSyncTimestamp());
  const [diagnostic, setDiagnostic] = useState<EkyteDiagnostic | null>(null);
  const [isTestingConnection, setIsTestingConnection] = useState(false);
  const [healthResult, setHealthResult] = useState<EkyteHealthResult | null>(null);

  const { data: ekyteData, isLoading } = useQuery({
    queryKey: ['ekyte-data', dateStart, dateEnd],
    queryFn: async () => {
      const result = await fetchAllEkyteData(dateStart, dateEnd);
      setCachedData(dateStart, dateEnd, result);
      setLastSync(new Date().toISOString());
      setDiagnostic(null);
      return result;
    },
    initialData: () => getCachedData(dateStart, dateEnd) || undefined,
    staleTime: 30_000,
    retry: (failureCount, err) => {
      if (err instanceof Error && (err as any).diagnostic) return false;
      return failureCount < 2;
    },
  });

  const syncNow = useCallback(async () => {
    setIsSyncing(true);
    setDiagnostic(null);
    try {
      const result = await fetchAllEkyteData(dateStart, dateEnd);
      setCachedData(dateStart, dateEnd, result);
      setLastSync(new Date().toISOString());
      queryClient.setQueryData(['ekyte-data', dateStart, dateEnd], result);
      toast.success('Sincronização com eKyte concluída!');
    } catch (err: any) {
      const diag: EkyteDiagnostic = err?.diagnostic || { error_code: 'unknown', message: err?.message || 'Erro desconhecido' };
      setDiagnostic(diag);
      toast.error(diagnosticToMessage(diag));
    } finally {
      setIsSyncing(false);
    }
  }, [dateStart, dateEnd, queryClient]);

  const testConnection = useCallback(async () => {
    setIsTestingConnection(true);
    setHealthResult(null);
    try {
      const { data, error } = await supabase.functions.invoke('ekyte-proxy', {
        body: { action: 'healthcheck' },
      });

      if (error) {
        const result: EkyteHealthResult = { status: 'error', message: 'Falha ao invocar função de teste.', error_code: 'invoke_error' };
        setHealthResult(result);
        toast.error(result.message);
        return;
      }

      const result: EkyteHealthResult = {
        status: data.status || 'error',
        message: data.message || 'Resposta inesperada.',
        error_code: data.error_code,
        base_url_valid: data.base_url_valid,
        token_valid: data.token_valid,
        workspaces_count: data.workspaces_count,
      };
      setHealthResult(result);
      if (result.status === 'ok') {
        toast.success(result.message);
      } else {
        toast.error(result.message);
      }
    } catch (err: any) {
      const result: EkyteHealthResult = { status: 'error', message: err?.message || 'Erro inesperado.', error_code: 'exception' };
      setHealthResult(result);
      toast.error(result.message);
    } finally {
      setIsTestingConnection(false);
    }
  }, []);

  return {
    ekyteData: ekyteData || [],
    isLoading,
    isSyncing,
    lastSync,
    diagnostic,
    healthResult,
    isTestingConnection,
    syncNow,
    testConnection,
  };
}
