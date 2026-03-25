import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface LeadLink {
  id: string;
  lead_id: string;
  name: string;
  url: string;
  created_at: string;
}

export const useLeadLinks = (leadId: string) => {
  return useQuery({
    queryKey: ['lead-links', leadId],
    queryFn: async (): Promise<LeadLink[]> => {
      const { data, error } = await (supabase as any)
        .from('lead_links')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as LeadLink[];
    },
    enabled: !!leadId,
  });
};

export const useCreateLeadLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (linkData: Omit<LeadLink, 'id' | 'created_at'>) => {
      const { data, error } = await (supabase as any)
        .from('lead_links')
        .insert([linkData])
        .select()
        .single();

      if (error) throw error;
      return data as LeadLink;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-links', data.lead_id] });
      toast.success('Link adicionado com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao adicionar link:', error);
      toast.error('Erro ao adicionar link');
    },
  });
};

export const useDeleteLeadLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ linkId, leadId }: { linkId: string; leadId: string }) => {
      const { error } = await (supabase as any)
        .from('lead_links')
        .delete()
        .eq('id', linkId);

      if (error) throw error;
      return { linkId, leadId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-links', data.leadId] });
      toast.success('Link removido com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao remover link:', error);
      toast.error('Erro ao remover link');
    },
  });
};