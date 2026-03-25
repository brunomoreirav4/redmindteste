import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface EkyteUser {
  id: string;
  ekyte_id: string;
  name: string;
  email: string;
  monthly_salary: number;
  planned_monthly_hours: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function useEkyteUsers() {
  const queryClient = useQueryClient();
  const [isSyncing, setIsSyncing] = useState(false);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['ekyte-users'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ekyte_users' as any)
        .select('*')
        .order('name');
      if (error) throw error;
      return (data || []) as unknown as EkyteUser[];
    },
  });

  const syncUsers = useCallback(async () => {
    setIsSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke('sync-ekyte-users');
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      toast.success(`Sincronização concluída: ${data.upserted} usuários atualizados.`);
      queryClient.invalidateQueries({ queryKey: ['ekyte-users'] });
    } catch (err: any) {
      toast.error(err?.message || 'Erro ao sincronizar usuários do eKyte.');
    } finally {
      setIsSyncing(false);
    }
  }, [queryClient]);

  const updateMonthlySalary = useMutation({
    mutationFn: async ({ id, monthly_salary }: { id: string; monthly_salary: number }) => {
      const { error } = await supabase
        .from('ekyte_users' as any)
        .update({ monthly_salary, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ekyte-users'] });
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Erro ao salvar salário.');
    },
  });

  const updatePlannedHours = useMutation({
    mutationFn: async ({ id, planned_monthly_hours }: { id: string; planned_monthly_hours: number }) => {
      const { error } = await supabase
        .from('ekyte_users' as any)
        .update({ planned_monthly_hours, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ekyte-users'] });
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Erro ao salvar carga horária.');
    },
  });

  const toggleActive = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const { error } = await supabase
        .from('ekyte_users' as any)
        .update({ is_active, updated_at: new Date().toISOString() } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ekyte-users'] });
      toast.success('Status atualizado.');
    },
    onError: (err: any) => {
      toast.error(err?.message || 'Erro ao atualizar status.');
    },
  });

  return {
    users,
    isLoading,
    isSyncing,
    syncUsers,
    updateMonthlySalary,
    updatePlannedHours,
    toggleActive,
  };
}
