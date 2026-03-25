import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Historico {
  id: string;
  evento: string;
  tipo: string;
  tabela_afetada?: string;
  registro_id?: string;
  usuario_id?: string;
  usuario_nome?: string;
  detalhes?: string;
  timestamp: string;
}

export const useHistorico = () => {
  const [historico, setHistorico] = useState<Historico[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchHistorico = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('historico_plataforma')
        .select('*')
        .order('timestamp', { ascending: false })
        .limit(100);

      if (error) throw error;
      setHistorico(data || []);
    } catch (error) {
      console.error('Erro ao buscar histórico:', error);
    } finally {
      setLoading(false);
    }
  };

  const addHistoricoEntry = async (
    evento: string,
    tipo: string,
    tabelaAfetada?: string,
    registroId?: string,
    detalhes?: any
  ) => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      const user = userData.user;

      const { error } = await (supabase as any)
        .from('historico_plataforma')
        .insert([{
          evento,
          tipo,
          tabela_afetada: tabelaAfetada,
          registro_id: registroId,
          usuario_id: user?.id,
          usuario_nome: user?.email || 'Sistema',
          detalhes: detalhes ? JSON.stringify(detalhes) : null,
        }]);

      if (error) throw error;
    } catch (error) {
      console.error('Erro ao adicionar entrada no histórico:', error);
    }
  };

  const getHistoricoByTipo = () => {
    const tipos = ['login', 'logout', 'criacao', 'edicao', 'exclusao', 'acesso'];
    return tipos.map(tipo => ({
      tipo,
      eventos: historico.filter(h => h.tipo === tipo),
      count: historico.filter(h => h.tipo === tipo).length,
    }));
  };

  const getHistoricoStats = () => {
    const total = historico.length;
    const logins = historico.filter(h => h.tipo === 'login').length;
    const criacoes = historico.filter(h => h.tipo === 'criacao').length;
    const edicoes = historico.filter(h => h.tipo === 'edicao').length;
    const exclusoes = historico.filter(h => h.tipo === 'exclusao').length;

    const usuariosUnicos = new Set(historico.map(h => h.usuario_nome)).size;

    return {
      total,
      logins,
      criacoes,
      edicoes,
      exclusoes,
      usuariosUnicos,
    };
  };

  const getHistoricoRecente = (limit: number = 10) => {
    return historico.slice(0, limit);
  };

  useEffect(() => {
    fetchHistorico();
  }, []);

  return {
    historico,
    loading,
    addHistoricoEntry,
    refetch: fetchHistorico,
    getHistoricoByTipo,
    getHistoricoStats,
    getHistoricoRecente,
  };
};
