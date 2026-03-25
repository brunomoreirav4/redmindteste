import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

// ── Persist records to DB (upsert on task_id + date) ──
async function persistRecords(serviceClient: any, records: any[]) {
  if (!records.length) return;

  // Deduplicate by task_id+date, keeping last occurrence (most complete data)
  const deduped = new Map<string, any>();
  for (const r of records) {
    const key = `${r.task_id}__${r.date}`;
    deduped.set(key, {
      task_id: r.task_id,
      date: r.date,
      squad_id: r.squad_id,
      user_role: r.user_role,
      logged_hours: r.logged_hours,
      estimated_hours: r.estimated_hours,
      task_status: r.task_status,
      task_category: r.task_category,
      workflow_step: r.workflow_step,
      user_id: r.user_id,
      user_name: r.user_name,
      user_email: r.user_email,
      task_name: r.task_name,
      step_executions: r.step_executions,
      hourly_rate: r.hourly_rate,
      updated_at: new Date().toISOString(),
    });
  }

  const uniqueRecords = [...deduped.values()];
  console.log(`[PERSIST] ${records.length} raw records → ${uniqueRecords.length} unique (task_id+date)`);

  const BATCH_SIZE = 500;
  for (let i = 0; i < uniqueRecords.length; i += BATCH_SIZE) {
    const batch = uniqueRecords.slice(i, i + BATCH_SIZE);

    const { error } = await serviceClient
      .from("ekyte_performance_records")
      .upsert(batch, { onConflict: "task_id,date", ignoreDuplicates: false });

    if (error) {
      console.error(`[PERSIST] Batch ${i / BATCH_SIZE + 1} error:`, error.message);
    } else {
      console.log(`[PERSIST] Saved batch ${i / BATCH_SIZE + 1} (${batch.length} records)`);
    }
  }
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-api-key",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ── Constants ──
const EXCLUDED_USERS = ["Otávio Henrique", "Bruno Moreira", "Mateus Moreira", "Vinicius Nunes"];
const WORKFLOW_PRODUCTIVE = ["Criação", "Revisão", "Ajustes"];

function countBusinessDays(start: string, end: string): number {
  let count = 0;
  const d = new Date(start + "T12:00:00");
  const endDate = new Date(end + "T12:00:00");
  while (d <= endDate) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) count++;
    d.setDate(d.getDate() + 1);
  }
  return Math.max(count, 1);
}

