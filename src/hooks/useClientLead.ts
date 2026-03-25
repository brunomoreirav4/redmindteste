import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface LeadBasicInfo {
  id: string;
  nome: string;
  empresa: string;
  status: string;
}

export const useClientLead = (clientId: string) => {
  return useQuery({
    queryKey: ['client-lead', clientId],
    queryFn: async (): Promise<LeadBasicInfo | null> => {
      // Primeiro, tenta buscar lead diretamente vinculado ao cliente
      const { data: directLead, error: directError } = await (supabase as any)
        .from('leads')
        .select('id, nome, empresa, status')
        .eq('client_id', clientId)
        .maybeSingle();

      if (directLead) {
        return directLead;
      }

      // Se não encontrou, busca através da venda (sales.lead_id)
      const { data: sale, error: saleError } = await (supabase as any)
        .from('sales')
        .select('lead_id')
        .eq('client_id', clientId)
        .not('lead_id', 'is', null)
        .limit(1)
        .maybeSingle();

      if (sale?.lead_id) {
        const { data: leadFromSale } = await (supabase as any)
          .from('leads')
          .select('id, nome, empresa, status')
          .eq('id', sale.lead_id)
          .maybeSingle();

        if (leadFromSale) {
          return leadFromSale;
        }
      }

      return null;
    },
    enabled: !!clientId,
  });
};
