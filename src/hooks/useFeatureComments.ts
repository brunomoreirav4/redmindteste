import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface FeatureComment {
  id: string;
  feature_id: string;
  user_id: string;
  comment_text: string;
  created_at: string;
  user_name?: string;
}

export const useFeatureComments = (featureId: string) => {
  return useQuery({
    queryKey: ['feature-comments', featureId],
    queryFn: async (): Promise<FeatureComment[]> => {
      const { data: comments, error } = await (supabase as any)
        .from('feature_comments')
        .select('*')
        .eq('feature_id', featureId)
        .order('created_at', { ascending: false});

      if (error) throw error;
      
      if (!comments || comments.length === 0) return [];
      
      const userIds = [...new Set(comments.map((c: any) => c.user_id))];
      const { data: profiles } = await (supabase as any)
        .from('profiles')
        .select('user_id, name')
        .in('user_id', userIds);
      
      const profileMap = new Map(profiles?.map((p: any) => [p.user_id, p.name]) || []);
      
      return comments.map((comment: any) => ({
        ...comment,
        user_name: profileMap.get(comment.user_id) || 'Usuário Desconhecido'
      }));
    },
    enabled: !!featureId,
  });
};

export const useCreateFeatureComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: { feature_id: string; comment_text: string }): Promise<FeatureComment> => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) throw new Error('Usuário não autenticado');

      const { data: comment, error } = await (supabase as any)
        .from('feature_comments')
        .insert([{
          feature_id: data.feature_id,
          user_id: user.id,
          comment_text: data.comment_text
        }])
        .select()
        .single();

      if (error) throw error;
      
      const { data: profile } = await (supabase as any)
        .from('profiles')
        .select('name')
        .eq('user_id', user.id)
        .single();
      
      return {
        ...comment,
        user_name: profile?.name || 'Usuário Desconhecido'
      };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['feature-comments', data.feature_id] });
    },
  });
};
