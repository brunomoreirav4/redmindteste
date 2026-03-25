import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { AIUsageLog, UserAILimits } from '@/types/ai';

export interface AIUsageLogWithDetails extends AIUsageLog {
  user_name?: string;
  client_name?: string;
}

export const useAIUsageLogs = (userId?: string) => {
  return useQuery({
    queryKey: ['ai-usage-logs', userId],
    queryFn: async (): Promise<AIUsageLogWithDetails[]> => {
      let query = (supabase as any)
        .from('ai_usage_logs')
        .select(`
          *,
          profiles!ai_usage_logs_user_id_fkey(name),
          clients!ai_usage_logs_client_id_fkey(name)
        `)
        .order('created_at', { ascending: false })
        .limit(100);

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query;
      if (error) throw error;
      
      // Map the nested data to flat structure
      return (data || []).map((log: any) => ({
        ...log,
        user_name: log.profiles?.name || null,
        client_name: log.clients?.name || null,
      })) as AIUsageLogWithDetails[];
    },
    enabled: true,
  });
};

export const useUserAILimits = (userId?: string) => {
  return useQuery({
    queryKey: ['user-ai-limits', userId],
    queryFn: async (): Promise<UserAILimits | null> => {
      if (!userId) return null;

      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('monthly_token_limit, current_month_usage, usage_reset_date')
        .eq('id', userId)
        .maybeSingle();

      if (error) throw error;
      return data as UserAILimits | null;
    },
    enabled: !!userId,
  });
};

export const useCurrentUserAILimits = () => {
  return useQuery({
    queryKey: ['current-user-ai-limits'],
    queryFn: async (): Promise<UserAILimits | null> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('monthly_token_limit, current_month_usage, usage_reset_date')
        .eq('id', user.id)
        .maybeSingle();

      if (error) throw error;
      return data as UserAILimits | null;
    },
  });
};

export const useUpdateUserAILimit = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ userId, limit }: { userId: string; limit: number }) => {
      const { error } = await (supabase as any)
        .from('profiles')
        .update({ monthly_token_limit: limit })
        .eq('id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-ai-limits'] });
      queryClient.invalidateQueries({ queryKey: ['current-user-ai-limits'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
};

export const useAllUsersWithAIUsage = () => {
  return useQuery({
    queryKey: ['users-with-ai-usage'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('profiles')
        .select('id, name, email, monthly_token_limit, current_month_usage, usage_reset_date')
        .order('name');

      if (error) throw error;
      return data || [];
    },
  });
};

export const useAIUsageStats = () => {
  return useQuery({
    queryKey: ['ai-usage-stats'],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from('ai_usage_logs')
        .select('provider, total_tokens, cost_estimate')
        .gte('created_at', new Date(new Date().setDate(1)).toISOString());

      if (error) throw error;

      const stats = {
        totalTokens: 0,
        totalCost: 0,
        byProvider: {} as Record<string, { tokens: number; cost: number }>,
      };

      (data || []).forEach((log: any) => {
        stats.totalTokens += log.total_tokens || 0;
        stats.totalCost += log.cost_estimate || 0;

        if (!stats.byProvider[log.provider]) {
          stats.byProvider[log.provider] = { tokens: 0, cost: 0 };
        }
        stats.byProvider[log.provider].tokens += log.total_tokens || 0;
        stats.byProvider[log.provider].cost += log.cost_estimate || 0;
      });

      return stats;
    },
  });
};
