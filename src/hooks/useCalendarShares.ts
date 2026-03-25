import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface CalendarShare {
  id: string;
  client_id: string;
  share_token: string;
  created_by: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export const useCalendarShares = () => {
  const [shares, setShares] = useState<CalendarShare[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchShares = async () => {
    setLoading(true);
    try {
      const { data, error } = await (supabase as any)
        .from('calendar_shares')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setShares(data || []);
    } catch (error) {
      console.error('Erro ao buscar compartilhamentos:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar compartilhamentos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createShare = async (clientId: string, expiresAt?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      // Verificar se já existe um compartilhamento ativo para este cliente
      const { data: existingShare } = await (supabase as any)
        .from('calendar_shares')
        .select('*')
        .eq('client_id', clientId)
        .eq('is_active', true)
        .single();

      if (existingShare) {
        return existingShare;
      }
      
      const shareData = {
        client_id: clientId,
        created_by: user?.id,
        expires_at: expiresAt,
        is_active: true
      };

      const { data, error } = await (supabase as any)
        .from('calendar_shares')
        .insert([shareData])
        .select()
        .single();

      if (error) throw error;
      
      setShares(prev => [data, ...prev]);
      toast({
        title: "Sucesso",
        description: "Link de compartilhamento criado",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao criar compartilhamento:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar compartilhamento",
        variant: "destructive",
      });
      throw error;
    }
  };

  const deactivateShare = async (id: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from('calendar_shares')
        .update({ is_active: false })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      
      setShares(prev => prev.map(share => 
        share.id === id ? data : share
      ));
      
      toast({
        title: "Sucesso",
        description: "Compartilhamento desativado",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao desativar compartilhamento:', error);
      toast({
        title: "Erro",
        description: "Erro ao desativar compartilhamento",
        variant: "destructive",
      });
      throw error;
    }
  };

  const getShareByToken = async (token: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from('calendar_shares')
        .select(`
          *,
          client:clients(id, name)
        `)
        .eq('share_token', token)
        .eq('is_active', true)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Erro ao buscar compartilhamento por token:', error);
      return null;
    }
  };

  useEffect(() => {
    fetchShares();
  }, []);

  return {
    shares,
    loading,
    refetch: fetchShares,
    createShare,
    deactivateShare,
    getShareByToken,
  };
};
