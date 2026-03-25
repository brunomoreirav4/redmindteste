import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ClientCreative, CreateClientCreativeData } from '@/types/creative';

export const useClientCreatives = (clientId: string) => {
  return useQuery({
    queryKey: ['client-creatives', clientId],
    queryFn: async (): Promise<ClientCreative[]> => {
      const { data, error } = await (supabase as any)
        .from('client_creatives')
        .select('*')
        .eq('client_id', clientId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []) as ClientCreative[];
    },
    enabled: !!clientId,
  });
};

export const useCreateClientCreative = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateClientCreativeData): Promise<ClientCreative> => {
      const { data: creative, error } = await (supabase as any)
        .from('client_creatives')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return creative as ClientCreative;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['client-creatives', data.client_id] });
    },
  });
};

export const useDeleteClientCreative = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, clientId }: { id: string; clientId: string }): Promise<void> => {
      const { error } = await (supabase as any)
        .from('client_creatives')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ['client-creatives', vars.clientId] });
    },
  });
};

export const uploadCreativeFile = async (
  file: File,
  clientId: string
): Promise<string> => {
  const fileExt = file.name.split('.').pop();
  const fileName = `${Date.now()}.${fileExt}`;
  const filePath = `${clientId}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('client-creatives')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false
    });

  if (uploadError) throw uploadError;

  const { data: { publicUrl } } = supabase.storage
    .from('client-creatives')
    .getPublicUrl(filePath);

  return publicUrl;
};
