import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface LeadTranscription {
  id: string;
  lead_id: string;
  title: string;
  meeting_date: string;
  transcript_text: string;
  is_vectorized: boolean;
  created_at: string;
  created_by?: string;
}

export const useLeadTranscriptions = (leadId: string) => {
  return useQuery({
    queryKey: ['lead-transcriptions', leadId],
    queryFn: async (): Promise<LeadTranscription[]> => {
      const { data, error } = await (supabase as any)
        .from('lead_transcriptions')
        .select('*')
        .eq('lead_id', leadId)
        .order('meeting_date', { ascending: false });

      if (error) throw error;
      return (data || []) as LeadTranscription[];
    },
    enabled: !!leadId,
  });
};

export const useCreateLeadTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transcriptionData: Omit<LeadTranscription, 'id' | 'created_at' | 'is_vectorized'>) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { data, error } = await (supabase as any)
        .from('lead_transcriptions')
        .insert([{ ...transcriptionData, created_by: user?.id, is_vectorized: false }])
        .select()
        .single();

      if (error) throw error;
      return data as LeadTranscription;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-transcriptions', data.lead_id] });
      toast.success('Transcrição adicionada com sucesso!');
    },
    onError: (error: any) => {
      console.error('Erro ao adicionar transcrição:', error);
      toast.error('Erro ao adicionar transcrição');
    },
  });
};

export const useUpdateLeadTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, leadId, ...updateData }: { id: string; leadId: string } & Partial<LeadTranscription>) => {
      const { data, error } = await (supabase as any)
        .from('lead_transcriptions')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return { ...data, leadId } as LeadTranscription & { leadId: string };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-transcriptions', data.leadId] });
      toast.success('Transcrição atualizada!');
    },
    onError: (error: any) => {
      console.error('Erro ao atualizar transcrição:', error);
      toast.error('Erro ao atualizar transcrição');
    },
  });
};

export const useDeleteLeadTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ transcriptionId, leadId }: { transcriptionId: string; leadId: string }) => {
      const { error } = await (supabase as any)
        .from('lead_transcriptions')
        .delete()
        .eq('id', transcriptionId);

      if (error) throw error;
      return { transcriptionId, leadId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['lead-transcriptions', data.leadId] });
      toast.success('Transcrição removida!');
    },
    onError: (error: any) => {
      console.error('Erro ao remover transcrição:', error);
      toast.error('Erro ao remover transcrição');
    },
  });
};