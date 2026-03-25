import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface LeadFile {
  id: string;
  lead_id: string;
  file_name: string;
  file_url: string;
  file_type?: string;
  created_at: string;
  created_by?: string;
}

export const useLeadFiles = (leadId: string) => {
  return useQuery({
    queryKey: ['lead-files', leadId],
    queryFn: async (): Promise<LeadFile[]> => {
      const { data, error } = await (supabase as any)
        .from('lead_files')
        .select('*')
        .eq('lead_id', leadId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as LeadFile[];
    },
    enabled: !!leadId,
  });
};

export const useCreateLeadFile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (fileData: Omit<LeadFile, 'id' | 'created_at'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await (supabase as any)
        .from('lead_files')
        .insert([{ ...fileData, created_by: user?.id }])
        .select()
        .single();

      if (error) throw error;
      return data as LeadFile;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-files', data.lead_id] });
      toast.success('Arquivo adicionado com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao adicionar arquivo:', error);
      toast.error('Erro ao adicionar arquivo');
    },
  });
};

export const useDeleteLeadFile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ fileId, leadId }: { fileId: string; leadId: string }) => {
      const { error } = await (supabase as any)
        .from('lead_files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;
      return { fileId, leadId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-files', data.leadId] });
      toast.success('Arquivo removido com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao remover arquivo:', error);
      toast.error('Erro ao remover arquivo');
    },
  });
};