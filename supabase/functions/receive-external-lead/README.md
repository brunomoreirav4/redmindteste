# Webhook de Entrada — Receber Leads Externos

## Visão Geral

Este endpoint recebe leads de CRMs ou sistemas externos e os cadastra automaticamente no RedMind. Leads criados por este webhook **não disparam o webhook de saída**, evitando loops.

---

## Endpoint

```
POST https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/receive-external-lead
```

**Método:** `POST`  
**Content-Type:** `application/json`  
**Autenticação:** Nenhuma (endpoint público)

---

## Payload de Entrada

| Campo              | Tipo     | Obrigatório | Descrição                                      |
|--------------------|----------|-------------|-------------------------------------------------|
| `contact_name`     | `string` | Sim*        | Nome do contato                                 |
| `phone_number`     | `string` | Sim*        | Telefone com código do país (ex: `+5511999999999`) |
| `event`            | `string` | Não         | Tipo do evento (ex: `automation_webhook`)       |
| `conversation_id`  | `string` | Não         | ID da conversa no CRM                           |
| `stage_id`         | `string` | Não         | ID do estágio no CRM                            |
| `stage_name`       | `string` | Não         | Nome do estágio (usado como status do lead)     |
| `assigned_to`      | `string` | Não         | ID do responsável no CRM                        |
| `organization_id`  | `string` | Não         | ID/Nome da organização (usado como empresa)     |
| `timestamp`        | `string` | Não         | Data/hora no formato ISO 8601                   |
| `variables`        | `object` | Não         | Variáveis adicionais do CRM                     |

> \* Pelo menos um entre `contact_name` ou `phone_number` é obrigatório.

### Exemplo de Payload

```json
{
  "event": "automation_webhook",
  "conversation_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "phone_number": "+5511999887766",
  "contact_name": "João Silva",
  "stage_id": "f1e2d3c4-b5a6-7890-fedc-ba0987654321",
  "stage_name": "Reunião Agendada",
  "assigned_to": "98765432-abcd-efgh-ijkl-mnopqrstuvwx",
  "organization_id": "Empresa XYZ",
  "timestamp": "2026-02-10T14:30:00Z",
  "variables": {
    "utm_source": "google",
    "campanha": "black-friday"
  }
}
```

---

## Respostas

### ✅ Lead criado com sucesso — `201 Created`

```json
{
  "message": "Lead criado com sucesso",
  "lead_id": "uuid-do-lead-criado",
  "duplicate": false
}
```

### ✅ Lead já existe (duplicado por telefone) — `200 OK`

```json
{
  "message": "Lead já existe",
  "lead_id": "uuid-do-lead-existente",
  "duplicate": true
}
```

### ❌ Campos obrigatórios ausentes — `400 Bad Request`

```json
{
  "error": "contact_name ou phone_number é obrigatório"
}
```

### ❌ Erro interno — `500 Internal Server Error`

```json
{
  "error": "mensagem do erro"
}
```

---

## Mapeamento de Campos

| Campo do Payload    | Campo no RedMind       | Valor padrão                 |
|---------------------|------------------------|------------------------------|
| `contact_name`      | `nome`                 | —                            |
| `phone_number`      | `telefone`             | —                            |
| `organization_id`   | `empresa`              | `""` (vazio)                 |
| `stage_name`        | `status`               | `"Tentativa de Contato"`     |
| —                   | `origin`               | `"Outbound"`                 |
| —                   | `origem_especifica`    | `"CRM Externo"`              |
| —                   | `origem_externa`       | `true`                       |

---

## Anti-Loop

Leads criados por este webhook recebem a flag `origem_externa = true`. O sistema do RedMind verifica essa flag antes de disparar webhooks de saída:

- **`origem_externa = true`** → Webhook de saída **NÃO é disparado**
- **`origem_externa = false`** (padrão) → Webhook de saída é disparado normalmente

Isso garante que leads importados de CRMs externos não gerem notificações de volta ao CRM de origem.

---

## Deduplicação

Antes de criar um novo lead, o endpoint verifica se já existe um lead com o mesmo `telefone`. Se existir, retorna o ID do lead existente sem criar duplicata.

---

## Exemplo com cURL

```bash
curl -X POST \
  https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/receive-external-lead \
  -H "Content-Type: application/json" \
  -d '{
    "contact_name": "Maria Santos",
    "phone_number": "+5521988776655",
    "stage_name": "Reunião Agendada",
    "organization_id": "Tech Corp"
  }'
```

---

## Exemplo com JavaScript/Fetch

```javascript
const response = await fetch(
  'https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/receive-external-lead',
  {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contact_name: 'Maria Santos',
      phone_number: '+5521988776655',
      stage_name: 'Reunião Agendada',
      organization_id: 'Tech Corp'
    })
  }
);

const data = await response.json();
console.log(data);
// { message: "Lead criado com sucesso", lead_id: "...", duplicate: false }
```
