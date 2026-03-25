# API de Informações do Cliente

## Visão Geral

Esta API permite buscar informações completas de um cliente da plataforma, organizadas em cards temáticos.

## Endpoint

```
GET https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/get-client-info
```

## Autenticação

A API requer autenticação via header `apikey`:

```
apikey: YOUR_SUPABASE_ANON_KEY
```

## Parâmetros

### Query Parameters

| Parâmetro | Tipo | Obrigatório | Descrição |
|-----------|------|-------------|-----------|
| client_id | UUID | Sim | ID único do cliente |

## Exemplo de Requisição

### cURL

```bash
curl -X GET \
  'https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/get-client-info?client_id=CLIENT_ID' \
  -H 'apikey: YOUR_SUPABASE_ANON_KEY'
```

### JavaScript (Fetch)

```javascript
const clientId = 'CLIENT_ID';
const supabaseUrl = 'https://ionlemhsdfuymbonojwe.supabase.co';
const supabaseKey = 'YOUR_SUPABASE_ANON_KEY';

const response = await fetch(
  `${supabaseUrl}/functions/v1/get-client-info?client_id=${clientId}`,
  {
    headers: {
      'apikey': supabaseKey,
    }
  }
);

const data = await response.json();
console.log(data);
```

### Supabase Client

```javascript
import { supabase } from '@/integrations/supabase/client';

const { data, error } = await supabase.functions.invoke('get-client-info', {
  body: { client_id: 'CLIENT_ID' }
});
```

## Códigos de Resposta

| Código | Descrição | Exemplo |
|--------|-----------|---------|
| 200 | Sucesso | Informações do cliente retornadas com sucesso |
| 400 | Parâmetro ausente | `client_id` não foi fornecido |
| 404 | Cliente não encontrado | ID do cliente inválido ou inexistente |
| 500 | Erro interno | Erro inesperado no servidor |
