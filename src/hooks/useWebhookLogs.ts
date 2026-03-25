import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface WebhookLog {
  id: string;
  lead_id: string | null;
  lead_name: string | null;
  action: string;
  status: string;
  status_code: number | null;
  error_message: string | null;
  payload: any;
  created_at: string;
}

export const useWebhookLogs = () => {
  const [logs, setLogs] = useState<WebhookLog[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('webhook_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      console.error('[useWebhookLogs] Erro ao buscar logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const createLog = async (logData: {
    lead_id?: string;
    lead_name?: string;
    action: string;
    status: string;
    status_code?: number;
    error_message?: string;
    payload?: any;
  }) => {
    try {
      const { error } = await supabase
        .from('webhook_logs')
        .insert([logData]);

      if (error) throw error;
    } catch (error) {
      console.error('[useWebhookLogs] Erro ao criar log:', error);
    }
  };

  useEffect(() => {
    fetchLogs();

    const channel = supabase
      .channel('webhook-logs-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'webhook_logs' },
        (payload) => {
          setLogs(prev => [payload.new as WebhookLog, ...prev].slice(0, 1000));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    logs,
    loading,
    createLog,
    refetch: fetchLogs,
  };
};

// Função helper para registrar logs de webhook (pode ser usada fora do hook)
export const logWebhook = async (logData: {
  lead_id?: string;
  lead_name?: string;
  action: string;
  status: string;
  status_code?: number;
  error_message?: string;
  payload?: any;
}) => {
  try {
    const { error } = await supabase
      .from('webhook_logs')
      .insert([logData]);

    if (error) throw error;
  } catch (error) {
    console.error('[logWebhook] Erro ao criar log:', error);
  }
};
