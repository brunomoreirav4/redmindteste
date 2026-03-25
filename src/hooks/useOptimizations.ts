import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { OptimizationFormConfig, OptimizationSubmission } from '@/types/optimization';

export const useOptimizationConfigs = () => {
  return useQuery({
    queryKey: ['optimization-configs'],
    queryFn: async (): Promise<OptimizationFormConfig[]> => {
      const { data, error } = await (supabase as any)
        .from('optimization_form_config')
        .select('*')
        .eq('is_active', true)
        .order('platform');

      if (error) throw error;
      return (data || []) as OptimizationFormConfig[];
    },
  });
};

export const useOptimizationConfig = (platform: 'Meta' | 'Google') => {
  return useQuery({
    queryKey: ['optimization-config', platform],
    queryFn: async (): Promise<OptimizationFormConfig | null> => {
      const { data, error } = await (supabase as any)
        .from('optimization_form_config')
        .select('*')
        .eq('platform', platform)
        .eq('is_active', true)
        .single();

      if (error) throw error;
      return data as OptimizationFormConfig;
    },
    enabled: !!platform,
  });
};

export const useOptimizationSubmissions = (filters?: {
  startDate?: string;
  endDate?: string;
  clientId?: string;
  platform?: string;
  responsibleUserId?: string;
  approvalStatus?: string;
  approverId?: string;
}) => {
  return useQuery({
    queryKey: ['optimization-submissions', filters],
    queryFn: async (): Promise<OptimizationSubmission[]> => {
      let query = (supabase as any)
        .from('optimization_submissions')
        .select('*')
        .order('submission_date', { ascending: false });

      if (filters?.startDate && filters.startDate !== '') {
        const start = new Date(`${filters.startDate}T00:00:00`);
        query = query.gte('submission_date', start.toISOString());
      }
      if (filters?.endDate && filters.endDate !== '') {
        const end = new Date(`${filters.endDate}T23:59:59.999`);
        query = query.lte('submission_date', end.toISOString());
      }
      
      if (filters?.clientId && filters.clientId !== '' && filters.clientId !== 'all') {
        query = query.eq('client_id', filters.clientId);
      }
      if (filters?.platform && filters.platform !== '' && filters.platform !== 'all') {
        query = query.eq('platform', filters.platform);
      }
      if (filters?.responsibleUserId && filters.responsibleUserId !== '' && filters.responsibleUserId !== 'all') {
        query = query.eq('responsible_user_id', filters.responsibleUserId);
      }
      if (filters?.approvalStatus && filters.approvalStatus !== '' && filters.approvalStatus !== 'all') {
        query = query.eq('approval_status', filters.approvalStatus);
      }
      if (filters?.approverId && filters.approverId !== '' && filters.approverId !== 'all') {
        query = query.eq('approver_id', filters.approverId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as OptimizationSubmission[];
    },
  });
};

export const useCreateOptimizationSubmission = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<OptimizationSubmission, 'id' | 'created_at' | 'updated_at' | 'submission_date' | 'approval_status'>) => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) throw authError || new Error('Usuário não autenticado');
      const payload = {
        ...data,
        responsible_user_id: (data as any).responsible_user_id ?? authData.user.id,
        approver_id: (data as any).approver_id || null,
        approval_status: 'Pendente' as const,
      };

      const { data: submission, error } = await (supabase as any)
        .from('optimization_submissions')
        .insert([payload])
        .select()
        .single();

      if (error) throw error;
      return submission;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['optimization-submissions'] });
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
    },
  });
};

export const usePendingApprovals = (approverId?: string) => {
  return useQuery({
    queryKey: ['pending-approvals', approverId],
    queryFn: async (): Promise<OptimizationSubmission[]> => {
      let query = (supabase as any)
        .from('optimization_submissions')
        .select('*')
        .eq('approval_status', 'Pendente')
        .order('created_at', { ascending: false });

      if (approverId) {
        query = query.eq('approver_id', approverId);
      }

      const { data, error } = await query;

      if (error) throw error;
      return (data || []) as OptimizationSubmission[];
    },
    enabled: !!approverId,
  });
};

export const useApproveOptimization = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) throw authError || new Error('Usuário não autenticado');
      const { data, error } = await (supabase as any)
        .from('optimization_submissions')
        .update({
          approval_status: 'Aprovado',
          approved_at: new Date().toISOString(),
          approver_id: authData.user.id,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['optimization-submissions'] });
    },
  });
};

export const useRejectOptimization = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, rejection_reason }: { id: string; rejection_reason: string }) => {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData?.user) throw authError || new Error('Usuário não autenticado');
      const { data, error } = await (supabase as any)
        .from('optimization_submissions')
        .update({
          approval_status: 'Reprovado',
          rejection_reason,
          approved_at: new Date().toISOString(),
          approver_id: authData.user.id,
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-approvals'] });
      queryClient.invalidateQueries({ queryKey: ['optimization-submissions'] });
    },
  });
};
