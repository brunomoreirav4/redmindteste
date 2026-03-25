# eKyte Performance API

API pública para consultar dados de performance e KPIs do eKyte.

## Endpoint

```
GET https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/ekyte-performance-api
```

## Autenticação

Envie sua API Key em um dos seguintes headers:

```
x-api-key: SUA_CHAVE_API
```

ou

```
Authorization: Bearer SUA_CHAVE_API
```

## Query Parameters

| Parâmetro    | Tipo   | Obrigatório | Descrição                                                                 |
|-------------|--------|-------------|---------------------------------------------------------------------------|
| `date_start` | string | ✅ Sim      | Data inicial no formato `YYYY-MM-DD`                                       |
| `date_end`   | string | ✅ Sim      | Data final no formato `YYYY-MM-DD`                                         |
| `include`    | string | Não         | O que retornar: `raw` (só dados brutos), `kpis` (só métricas), `all` (ambos). Padrão: `all` |

## Resposta

### Estrutura geral

```json
{
  "period": {
    "date_start": "2026-03-01",
    "date_end": "2026-03-15"
  },
  "generated_at": "2026-03-16T12:00:00.000Z",
  "total_records": 245,
  "data": [ ... ],
  "kpis": { ... },
  "aggregations": { ... }
}
```

### Campos de `data` (Dados Brutos)

Cada registro representa um apontamento de horas no eKyte.

| Campo             | Tipo   | Descrição                                          |
|-------------------|--------|----------------------------------------------------|
| `squad_id`        | string | ID do squad/workspace                              |
| `user_role`       | string | Função do executor                                 |
| `logged_hours`    | number | Horas apontadas                                    |
| `estimated_hours` | number | Horas estimadas da tarefa                          |
| `task_status`     | string | `em_execucao`, `pausado` ou `concluido`            |
| `task_category`   | string | Categoria da tarefa (grupo do tipo de tarefa)      |
| `workflow_step`   | string | Etapa do fluxo (Briefing, Criação, Revisão, etc.)  |
| `user_id`         | string | ID do executor no eKyte                            |
| `user_name`       | string | Nome do executor                                   |
| `user_email`      | string | E-mail do executor                                 |
| `task_id`         | string | ID da tarefa                                       |
| `task_name`       | string | Nome da tarefa                                     |
| `date`            | string | Data do apontamento (YYYY-MM-DD)                   |
| `step_executions` | number | Nº de execuções da etapa (>1 = refação)            |
| `hourly_rate`     | number | Custo/hora do executor (se disponível)             |

### Campos de `kpis`

| Campo                | Tipo   | Descrição                                                  |
|----------------------|--------|------------------------------------------------------------|
| `billable_efficiency`| number | % de horas em etapas produtivas (Criação, Revisão, Ajustes)|
| `rework_rate`        | number | % de execuções que são refação                             |
| `excess_hours.total` | number | Total de horas excedentes (acima do estimado)              |
| `excess_hours.percent`| number | % das horas logadas que são excedentes                    |
| `squad_health.score` | number | Score de saúde do squad (0-100)                            |
| `squad_health.label` | string | Excelente (≥75), Moderada (≥50), Crítica (<50)             |
| `total_logged_hours` | number | Total de horas apontadas no período                        |
| `total_estimated_hours`| number | Total de horas estimadas                                 |
| `unique_users`       | number | Nº de usuários com apontamentos                           |
| `total_tasks`        | number | Nº de tarefas únicas                                      |
| `period_business_days`| number | Dias úteis no período                                     |

### Campos de `aggregations`

| Campo                  | Tipo   | Descrição                            |
|------------------------|--------|--------------------------------------|
| `hours_by_user`        | array  | `[{ user_name, hours }]`            |
| `tasks_by_user`        | array  | `[{ user_name, tasks }]`            |
| `hours_by_category`    | array  | `[{ category, hours }]`             |
| `hours_by_workflow_step`| array | `[{ step, hours }]`                  |
| `task_status_mix`      | object | `{ em_execucao, pausado, concluido }`|

## Exemplos

### Consultar KPIs do mês

```bash
curl -X GET \
  'https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/ekyte-performance-api?date_start=2026-03-01&date_end=2026-03-15&include=kpis' \
  -H 'x-api-key: SUA_CHAVE_API'
```

### Consultar dados brutos + KPIs

```bash
curl -X GET \
  'https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/ekyte-performance-api?date_start=2026-03-01&date_end=2026-03-15' \
  -H 'x-api-key: SUA_CHAVE_API'
```

### Apenas dados brutos

```bash
curl -X GET \
  'https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/ekyte-performance-api?date_start=2026-03-01&date_end=2026-03-15&include=raw' \
  -H 'Authorization: Bearer SUA_CHAVE_API'
```

## Respostas de Erro

### 401 - Não autorizado

```json
{ "error": "Unauthorized. Provide a valid API key via x-api-key header or Bearer token." }
```

### 400 - Parâmetros inválidos

```json
{ "error": "Missing required query params: date_start, date_end (YYYY-MM-DD)" }
```

### 500 - Erro interno

```json
{ "error": "Mensagem descritiva do erro" }
```

## Fórmulas dos KPIs

- **Eficiência Faturável**: `horas_produtivas / total_horas × 100` (etapas: Criação, Revisão, Ajustes)
- **Taxa de Refação**: `execuções_extras / total_execuções × 100`
- **Horas Excedentes**: Soma de `(logged - estimated)` por tarefa, quando `logged > estimated`
- **Saúde do Squad**: `30%×Faturável + 30%×(100-Refação) + 20%×Capacidade + 20%×(100-GapDays%)`
