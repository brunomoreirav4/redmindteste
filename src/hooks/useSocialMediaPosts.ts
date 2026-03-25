import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export type SocialMediaPost = {
  id: string;
  client_id?: string;
  title?: string;
  content?: string;
  platform?: string;
  status?: string;
  scheduled_date?: string;
  scheduled_time?: string;
  posted_at?: string;
  created_by?: string;
  created_at?: string;
  updated_at?: string;
  approved_by?: string;
  approved_at?: string;
  rejection_reason?: string;
  client?: { id: string; name: string };
  creative_link?: string;
  client_comments?: string;
  client_feedback_at?: string;
  copy?: string;
  info?: string;
  campaign?: string;
  editorial_theme?: string;
  post_type?: string;
  share_token?: string;
};

export const useSocialMediaPosts = () => {
  const [posts, setPosts] = useState<SocialMediaPost[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchPosts = async (clientId?: string, month?: string) => {
    setLoading(true);
    try {
      let query = (supabase as any)
        .from('social_media_posts')
        .select(`
          *,
          client:clients(id, name)
        `)
        .order('scheduled_date', { ascending: true });

      if (clientId) {
        query = query.eq('client_id', clientId);
      }

      if (month) {
        const startDate = new Date(month + '-01');
        const endDate = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0);
        query = query
          .gte('scheduled_date', startDate.toISOString().split('T')[0])
          .lte('scheduled_date', endDate.toISOString().split('T')[0]);
      }

      const { data, error } = await query;

      if (error) throw error;
      
      const now = new Date();
      const updatedPosts = data || [];
      
      for (const post of updatedPosts) {
        if (post.status === 'approved_scheduled') {
          const scheduledDateTime = new Date(`${post.scheduled_date}T${post.scheduled_time || '00:00:00'}`);
          if (scheduledDateTime < now) {
            await (supabase as any)
              .from('social_media_posts')
              .update({ status: 'late' })
              .eq('id', post.id);
            post.status = 'late';
          }
        }
      }
      
      setPosts(updatedPosts);
    } catch (error) {
      console.error('Erro ao buscar posts:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar posts de social media",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const createPost = async (postData: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const postToInsert = { ...postData, created_by: user?.id };
      
      if (postToInsert.scheduled_time === '') {
        postToInsert.scheduled_time = null;
      }
      
      const { data, error } = await (supabase as any)
        .from('social_media_posts')
        .insert([postToInsert])
        .select(`
          *,
          client:clients(id, name)
        `)
        .single();

      if (error) throw error;
      
      setPosts(prev => [...prev, data]);
      toast({
        title: "Sucesso",
        description: "Post criado com sucesso",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao criar post:', error);
      toast({
        title: "Erro",
        description: "Erro ao criar post",
        variant: "destructive",
      });
      throw error;
    }
  };

  const updatePost = async (id: string, updates: any) => {
    try {
      const { data, error } = await (supabase as any)
        .from('social_media_posts')
        .update(updates)
        .eq('id', id)
        .select(`
          *,
          client:clients(id, name)
        `)
        .single();

      if (error) throw error;
      
      setPosts(prev => prev.map(post => 
        post.id === id ? data : post
      ));
      
      toast({
        title: "Sucesso",
        description: "Post atualizado com sucesso",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao atualizar post:', error);
      toast({
        title: "Erro",
        description: "Erro ao atualizar post",
        variant: "destructive",
      });
      throw error;
    }
  };

  const deletePost = async (id: string) => {
    try {
      const { error } = await (supabase as any)
        .from('social_media_posts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setPosts(prev => prev.filter(post => post.id !== id));
      toast({
        title: "Sucesso",
        description: "Post excluído com sucesso",
      });
    } catch (error) {
      console.error('Erro ao excluir post:', error);
      toast({
        title: "Erro",
        description: "Erro ao excluir post",
        variant: "destructive",
      });
      throw error;
    }
  };

  const approvePost = async (id: string, clientComments?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const updateData: any = { 
        status: 'approved_scheduled',
        approved_by: user?.id,
        approved_at: new Date().toISOString()
      };

      if (clientComments) {
        updateData.client_comments = clientComments;
        updateData.client_feedback_at = new Date().toISOString();
      }
      
      const { data, error } = await (supabase as any)
        .from('social_media_posts')
        .update(updateData)
        .eq('id', id)
        .select(`
          *,
          client:clients(id, name)
        `)
        .single();

      if (error) throw error;
      
      setPosts(prev => prev.map(post => 
        post.id === id ? data : post
      ));
      
      toast({
        title: "Sucesso",
        description: "Post aprovado e agendado",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao aprovar post:', error);
      toast({
        title: "Erro",
        description: "Erro ao aprovar post",
        variant: "destructive",
      });
      throw error;
    }
  };

  const markAsPosted = async (id: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from('social_media_posts')
        .update({ status: 'posted' })
        .eq('id', id)
        .select(`
          *,
          client:clients(id, name)
        `)
        .single();

      if (error) throw error;
      
      setPosts(prev => prev.map(post => 
        post.id === id ? data : post
      ));
      
      toast({
        title: "Sucesso",
        description: "Post marcado como publicado",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao marcar post como publicado:', error);
      toast({
        title: "Erro",
        description: "Erro ao marcar post como publicado",
        variant: "destructive",
      });
      throw error;
    }
  };

  const rejectPost = async (id: string, reason?: string) => {
    try {
      const { data, error } = await (supabase as any)
        .from('social_media_posts')
        .update({ 
          status: 'rejected',
          rejection_reason: reason
        })
        .eq('id', id)
        .select(`
          *,
          client:clients(id, name)
        `)
        .single();

      if (error) throw error;
      
      setPosts(prev => prev.map(post => 
        post.id === id ? data : post
      ));
      
      toast({
        title: "Sucesso",
        description: "Post rejeitado",
      });
      
      return data;
    } catch (error) {
      console.error('Erro ao rejeitar post:', error);
      toast({
        title: "Erro",
        description: "Erro ao rejeitar post",
        variant: "destructive",
      });
      throw error;
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  return {
    posts,
    loading,
    refetch: fetchPosts,
    createPost,
    updatePost,
    deletePost,
    approvePost,
    rejectPost,
    markAsPosted,
  };
};
