import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export const useProcessTranscription = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (transcriptionId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-transcription`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            transcription_id: transcriptionId,
            user_id: user.id,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro ao processar transcrição');
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transcriptions'] });
      toast.success('Transcrição vetorizada com sucesso!');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao vetorizar transcrição');
    },
  });
};

export const useProcessAllTranscriptions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (clientId: string) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Fetch all unprocessed transcriptions for this client
      const { data: transcriptions, error } = await (supabase as any)
        .from('client_transcriptions')
        .select('id')
        .eq('client_id', clientId)
        .eq('is_vectorized', false);

      if (error) throw error;

      if (!transcriptions || transcriptions.length === 0) {
        return { processed: 0 };
      }

      let processed = 0;
      for (const transcription of transcriptions) {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-transcription`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
            body: JSON.stringify({
              transcription_id: transcription.id,
              user_id: user.id,
            }),
          }
        );

        if (response.ok) {
          processed++;
        }
      }

      return { processed, total: transcriptions.length };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['transcriptions'] });
      if (data.processed > 0) {
        toast.success(`${data.processed} transcrições vetorizadas!`);
      } else {
        toast.info('Nenhuma transcrição para processar');
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao processar transcrições');
    },
  });
};

// Vetorizar TODAS as transcrições de TODOS os clientes
export const useProcessAllClientsTranscriptions = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (_?: undefined) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      // Buscar TODAS as transcrições não vetorizadas de todos os clientes
      const { data: transcriptions, error } = await (supabase as any)
        .from('client_transcriptions')
        .select('id, client_id')
        .eq('is_vectorized', false);

      if (error) throw error;

      if (!transcriptions || transcriptions.length === 0) {
        return { processed: 0, total: 0, byClient: {} };
      }

      const total = transcriptions.length;
      let processed = 0;
      const byClient: Record<string, number> = {};

      for (const transcription of transcriptions) {
        try {
          const response = await fetch(
            `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/process-transcription`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
              },
              body: JSON.stringify({
                transcription_id: transcription.id,
                user_id: user.id,
              }),
            }
          );

          if (response.ok) {
            processed++;
            byClient[transcription.client_id] = (byClient[transcription.client_id] || 0) + 1;
          }
        } catch (e) {
          console.error('Error processing transcription:', transcription.id, e);
        }
      }

      return { processed, total, byClient };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['transcriptions'] });
      const clientCount = Object.keys(data.byClient).length;
      if (data.processed > 0) {
        toast.success(`${data.processed} transcrições vetorizadas de ${clientCount} cliente(s)!`);
      } else {
        toast.info('Nenhuma transcrição pendente para vetorizar');
      }
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erro ao processar transcrições');
    },
  });
};
