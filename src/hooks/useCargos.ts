import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface Cargo {
  id: string;
  nome: string;
  descricao?: string;
}

export function useCargos() {
  return useQuery({
    queryKey: ['cargos'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cargos')
        .select('id, nome, descricao')
        .eq('ativo', true)
        .order('nome');
      
      if (error) throw error;
      return data as Cargo[];
    },
  });
}
