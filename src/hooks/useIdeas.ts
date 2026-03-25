import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { IdeaWithProfile, CreateIdeaData, UpdateIdeaData } from '@/types/idea';

export const useIdeas = () => {
  return useQuery({
    queryKey: ['ideas'],
    queryFn: async (): Promise<IdeaWithProfile[]> => {
      try {
        const { data, error } = await (supabase as any)
          .from('ideas')
          .select('*')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Erro ao buscar ideias:', error);
          throw new Error('Falha ao carregar ideias. Por favor, tente novamente.');
        }

        // Fetch client names and squad names
        const ideas = (data || []) as any[];
        
        const clientIds = [...new Set(ideas.filter(i => i.client_id).map(i => i.client_id))];
        const squadIds = [...new Set(ideas.filter(i => i.squad_id).map(i => i.squad_id))];

        let clientMap: Record<string, string> = {};
        let squadMap: Record<string, string> = {};

        if (clientIds.length > 0) {
          const { data: clients } = await (supabase as any)
            .from('clients')
            .select('id, name')
            .in('id', clientIds);
          if (clients) {
            clientMap = Object.fromEntries(clients.map((c: any) => [c.id, c.name]));
          }
        }

        if (squadIds.length > 0) {
          const { data: squads } = await (supabase as any)
            .from('squads')
            .select('id, name')
            .in('id', squadIds);
          if (squads) {
            squadMap = Object.fromEntries(squads.map((s: any) => [s.id, s.name]));
          }
        }

        return ideas.map(idea => ({
          ...idea,
          links: idea.links || [],
          client_name: idea.client_id ? clientMap[idea.client_id] || null : null,
          squad_name: idea.squad_id ? squadMap[idea.squad_id] || null : null,
        })) as IdeaWithProfile[];
      } catch (error) {
        console.error('Erro na query de ideias:', error);
        throw error;
      }
    },
    retry: 2,
    retryDelay: 1000,
  });
};

export const useCreateIdea = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ ideaData, file }: { ideaData: CreateIdeaData; file?: File }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('Usuário não autenticado');

      let attachmentUrl = ideaData.attachment_url;

      if (file) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}-${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('idea-attachments')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('idea-attachments')
          .getPublicUrl(filePath);

        attachmentUrl = publicUrl;
      }

      const { data, error } = await (supabase as any)
        .from('ideas')
        .insert({
          title: ideaData.title,
          description: ideaData.description || null,
          status: ideaData.status || 'ideia',
          priority: ideaData.priority || 'media',
          assigned_to: ideaData.assigned_to || null,
          attachment_url: attachmentUrl || null,
          client_id: ideaData.client_id || null,
          squad_id: ideaData.squad_id || null,
          expected_completion_date: ideaData.expected_completion_date || null,
          links: ideaData.links || [],
          created_by: user.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ideas'] });
      toast({
        title: 'Ideia criada',
        description: 'Ideia criada com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao criar ideia',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateIdea = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data, file }: { id: string; data: UpdateIdeaData; file?: File }) => {
      let attachmentUrl = data.attachment_url;

      if (file) {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Usuário não autenticado');

        const fileExt = file.name.split('.').pop();
        const fileName = `${user.id}-${Date.now()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('idea-attachments')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('idea-attachments')
          .getPublicUrl(filePath);

        attachmentUrl = publicUrl;
      }

      const updatePayload: any = { ...data };
      if (attachmentUrl !== undefined) updatePayload.attachment_url = attachmentUrl;

      const { data: idea, error } = await (supabase as any)
        .from('ideas')
        .update(updatePayload)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return idea;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ideas'] });
      toast({
        title: 'Ideia atualizada',
        description: 'Ideia atualizada com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao atualizar ideia',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteIdea = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('ideas')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ideas'] });
      toast({
        title: 'Ideia deletada',
        description: 'Ideia deletada com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao deletar ideia',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};