// ── eKyte proxy caller ──
async function callEkyteProxy(
  supabaseUrl: string,
  anonKey: string,
  serviceKey: string,
  endpoint: string,
  params?: Record<string, string>,
  paginate = false,
) {
  const url = `${supabaseUrl}/functions/v1/ekyte-proxy`;
  console.log(`[DEBUG] Calling ekyte-proxy: ${endpoint}`, JSON.stringify(params || {}), `paginate=${paginate}`);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${serviceKey}`,
      apikey: anonKey,
    },
    body: JSON.stringify({ endpoint, params, paginate }),
  });
  const data = await res.json();
  console.log(`[DEBUG] Response from ${endpoint}: status=${res.status}, keys=${Object.keys(data || {}).join(",")}, dataLength=${Array.isArray(data?.data) ? data.data.length : "N/A"}`);
  if (endpoint.includes("time-trackings") || endpoint.includes("tasks")) {
    console.log(`[DEBUG] ${endpoint} raw sample (first 2):`, JSON.stringify((Array.isArray(data?.data) ? data.data.slice(0, 2) : data?.data), null, 2));
  }
  if (data?.error_code) throw new Error(data.message || data.error_code);
  return paginate ? data.data : data.data;
}

// ── Fetch raw data ──
async function fetchRawData(
  supabaseUrl: string,
  anonKey: string,
  serviceKey: string,
  dateStart: string,
  dateEnd: string,
) {
  const call = (ep: string, p?: Record<string, string>, pag = true) =>
    callEkyteProxy(supabaseUrl, anonKey, serviceKey, ep, p, pag);

  const [workspacesRaw, taskTypesRaw, timeTrackingsRaw, tasksRaw] = await Promise.all([
    call("v1.0/workspaces"),
    call("v1.0/task-types"),
    call("v1.0/time-trackings", { createdFrom: dateStart, createdTo: dateEnd }),
    call("v1.1/tasks", { createdFrom: dateStart, status: "0", includePhases: "1" }),
  ]);

  // Users - try global, fallback per company
  let usersRaw: any[] = [];
  try {
    usersRaw = await call("v1.0/users");
    if (!Array.isArray(usersRaw)) usersRaw = [];
  } catch {
    // fallback: try per company from workspaces
    const companyIds = [
      ...new Set(
        (Array.isArray(workspacesRaw) ? workspacesRaw : [])
          .map((w: any) => String(w.squad?.id || w.squadId || ""))
          .filter(Boolean),
      ),
    ];
    for (const cid of companyIds) {
      try {
        const cu = await call("v1.0/users", { companyId: cid });
        if (Array.isArray(cu)) usersRaw.push(...cu);
      } catch {}
    }
  }

  // Build maps
  const wsMap = new Map(
    (Array.isArray(workspacesRaw) ? workspacesRaw : []).map((w: any) => [
      String(w.id),
      { id: String(w.id), name: w.name || "", squadId: w.squadId ? String(w.squadId) : undefined },
    ]),
  );

  const usersMap = new Map<string, any>();
  if (Array.isArray(usersRaw)) {
    usersRaw.forEach((u: any) =>
      usersMap.set(String(u.id), {
        name: u.name || u.username || "",
        email: u.email || "",
        hourlyRate: u.hourlyRate != null ? Number(u.hourlyRate) : undefined,
      }),
    );
  }

  const taskTypesMap = new Map<string, any>();
  if (Array.isArray(taskTypesRaw)) {
    taskTypesRaw.forEach((tt: any) => {
      const phases = Array.isArray(tt.flowPhases)
        ? tt.flowPhases.map((fp: any) => ({
            phaseId: String(fp.phaseId || fp.id || ""),
            phaseName: fp.phase?.name || fp.phaseName || "",
          }))
        : [];
      taskTypesMap.set(String(tt.id), {
        name: tt.name || "",
        groupName: tt.ctcTaskTypeGroup?.name || tt.name || "Geral",
        flowPhases: phases,
      });
    });
  }

  const tasksMap = new Map<string, any>();
  if (Array.isArray(tasksRaw)) {
    tasksRaw.forEach((t: any) => tasksMap.set(String(t.id), t));
  }

  const timeTrackings = Array.isArray(timeTrackingsRaw)
    ? timeTrackingsRaw.filter((t: any) => t.status !== 30)
    : [];

  // Build records
  const records = timeTrackings.map((entry: any) => {
    const taskId = String(entry.ctcTaskId || "");
    const task = tasksMap.get(taskId);
    const executorId = String(entry.executorId || task?.executorId || "");
    const user = usersMap.get(executorId);
    const effortMinutes = Number(entry.effort) || 0;
    const loggedHours = Math.round((effortMinutes / 60) * 100) / 100;
    const estimatedMinutes = task ? Number(task.estimatedTime) || 0 : 0;
    const estimatedHours = Math.round((estimatedMinutes / 60) * 100) / 100;
    const taskSituation = task ? Number(task.situation) : 10;
    const taskStatus = taskSituation === 30 ? "concluido" : taskSituation === 20 ? "pausado" : "em_execucao";
    const workspaceId = String(entry.workspaceId || task?.workspaceId || "unknown");
    const ws = wsMap.get(workspaceId);
    const ctcTaskTypeId = String(entry.ctcTaskTypeId || task?.ctcTaskTypeId || "");
    const taskType = taskTypesMap.get(ctcTaskTypeId);
    const taskCategory = taskType?.groupName || entry.ctcTaskType || task?.ctcTaskType || "Geral";
    const phaseId = String(entry.phaseId || task?.phaseId || "");
    let workflowStep = entry.phase || task?.phase || "Criação";
    if (taskType && phaseId) {
      const matched = taskType.flowPhases.find((fp: any) => fp.phaseId === phaseId);
      if (matched?.phaseName) workflowStep = matched.phaseName;
    }
    const entryDate = entry.startDate
      ? String(entry.startDate).substring(0, 10)
      : entry.createdIn
        ? String(entry.createdIn).substring(0, 10)
        : dateStart;
    const stepExecutions = task?.phases
      ? task.phases.filter((p: any) => String(p.phaseId) === String(entry.phaseId)).length || 1
      : 1;

    return {
      squad_id: ws?.squadId || workspaceId,
      user_role: taskType?.name || "Operacional",
      logged_hours: loggedHours,
      estimated_hours: estimatedHours,
      task_status: taskStatus,
      task_category: taskCategory,
      workflow_step: workflowStep,
      user_id: executorId,
      user_name: user?.name || entry.executor || "",
      user_email: user?.email || "",
      task_id: taskId,
      task_name: entry.ctcTask || task?.title || `Tarefa ${taskId}`,
      date: entryDate,
      step_executions: stepExecutions,
      hourly_rate: user?.hourlyRate,
    };
  });

  return records.filter((r: any) => !EXCLUDED_USERS.includes(r.user_name));
}

// ── KPI calculations ──
function calculateKPIs(data: any[], dateStart: string, dateEnd: string) {
  if (!data.length) {
    return {
      billable_efficiency: 0,
      rework_rate: 0,
      excess_hours: { total: 0, percent: 0 },
      squad_health: { score: 0, label: "Crítica" },
      total_logged_hours: 0,
      total_estimated_hours: 0,
      unique_users: 0,
      total_tasks: 0,
      period_business_days: countBusinessDays(dateStart, dateEnd),
    };
  }

  const totalLogged = data.reduce((s, d) => s + d.logged_hours, 0);
  const totalEstimated = data.reduce((s, d) => s + d.estimated_hours, 0);

  // Billable efficiency
  const productiveHours = data
    .filter((d) => WORKFLOW_PRODUCTIVE.includes(d.workflow_step))
    .reduce((s, d) => s + d.logged_hours, 0);
  const billableEfficiency = totalLogged > 0 ? Math.round((productiveHours / totalLogged) * 100) : 0;

  // Rework rate
  const totalReruns = data.reduce((s, d) => s + Math.max(0, d.step_executions - 1), 0);
  const totalExecutions = data.reduce((s, d) => s + d.step_executions, 0);
  const reworkRate = totalExecutions > 0 ? Math.round((totalReruns / totalExecutions) * 100) : 0;

  // Excess hours
  const taskMap = new Map<string, { logged: number; estimated: number }>();
  data.forEach((d) => {
    const key = d.task_id;
    const existing = taskMap.get(key) || { logged: 0, estimated: 0 };
    existing.logged += d.logged_hours;
    existing.estimated = Math.max(existing.estimated, d.estimated_hours);
    taskMap.set(key, existing);
  });
  let excessTotal = 0;
  taskMap.forEach((v) => {
    if (v.logged > v.estimated && v.estimated > 0) excessTotal += v.logged - v.estimated;
  });
  const excessPercent = totalLogged > 0 ? Math.round((excessTotal / totalLogged) * 100) : 0;

  // Unique users
  const uniqueUsers = new Set(data.map((d) => d.user_id)).size;

  // Squad health
  const businessDays = countBusinessDays(dateStart, dateEnd);
  const capacityHours = uniqueUsers * 8 * businessDays;
  const capacityUsed = capacityHours > 0 ? Math.min(100, (totalLogged / capacityHours) * 100) : 0;

  const uniqueDates = new Set(data.map((d) => d.date));
  const gapDays = Math.max(0, businessDays - uniqueDates.size);
  const gapScore = Math.max(0, 100 - (gapDays / businessDays) * 100);

  const healthScore = Math.round(
    billableEfficiency * 0.3 + (100 - reworkRate) * 0.3 + capacityUsed * 0.2 + gapScore * 0.2,
  );
  const healthLabel = healthScore >= 75 ? "Excelente" : healthScore >= 50 ? "Moderada" : "Crítica";

  // Unique tasks
  const uniqueTasks = new Set(data.map((d) => d.task_id)).size;

  return {
    billable_efficiency: billableEfficiency,
    rework_rate: reworkRate,
    excess_hours: { total: Math.round(excessTotal * 100) / 100, percent: excessPercent },
    squad_health: { score: healthScore, label: healthLabel },
    total_logged_hours: Math.round(totalLogged * 100) / 100,
    total_estimated_hours: Math.round(totalEstimated * 100) / 100,
    unique_users: uniqueUsers,
    total_tasks: uniqueTasks,
    period_business_days: businessDays,
  };
}

// ── Aggregations ──
function calculateAggregations(data: any[]) {
  // Hours by user
  const userHoursMap = new Map<string, number>();
  data.forEach((d) => {
    userHoursMap.set(d.user_name, (userHoursMap.get(d.user_name) || 0) + d.logged_hours);
  });
  const hours_by_user = [...userHoursMap.entries()]
    .map(([user_name, hours]) => ({ user_name, hours: Math.round(hours * 100) / 100 }))
    .sort((a, b) => b.hours - a.hours);

  // Tasks by user
  const userTasksMap = new Map<string, Set<string>>();
  data.forEach((d) => {
    if (!userTasksMap.has(d.user_name)) userTasksMap.set(d.user_name, new Set());
    userTasksMap.get(d.user_name)!.add(d.task_id);
  });
  const tasks_by_user = [...userTasksMap.entries()]
    .map(([user_name, tasks]) => ({ user_name, tasks: tasks.size }))
    .sort((a, b) => b.tasks - a.tasks);

  // Hours by category
  const catMap = new Map<string, number>();
  data.forEach((d) => {
    catMap.set(d.task_category, (catMap.get(d.task_category) || 0) + d.logged_hours);
  });
  const hours_by_category = [...catMap.entries()]
    .map(([category, hours]) => ({ category, hours: Math.round(hours * 100) / 100 }))
    .sort((a, b) => b.hours - a.hours);

  // Hours by workflow step
  const stepMap = new Map<string, number>();
  data.forEach((d) => {
    stepMap.set(d.workflow_step, (stepMap.get(d.workflow_step) || 0) + d.logged_hours);
  });
  const hours_by_workflow_step = [...stepMap.entries()]
    .map(([step, hours]) => ({ step, hours: Math.round(hours * 100) / 100 }))
    .sort((a, b) => b.hours - a.hours);

  // Task status mix
  const statusMix = { em_execucao: 0, pausado: 0, concluido: 0 };
  const seenTasks = new Map<string, string>();
  data.forEach((d) => {
    seenTasks.set(d.task_id, d.task_status);
  });
  seenTasks.forEach((status) => {
    if (status in statusMix) (statusMix as any)[status]++;
  });

  return { hours_by_user, tasks_by_user, hours_by_category, hours_by_workflow_step, task_status_mix: statusMix };
}

// ── Main handler ──
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  // Auth via API Key
  const apiKey = req.headers.get("x-api-key") || req.headers.get("authorization")?.replace("Bearer ", "");
  const expectedKey = Deno.env.get("EKYTE_PERFORMANCE_API_KEY");

  if (!expectedKey) {
    return json({ error: "API key not configured on server." }, 500);
  }
  if (!apiKey || apiKey !== expectedKey) {
    return json({ error: "Unauthorized. Provide a valid API key via x-api-key header or Bearer token." }, 401);
  }

  try {
    const url = new URL(req.url);
    const dateStart = url.searchParams.get("date_start");
    const dateEnd = url.searchParams.get("date_end");
    const include = url.searchParams.get("include") || "all"; // "raw", "kpis", "all"

    if (!dateStart || !dateEnd) {
      return json({ error: "Missing required query params: date_start, date_end (YYYY-MM-DD)" }, 400);
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStart) || !/^\d{4}-\d{2}-\d{2}$/.test(dateEnd)) {
      return json({ error: "Invalid date format. Use YYYY-MM-DD." }, 400);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const rawData = await fetchRawData(supabaseUrl, anonKey, serviceKey, dateStart, dateEnd);

    // Persist to DB (upsert — overwrites on re-sync of same dates)
    const serviceClient = createClient(supabaseUrl, serviceKey);
    await persistRecords(serviceClient, rawData);

    const response: any = {
      period: { date_start: dateStart, date_end: dateEnd },
      generated_at: new Date().toISOString(),
      total_records: rawData.length,
      persisted: true,
    };

    if (include === "raw" || include === "all") {
      response.data = rawData;
    }

    if (include === "kpis" || include === "all") {
      response.kpis = calculateKPIs(rawData, dateStart, dateEnd);
      response.aggregations = calculateAggregations(rawData);
    }

    return json(response);
  } catch (error) {
    console.error("ekyte-performance-api error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return json({ error: msg }, 500);
  }
});
