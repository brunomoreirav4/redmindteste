import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface ClientUser {
  id: string;
  user_id: string;
  client_id: string;
  client?: {
    id: string;
    name: string;
    logo_url?: string;
  };
}

export const useClientAuth = () => {
  const [clientData, setClientData] = useState<ClientUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchClientData();
  }, []);

  const fetchClientData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        setClientData(null);
        setLoading(false);
        return;
      }

      const { data: clientUser, error } = await (supabase as any)
        .from('client_users')
        .select(`
          *,
          client:clients(id, name, logo_url)
        `)
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Erro ao buscar dados do cliente:', error);
        setClientData(null);
      } else {
        setClientData(clientUser);
      }
    } catch (error) {
      console.error('Erro ao buscar dados do cliente:', error);
      setClientData(null);
    } finally {
      setLoading(false);
    }
  };

  return {
    clientData,
    loading,
    refetch: fetchClientData,
    isClient: !!clientData
  };
};
