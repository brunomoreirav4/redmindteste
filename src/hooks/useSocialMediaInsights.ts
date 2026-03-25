import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type SocialNetwork = 'Instagram' | 'TikTok' | 'LinkedIn' | 'YouTube';

export interface SocialMediaInsight {
  id: string;
  post_link: string;
  responsible_user_id: string;
  client_id: string;
  post_date: string;
  post_time: string;
  objective: 'Seguidores' | 'Engajamento' | 'Alcance' | 'Venda';
  content_type: 'Topo' | 'Meio' | 'Fundo';
  format: 'Carrossel' | 'Estático' | 'Vídeo';
  central_theme: string;
  social_network: SocialNetwork;
  youtube_type: string | null;
  followers_count: number | null;
  comments_count: number | null;
  saves_count: number | null;
  shares_count: number | null;
  useful_engagement: number | null;
  created_at: string;
  updated_at: string;
  // Joined
  client?: { id: string; name: string };
  responsible?: { name: string };
}

export interface CreateInsightData {
  post_link: string;
  responsible_user_id: string;
  client_id: string;
  post_date: string;
  post_time: string;
  objective: string;
  content_type: string;
  format: string;
  central_theme: string;
  social_network: string;
  youtube_type?: string | null;
}

export interface UpdateInsightData {
  post_link?: string;
  client_id?: string;
  post_date?: string;
  post_time?: string;
  objective?: string;
  content_type?: string;
  format?: string;
  central_theme?: string;
  social_network?: string;
  youtube_type?: string | null;
}

export interface UpdateMetricsData {
  followers_count?: number | null;
  comments_count?: number | null;
  saves_count?: number | null;
  shares_count?: number | null;
}

export const useSocialMediaInsights = () => {
  return useQuery({
    queryKey: ['social-media-insights'],
    queryFn: async (): Promise<SocialMediaInsight[]> => {
      const { data, error } = await (supabase as any)
        .from('social_media_insights')
        .select(`
          *,
          client:clients(id, name),
          responsible:profiles!social_media_insights_responsible_user_id_fkey(name)
        `)
        .order('post_date', { ascending: false });

      if (error) {
        // Fallback without join if FK doesn't exist
        const { data: fallback, error: err2 } = await (supabase as any)
          .from('social_media_insights')
          .select(`*, client:clients(id, name)`)
          .order('post_date', { ascending: false });
        if (err2) throw err2;
        return (fallback || []) as SocialMediaInsight[];
      }
      return (data || []) as SocialMediaInsight[];
    },
  });
};

export const useCreateInsight = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateInsightData) => {
      const { data: result, error } = await (supabase as any)
        .from('social_media_insights')
        .insert([data])
        .select(`*, client:clients(id, name)`)
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-media-insights'] });
      toast({ title: 'Sucesso', description: 'Insight registrado com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });
};

export const useUpdateInsight = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateInsightData }) => {
      const { data: result, error } = await (supabase as any)
        .from('social_media_insights')
        .update(data)
        .eq('id', id)
        .select(`*, client:clients(id, name)`)
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-media-insights'] });
      toast({ title: 'Sucesso', description: 'Insight atualizado com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });
};

export const useUpdateInsightMetrics = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateMetricsData }) => {
      const { data: result, error } = await (supabase as any)
        .from('social_media_insights')
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-media-insights'] });
      toast({ title: 'Sucesso', description: 'Métricas atualizadas com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });
};

export const useDeleteInsight = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('social_media_insights')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['social-media-insights'] });
      toast({ title: 'Sucesso', description: 'Insight excluído com sucesso!' });
    },
    onError: (error: any) => {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    },
  });
};
