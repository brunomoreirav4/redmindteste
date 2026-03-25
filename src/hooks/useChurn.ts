import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Churn {
  id: string;
  mes: string;
  valor_churn: number;
  clientes_churn: number;
  taxa_churn: number;
  created_at: string;
}

export const useChurn = () => {
  const [churn, setChurn] = useState<Churn[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchChurn = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('churn')
        .select('*')
        .order('mes', { ascending: false });

      if (error) throw error;
      setChurn(data || []);
    } catch (error) {
      console.error('Erro ao buscar dados de churn:', error);
    } finally {
      setLoading(false);
    }
  };

  const getChurnStats = () => {
    const totalChurn = churn.reduce((sum, item) => sum + (item.valor_churn || 0), 0);
    const totalClientesChurn = churn.reduce((sum, item) => sum + (item.clientes_churn || 0), 0);
    const taxaMediaChurn = churn.length > 0 
      ? churn.reduce((sum, item) => sum + (item.taxa_churn || 0), 0) / churn.length
      : 0;

    const churnRecente = churn.slice(0, 6);
    
    return {
      totalChurn,
      totalClientesChurn,
      taxaMediaChurn,
      churnRecente,
    };
  };

  const getChurnTrend = () => {
    return churn.slice(0, 12).reverse().map(item => ({
      mes: new Date(item.mes).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }),
      valor: item.valor_churn || 0,
      taxa: item.taxa_churn || 0,
      clientes: item.clientes_churn || 0,
    }));
  };

  useEffect(() => {
    fetchChurn();
  }, []);

  return {
    churn,
    loading,
    refetch: fetchChurn,
    getChurnStats,
    getChurnTrend,
  };
};
