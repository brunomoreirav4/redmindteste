import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Client, CreateClientData, UpdateClientData, ClientLink, KickoffAnswer, MeetingTranscription } from '@/types/client';

export const useClients = () => {
  return useQuery({
    queryKey: ['clients'],
    queryFn: async (): Promise<Client[]> => {
      const { data: clients, error } = await (supabase as any)
        .from('clients')
        .select(`
          *,
          client_links (*)
        `)
        .order('status', { ascending: false })
        .order('name');

      if (error) throw error;

      return (clients || []).map((client: any) => ({
        ...client,
        links: client.client_links || []
      }) as Client);
    },
  });
};

export const useCreateClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateClientData): Promise<Client> => {
      const { data: client, error } = await (supabase as any)
        .from('clients')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return client as Client;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
};

export const useUpdateClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateClientData }): Promise<Client> => {
      const { data: client, error } = await (supabase as any)
        .from('clients')
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return client as Client;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
};

export const useDeleteClient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await (supabase as any)
        .from('clients')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
};

export const useCreateClientLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { client_id: string; name: string; url: string }): Promise<ClientLink> => {
      const { data: link, error } = await (supabase as any)
        .from('client_links')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return link;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
};

export const useDeleteClientLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string): Promise<void> => {
      const { error } = await (supabase as any)
        .from('client_links')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
};

export const useCreateKickoffAnswer = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<KickoffAnswer, 'id' | 'created_at'>): Promise<KickoffAnswer> => {
      const { data: answer, error } = await (supabase as any)
        .from('client_kickoff_answers')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return answer as KickoffAnswer;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['kickoff-answers', data.client_id] });
    },
  });
};

export const useGetKickoffAnswers = (client_id: string) => {
  return useQuery({
    queryKey: ['kickoff-answers', client_id],
    queryFn: async (): Promise<KickoffAnswer[]> => {
      const { data, error } = await (supabase as any)
        .from('client_kickoff_answers')
        .select('*')
        .eq('client_id', client_id)
        .order('submission_date', { ascending: false });

      if (error) throw error;
      return (data || []) as KickoffAnswer[];
    },
    enabled: !!client_id,
  });
};

export const useGetTranscriptions = (client_id: string) => {
  return useQuery({
    queryKey: ['transcriptions', client_id],
    queryFn: async (): Promise<MeetingTranscription[]> => {
      const { data, error } = await (supabase as any)
        .from('client_transcriptions')
        .select('*')
        .eq('client_id', client_id)
        .order('meeting_date', { ascending: false });

      if (error) throw error;
      return (data || []) as MeetingTranscription[];
    },
    enabled: !!client_id,
  });
};

export const useCreateTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      client_id: string;
      title: string;
      meeting_date: string;
      transcript_text: string;
    }): Promise<MeetingTranscription> => {
      const { data: transcription, error } = await (supabase as any)
        .from('client_transcriptions')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return transcription as MeetingTranscription;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['transcriptions', data.client_id] });
    },
  });
};

export const useUpdateTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: {
      id: string;
      client_id: string;
      data: Pick<MeetingTranscription, 'title' | 'meeting_date' | 'transcript_text'>;
    }): Promise<MeetingTranscription> => {
      const { data: transcription, error } = await (supabase as any)
        .from('client_transcriptions')
        .update(params.data)
        .eq('id', params.id)
        .select()
        .single();

      if (error) throw error;
      return transcription as MeetingTranscription;
    },
    onSuccess: (data, vars) => {
      queryClient.invalidateQueries({ queryKey: ['transcriptions', vars.client_id] });
    },
  });
};

export const useDeleteTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (params: { id: string; client_id: string }): Promise<void> => {
      const { error } = await (supabase as any)
        .from('client_transcriptions')
        .delete()
        .eq('id', params.id);

      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['transcriptions', vars.client_id] });
    },
  });
};
