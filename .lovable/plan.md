

## Problema

O delay de 3-4 segundos ao salvar um deal vem do `fetchDeals` que roda no `refetchAll` após cada salvamento. Essa função faz **N+1 queries**: uma query para buscar todos os deals, e depois **uma query individual por deal** para buscar o nome do cliente e outra para buscar o nome do responsável. Se existem 10 deals, são 21 queries sequenciais.

## Solução

Substituir as N+1 queries individuais por **uma única query** usando joins do Supabase (select com relações), eliminando o `Promise.all` com queries individuais.

### Arquivo: `src/hooks/useMonetizacaoDeals.ts`

**Antes** (N+1 queries):
```typescript
const fetchDeals = async () => {
  const { data } = await supabase.from('monetizacao_deals').select('*');
  const dealsWithRelations = await Promise.all(data.map(async (deal) => {
    // 1 query por deal para client
    // 1 query por deal para responsavel
  }));
};
```

**Depois** (1 query):
```typescript
const fetchDeals = async () => {
  const { data } = await supabase
    .from('monetizacao_deals')
    .select('*, client:clients!client_id(name), responsavel:profiles!responsavel_id(name)')
    .order('created_at', { ascending: false });
  setDeals(data || []);
};
```

Isso reduz de ~21 queries (com 10 deals) para **1 única query**, eliminando o delay.

