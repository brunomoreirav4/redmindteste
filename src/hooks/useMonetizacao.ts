import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Monetizacao {
  id: string;
  mes: string;
  receita_total: number;
  mrr_ativo: number;
  clientes_total: number;
  created_at: string;
}

export interface Vendas {
  id: string;
  mes: string;
  tipo: string;
  valor: number;
  created_at: string;
}

export const useMonetizacao = () => {
  const [monetizacao, setMonetizacao] = useState<Monetizacao[]>([]);
  const [vendas, setVendas] = useState<Vendas[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchMonetizacao = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('monetizacao')
        .select('*')
        .order('mes', { ascending: false });

      if (error) throw error;
      setMonetizacao(data || []);
    } catch (error) {
      console.error('Erro ao buscar dados de monetização:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendas = async () => {
    try {
      const { data, error } = await (supabase as any)
        .from('vendas')
        .select('*')
        .order('mes', { ascending: false });

      if (error) throw error;
      setVendas(data || []);
    } catch (error) {
      console.error('Erro ao buscar vendas:', error);
    }
  };

  const getMonetizacaoStats = () => {
    const totalReceita = monetizacao.reduce((sum, item) => sum + (item.receita_total || 0), 0);
    const mrrAtual = monetizacao.length > 0 ? monetizacao[0].mrr_ativo || 0 : 0;
    const totalClientes = monetizacao.length > 0 ? monetizacao[0].clientes_total || 0 : 0;
    const ticketMedio = totalClientes > 0 ? totalReceita / totalClientes : 0;

    return { totalReceita, mrrAtual, totalClientes, ticketMedio };
  };

  const getVendasByTipo = () => {
    const tipos = ['Assessoria', 'Stack Digital', 'OneTime', 'Variável - Assessoria'];
    return tipos.map(tipo => ({
      tipo,
      valor: vendas.filter(venda => venda.tipo === tipo).reduce((sum, venda) => sum + venda.valor, 0),
      quantidade: vendas.filter(venda => venda.tipo === tipo).length,
    }));
  };

  useEffect(() => {
    fetchMonetizacao();
    fetchVendas();
  }, []);

  return {
    monetizacao,
    vendas,
    loading,
    refetch: () => { fetchMonetizacao(); fetchVendas(); },
    getMonetizacaoStats,
    getVendasByTipo,
  };
};
