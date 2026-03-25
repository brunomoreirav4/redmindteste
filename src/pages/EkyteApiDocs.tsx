import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Copy, CheckCircle, Globe, Key, Calendar, BarChart3, Database, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState, useCallback } from "react";

const API_URL = "https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/ekyte-performance-api";

const exampleKPIs = `curl -X GET \\
  '${API_URL}?date_start=2026-03-01&date_end=2026-03-15&include=kpis' \\
  -H 'x-api-key: SUA_CHAVE_API'`;

const exampleAll = `curl -X GET \\
  '${API_URL}?date_start=2026-03-01&date_end=2026-03-15' \\
  -H 'x-api-key: SUA_CHAVE_API'`;

const exampleRaw = `curl -X GET \\
  '${API_URL}?date_start=2026-03-01&date_end=2026-03-15&include=raw' \\
  -H 'Authorization: Bearer SUA_CHAVE_API'`;

const responseExample = `{
  "period": {
    "date_start": "2026-03-01",
    "date_end": "2026-03-15"
  },
  "generated_at": "2026-03-16T12:00:00.000Z",
  "total_records": 245,
  "kpis": {
    "billable_efficiency": 72,
    "rework_rate": 8,
    "excess_hours": { "total": 34.5, "percent": 12 },
    "squad_health": { "score": 78, "label": "Excelente" },
    "total_logged_hours": 287.5,
    "total_estimated_hours": 253.0,
    "unique_users": 12,
    "total_tasks": 89,
    "period_business_days": 11
  },
  "aggregations": {
    "hours_by_user": [
      { "user_name": "Ana Silva", "hours": 42.5 },
      { "user_name": "Carlos Lima", "hours": 38.0 }
    ],
    "tasks_by_user": [
      { "user_name": "Ana Silva", "tasks": 15 }
    ],
    "hours_by_category": [
      { "category": "Design", "hours": 95.0 }
    ],
    "hours_by_workflow_step": [
      { "step": "Criação", "hours": 120.0 }
    ],
    "task_status_mix": {
      "em_execucao": 32,
      "pausado": 8,
      "concluido": 49
    }
  }
}`;

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  return (
    <Button variant="ghost" size="sm" onClick={handleCopy} className="h-7 px-2 text-zinc-400 hover:text-white">
      {copied ? <CheckCircle className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
    </Button>
  );
}

