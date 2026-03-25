import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface Features {
  id: string;
  titulo: string;
  descricao?: string;
  status: string;
  tipo: string;
  prioridade?: string;
  anexo_url?: string;
  solicitante_id?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
  versao?: string;
  responsavel?: string;
  responsavel_execucao_id?: string;
  impacto?: string;
  motivo_rejeicao?: string;
}

export const useFeatures = () => {
  const [features, setFeatures] = useState<Features[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchFeatures = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('features')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setFeatures(data || []);
    } catch (error) {
      console.error('Erro ao buscar features:', error);
    } finally {
      setLoading(false);
    }
  };

  const uploadAttachment = async (file: File, userId: string): Promise<string> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('feature-attachments')
      .upload(fileName, file);

    if (error) throw error;

    const { data: urlData } = supabase.storage
      .from('feature-attachments')
      .getPublicUrl(fileName);

    return urlData.publicUrl;
  };

  const createFeature = async (
    featureData: any,
    attachmentFile?: File
  ): Promise<Features | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('Usuário não autenticado');

      let anexo_url = null;
      if (attachmentFile) {
        anexo_url = await uploadAttachment(attachmentFile, user.id);
      }

      const { data, error } = await (supabase as any)
        .from('features')
        .insert([{
          ...featureData,
          created_by: user.id,
          solicitante_id: user.id,
          anexo_url
        }])
        .select('*')
        .single();

      if (error) throw error;
      
      setFeatures(prev => [data, ...prev]);
      
      return data;
    } catch (error) {
      console.error('Erro ao criar feature:', error);
      throw error;
    }
  };

  const updateFeature = async (
    id: string,
    updates: any,
    attachmentFile?: File
  ): Promise<Features | null> => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('Usuário não autenticado');

      let anexo_url = updates.anexo_url;
      if (attachmentFile) {
        anexo_url = await uploadAttachment(attachmentFile, user.id);
      }

      const { data, error } = await (supabase as any)
        .from('features')
        .update({
          ...updates,
          anexo_url
        })
        .eq('id', id)
        .select('*')
        .single();

      if (error) throw error;

      setFeatures(prev => prev.map(feature => feature.id === id ? data : feature));
      
      return data;
    } catch (error) {
      console.error('Erro ao atualizar feature:', error);
      throw error;
    }
  };

  const deleteFeature = async (id: string): Promise<void> => {
    try {
      const { error } = await (supabase as any)
        .from('features')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setFeatures(prev => prev.filter(feature => feature.id !== id));
    } catch (error) {
      console.error('Erro ao deletar feature:', error);
      throw error;
    }
  };

  const getFeaturesByStatus = () => {
    const statuses = ['em_analise', 'em_desenvolvimento', 'testando', 'lancado'];
    return statuses.map(status => ({
      status,
      features: features.filter(f => f.status === status),
      count: features.filter(f => f.status === status).length,
    }));
  };

  const getFeaturesByTipo = () => {
    const tipos = ['feature', 'melhoria', 'bugfix'];
    return tipos.map(tipo => ({
      tipo,
      features: features.filter(f => f.tipo === tipo),
      count: features.filter(f => f.tipo === tipo).length,
    }));
  };

  const getFeatureStats = () => {
    const total = features.length;
    const lancadas = features.filter(f => f.status === 'lancado').length;
    const emDesenvolvimento = features.filter(f => f.status === 'em_desenvolvimento').length;
    const emAnalise = features.filter(f => f.status === 'em_analise').length;

    return {
      total,
      lancadas,
      emDesenvolvimento,
      emAnalise,
      percentualConcluido: total > 0 ? ((lancadas / total) * 100).toFixed(1) : '0',
    };
  };

  useEffect(() => {
    fetchFeatures();
  }, []);

  return {
    features,
    loading,
    createFeature,
    updateFeature,
    deleteFeature,
    refetch: fetchFeatures,
    getFeaturesByStatus,
    getFeaturesByTipo,
    getFeatureStats,
  };
};
