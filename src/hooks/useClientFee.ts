import { useMemo } from 'react';
import { useSales } from './useSales';
import { useMonetizacaoDeals } from './useMonetizacaoDeals';
import { useChurnRecords } from './useChurnRecords';

export const useClientFee = (clientId: string | undefined) => {
  const { data: sales = [] } = useSales({});
  const { deals } = useMonetizacaoDeals();
  const { churnRecords } = useChurnRecords();

  const calculatedFee = useMemo(() => {
    if (!clientId) return 0;

    // 1. Fee inicial da venda
    const clientSales = sales.filter(s => s.client_id === clientId);
    const initialFee = clientSales.reduce((sum, s) => sum + (s.fee_value || 0), 0);

    // 2. Monetizações recorrentes ganhas
    const wonRecurringDeals = deals.filter(
      d => d.client_id === clientId && 
           d.status?.toLowerCase() === 'ganho' && 
           d.tipo_monetizacao === 'Recorrente'
    );
    const monetizacaoRecorrente = wonRecurringDeals.reduce(
      (sum, d) => sum + (d.fee_value || 0), 
      0
    );

    // 3. Subtrair downsells
    const clientDownsells = churnRecords.filter(
      c => c.client_id === clientId && c.tipo === 'downsell'
    );
    const totalDownsell = clientDownsells.reduce(
      (sum, c) => sum + (c.valor || 0), 
      0
    );

    return initialFee + monetizacaoRecorrente - totalDownsell;
  }, [clientId, sales, deals, churnRecords]);

  return { calculatedFee };
};