function CodeBlock({ code, language = "bash" }: { code: string; language?: string }) {
  return (
    <div className="relative group">
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <CopyButton text={code} />
      </div>
      <pre className="bg-zinc-950 border border-zinc-800 rounded-lg p-4 overflow-x-auto text-sm font-mono text-zinc-300 leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function ParamRow({ name, type, required, desc }: { name: string; type: string; required?: boolean; desc: string }) {
  return (
    <tr className="border-b border-zinc-800/50">
      <td className="py-3 pr-4">
        <code className="text-sm font-mono text-emerald-400 bg-emerald-400/10 px-1.5 py-0.5 rounded">{name}</code>
      </td>
      <td className="py-3 pr-4 text-sm text-zinc-400">{type}</td>
      <td className="py-3 pr-4">
        {required ? (
          <Badge variant="outline" className="border-amber-500/30 text-amber-400 text-xs">obrigatório</Badge>
        ) : (
          <span className="text-xs text-zinc-500">opcional</span>
        )}
      </td>
      <td className="py-3 text-sm text-zinc-300">{desc}</td>
    </tr>
  );
}

function FieldRow({ name, type, desc }: { name: string; type: string; desc: string }) {
  return (
    <tr className="border-b border-zinc-800/50">
      <td className="py-2.5 pr-4">
        <code className="text-xs font-mono text-sky-400 bg-sky-400/10 px-1.5 py-0.5 rounded">{name}</code>
      </td>
      <td className="py-2.5 pr-4 text-xs text-zinc-400">{type}</td>
      <td className="py-2.5 text-sm text-zinc-300">{desc}</td>
    </tr>
  );
}

export default function EkyteApiDocs() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Hero */}
      <div className="border-b border-zinc-800/50">
        <div className="max-w-4xl mx-auto px-6 py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <Badge variant="outline" className="border-emerald-500/30 text-emerald-400">v1.0</Badge>
          </div>
          <h1 className="text-4xl font-bold tracking-tight mb-3">eKyte Performance API</h1>
          <p className="text-lg text-zinc-400 max-w-2xl">
            API para consultar dados de performance operacional, KPIs calculados e agregações do eKyte.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-6 py-12 space-y-10">
        {/* Endpoint */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Globe className="h-5 w-5 text-zinc-500" />
            <h2 className="text-xl font-semibold">Endpoint</h2>
          </div>
          <div className="flex items-center gap-3 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3">
            <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 font-mono text-xs">GET</Badge>
            <code className="text-sm font-mono text-zinc-300 break-all flex-1">{API_URL}</code>
            <CopyButton text={API_URL} />
          </div>
        </section>

        {/* Auth */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Key className="h-5 w-5 text-zinc-500" />
            <h2 className="text-xl font-semibold">Autenticação</h2>
          </div>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="pt-6 space-y-3">
              <p className="text-sm text-zinc-300">Envie sua API Key em um dos seguintes headers:</p>
              <CodeBlock code={`x-api-key: SUA_CHAVE_API`} />
              <p className="text-xs text-zinc-500 text-center">ou</p>
              <CodeBlock code={`Authorization: Bearer SUA_CHAVE_API`} />
            </CardContent>
          </Card>
        </section>

        {/* Params */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="h-5 w-5 text-zinc-500" />
            <h2 className="text-xl font-semibold">Query Parameters</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-700 text-left">
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Parâmetro</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Tipo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Status</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Descrição</th>
                </tr>
              </thead>
              <tbody>
                <ParamRow name="date_start" type="string" required desc="Data inicial (YYYY-MM-DD)" />
                <ParamRow name="date_end" type="string" required desc="Data final (YYYY-MM-DD)" />
                <ParamRow name="include" type="string" desc="raw = dados brutos, kpis = métricas, all = ambos (padrão: all)" />
              </tbody>
            </table>
          </div>
        </section>

        {/* KPIs */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="h-5 w-5 text-zinc-500" />
            <h2 className="text-xl font-semibold">KPIs Retornados</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-700 text-left">
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Campo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Tipo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Descrição</th>
                </tr>
              </thead>
              <tbody>
                <FieldRow name="billable_efficiency" type="number" desc="% de horas em etapas produtivas (Criação, Revisão, Ajustes)" />
                <FieldRow name="rework_rate" type="number" desc="% de execuções que são refação" />
                <FieldRow name="excess_hours.total" type="number" desc="Horas acima do estimado" />
                <FieldRow name="excess_hours.percent" type="number" desc="% de horas excedentes sobre o total" />
                <FieldRow name="squad_health.score" type="number" desc="Score de saúde do squad (0–100)" />
                <FieldRow name="squad_health.label" type="string" desc="Excelente (≥75), Moderada (≥50), Crítica (<50)" />
                <FieldRow name="total_logged_hours" type="number" desc="Total de horas apontadas" />
                <FieldRow name="total_estimated_hours" type="number" desc="Total de horas estimadas" />
                <FieldRow name="unique_users" type="number" desc="Nº de executores com apontamentos" />
                <FieldRow name="total_tasks" type="number" desc="Nº de tarefas únicas" />
                <FieldRow name="period_business_days" type="number" desc="Dias úteis no período" />
              </tbody>
            </table>
          </div>
        </section>

        {/* Raw data fields */}
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Database className="h-5 w-5 text-zinc-500" />
            <h2 className="text-xl font-semibold">Campos dos Dados Brutos</h2>
          </div>
          <p className="text-sm text-zinc-400 mb-4">Cada registro em <code className="text-emerald-400 text-xs">data[]</code> representa um apontamento de horas.</p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-700 text-left">
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Campo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Tipo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Descrição</th>
                </tr>
              </thead>
              <tbody>
                <FieldRow name="squad_id" type="string" desc="ID do squad/workspace" />
                <FieldRow name="user_role" type="string" desc="Função do executor" />
                <FieldRow name="logged_hours" type="number" desc="Horas apontadas" />
                <FieldRow name="estimated_hours" type="number" desc="Horas estimadas da tarefa" />
                <FieldRow name="task_status" type="string" desc="em_execucao, pausado ou concluido" />
                <FieldRow name="task_category" type="string" desc="Categoria da tarefa" />
                <FieldRow name="workflow_step" type="string" desc="Etapa do fluxo (Briefing, Criação, Revisão...)" />
                <FieldRow name="user_id" type="string" desc="ID do executor no eKyte" />
                <FieldRow name="user_name" type="string" desc="Nome do executor" />
                <FieldRow name="user_email" type="string" desc="E-mail do executor" />
                <FieldRow name="task_id" type="string" desc="ID da tarefa" />
                <FieldRow name="task_name" type="string" desc="Nome da tarefa" />
                <FieldRow name="date" type="string" desc="Data do apontamento (YYYY-MM-DD)" />
                <FieldRow name="step_executions" type="number" desc="Nº de execuções da etapa (>1 = refação)" />
                <FieldRow name="hourly_rate" type="number" desc="Custo/hora do executor" />
              </tbody>
            </table>
          </div>
        </section>

        {/* Aggregations */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Agregações</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-700 text-left">
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Campo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Tipo</th>
                  <th className="pb-2 text-xs font-medium text-zinc-500 uppercase tracking-wider">Descrição</th>
                </tr>
              </thead>
              <tbody>
                <FieldRow name="hours_by_user" type="array" desc='[{ user_name, hours }] — Horas por executor' />
                <FieldRow name="tasks_by_user" type="array" desc='[{ user_name, tasks }] — Tarefas por executor' />
                <FieldRow name="hours_by_category" type="array" desc='[{ category, hours }] — Horas por categoria' />
                <FieldRow name="hours_by_workflow_step" type="array" desc='[{ step, hours }] — Horas por etapa do fluxo' />
                <FieldRow name="task_status_mix" type="object" desc='{ em_execucao, pausado, concluido } — Contagem de tarefas por status' />
              </tbody>
            </table>
          </div>
        </section>

        {/* Examples */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Exemplos</h2>
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-zinc-400 mb-2">Consultar apenas KPIs</h3>
              <CodeBlock code={exampleKPIs} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-zinc-400 mb-2">Dados brutos + KPIs (padrão)</h3>
              <CodeBlock code={exampleAll} />
            </div>
            <div>
              <h3 className="text-sm font-medium text-zinc-400 mb-2">Apenas dados brutos</h3>
              <CodeBlock code={exampleRaw} />
            </div>
          </div>
        </section>

        {/* Response example */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Exemplo de Resposta</h2>
          <CodeBlock code={responseExample} language="json" />
        </section>

        {/* Errors */}
        <section>
          <h2 className="text-xl font-semibold mb-4">Respostas de Erro</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3 bg-zinc-900 border border-zinc-800 rounded-lg p-4">
              <Badge variant="outline" className="border-red-500/30 text-red-400 text-xs shrink-0 mt-0.5">401</Badge>
              <div>
                <p className="text-sm font-medium text-zinc-200">Não autorizado</p>
                <code className="text-xs text-zinc-500 mt-1 block">{"{ \"error\": \"Unauthorized...\" }"}</code>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-zinc-900 border border-zinc-800 rounded-lg p-4">
              <Badge variant="outline" className="border-amber-500/30 text-amber-400 text-xs shrink-0 mt-0.5">400</Badge>
              <div>
                <p className="text-sm font-medium text-zinc-200">Parâmetros inválidos</p>
                <code className="text-xs text-zinc-500 mt-1 block">{"{ \"error\": \"Missing required query params...\" }"}</code>
              </div>
            </div>
            <div className="flex items-start gap-3 bg-zinc-900 border border-zinc-800 rounded-lg p-4">
              <Badge variant="outline" className="border-zinc-500/30 text-zinc-400 text-xs shrink-0 mt-0.5">500</Badge>
              <div>
                <p className="text-sm font-medium text-zinc-200">Erro interno</p>
                <code className="text-xs text-zinc-500 mt-1 block">{"{ \"error\": \"Mensagem descritiva\" }"}</code>
              </div>
            </div>
          </div>
        </section>

        {/* Formulas */}
        <section className="pb-16">
          <h2 className="text-xl font-semibold mb-4">Fórmulas dos KPIs</h2>
          <Card className="bg-zinc-900 border-zinc-800">
            <CardContent className="pt-6 space-y-4 text-sm">
              <div>
                <p className="font-medium text-zinc-200">Eficiência Faturável</p>
                <code className="text-xs text-zinc-400">horas_produtivas / total_horas × 100</code>
                <p className="text-xs text-zinc-500 mt-1">Etapas produtivas: Criação, Revisão, Ajustes</p>
              </div>
              <div>
                <p className="font-medium text-zinc-200">Taxa de Refação</p>
                <code className="text-xs text-zinc-400">execuções_extras / total_execuções × 100</code>
              </div>
              <div>
                <p className="font-medium text-zinc-200">Horas Excedentes</p>
                <code className="text-xs text-zinc-400">Σ (logged - estimated) por tarefa, quando logged {">"} estimated</code>
              </div>
              <div>
                <p className="font-medium text-zinc-200">Saúde do Squad</p>
                <code className="text-xs text-zinc-400">30%×Faturável + 30%×(100-Refação) + 20%×Capacidade + 20%×(100-GapDays%)</code>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  );
}
