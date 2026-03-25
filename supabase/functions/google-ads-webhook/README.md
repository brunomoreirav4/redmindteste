# Google Ads Webhook

Webhook para receber e sincronizar dados do Google Ads com o sistema.

## Endpoint

```
POST https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/google-ads-webhook
```

## Autenticação

**JWT:** Desabilitado (endpoint público)

## Headers

```
Content-Type: application/json
```

## Payload

O webhook aceita um objeto único ou um array de objetos.

### Campos Suportados

| Campo | Tipo | Obrigatório | Descrição |
|-------|------|-------------|-----------|
| `accountId` ou `account_id` | string | ✅ Sim | ID da conta Google Ads |
| `accountName` ou `account_name` | string | Não | Nome da conta |
| `campaignId` ou `campaign_id` | string | Não | ID da campanha |
| `campaignName` ou `campaign_name` | string | Não | Nome da campanha |
| `adGroupId` ou `ad_group_id` | string | Não | ID do grupo de anúncios |
| `adGroupName` ou `ad_group_name` | string | Não | Nome do grupo de anúncios |
| `adId` ou `ad_id` | string | Não | ID do anúncio |
| `adName` ou `ad_name` | string | Não | Nome do anúncio |
| `date` | string | ✅ Sim | Data no formato YYYY-MM-DD |
| `impressions` | number | Não | Número de impressões |
| `clicks` | number | Não | Número de cliques |
| `cost` ou `spend` | number | Não | Valor gasto (em reais) |
| `conversions` | number | Não | Número de conversões |
| `ctr` | number | Não | Taxa de cliques (%) |
| `cpc` | number | Não | Custo por clique |
| `cost_per_conversion` | number | Não | Custo por conversão |

### Formato Alternativo (com dimensions/metrics)

O webhook também aceita o formato com objetos `dimensions` e `metrics` separados:

```json
{
  "dimensions": {
    "accountId": "123456789",
    "accountName": "Minha Conta",
    "campaignId": "987654321",
    "campaignName": "Campanha Principal",
    "date": "2025-12-03"
  },
  "metrics": {
    "impressions": 1500,
    "clicks": 45,
    "cost": 150.50,
    "conversions": 3,
    "ctr": 3.0,
    "cpc": 3.34
  }
}
```

## Exemplos de Payload

### Objeto Único (Flat)

```json
{
  "accountId": "123456789",
  "accountName": "Minha Conta Google Ads",
  "campaignId": "987654321",
  "campaignName": "Campanha de Vendas",
  "adGroupId": "111222333",
  "adGroupName": "Grupo Principal",
  "date": "2025-12-03",
  "impressions": 1500,
  "clicks": 45,
  "cost": 150.50,
  "conversions": 3,
  "ctr": 3.0,
  "cpc": 3.34,
  "cost_per_conversion": 50.17
}
```

### Array de Objetos

```json
[
  {
    "accountId": "123456789",
    "campaignId": "987654321",
    "campaignName": "Campanha 1",
    "date": "2025-12-01",
    "impressions": 1000,
    "clicks": 30,
    "cost": 100.00,
    "conversions": 2
  },
  {
    "accountId": "123456789",
    "campaignId": "987654322",
    "campaignName": "Campanha 2",
    "date": "2025-12-01",
    "impressions": 2000,
    "clicks": 60,
    "cost": 200.00,
    "conversions": 5
  }
]
```

## Resposta

### Sucesso (200)

```json
{
  "success": true,
  "message": "Processed 2 insights",
  "inserted": 1,
  "updated": 1,
  "skipped": 0
}
```

### Erro de JSON Inválido (400)

```json
{
  "error": "Invalid JSON body"
}
```

### Erro Interno (500)

```json
{
  "error": "Mensagem de erro"
}
```

## Comportamento

1. **Vinculação com Cliente**: O webhook busca automaticamente o cliente pelo campo `id_google_ads` na tabela `clients`. Se encontrar, vincula os dados ao cliente.

2. **Upsert**: Se já existir um registro com a mesma combinação de `date`, `account_id` e `campaign_id`, o registro é **atualizado**. Caso contrário, um novo registro é **inserido**.

3. **Campos Obrigatórios**: Registros sem `accountId` ou `date` são ignorados (skipped).

## Exemplo com cURL

```bash
curl -X POST \
  'https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/google-ads-webhook' \
  -H 'Content-Type: application/json' \
  -d '{
    "accountId": "123456789",
    "accountName": "Minha Conta",
    "campaignId": "987654321",
    "campaignName": "Campanha Principal",
    "date": "2025-12-03",
    "impressions": 1500,
    "clicks": 45,
    "cost": 150.50,
    "conversions": 3
  }'
```

## Integração com Make (Integromat)

Para integrar com Make:

1. Use o módulo **HTTP > Make a request**
2. Configure:
   - **URL**: `https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/google-ads-webhook`
   - **Method**: POST
   - **Headers**: `Content-Type: application/json`
   - **Body type**: Raw
   - **Content type**: JSON
   - **Request content**: Mapeie os campos do Google Ads para o formato esperado

## Tabela de Destino

Os dados são salvos na tabela `google_ads_insights` com os seguintes campos:

| Campo | Tipo |
|-------|------|
| id | uuid |
| client_id | uuid (FK para clients) |
| account_id | text |
| account_name | text |
| campaign_id | text |
| campaign_name | text |
| ad_group_id | text |
| ad_group_name | text |
| ad_id | text |
| ad_name | text |
| date | date |
| impressions | integer |
| clicks | integer |
| spend | numeric |
| conversions | numeric |
| ctr | numeric |
| cpc | numeric |
| cost_per_conversion | numeric |
| created_at | timestamp |
