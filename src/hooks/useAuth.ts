import { useState, useEffect } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isEditor, setIsEditor] = useState(false);
  const [isClient, setIsClient] = useState(false);
  const [clientId, setClientId] = useState<string | undefined>(undefined);
  const [isClientLinked, setIsClientLinked] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        if (session?.user) {
          setTimeout(() => {
            checkAdminStatus(session.user.id);
            checkEditorStatus(session.user.id);
            checkClientStatus(session.user.id);
          }, 0);
        } else {
          setIsAdmin(false);
          setIsEditor(false);
          setIsClient(false);
          setClientId(undefined);
        }
        
        setLoading(false);
      }
    );

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        setTimeout(() => {
          checkAdminStatus(session.user.id);
          checkEditorStatus(session.user.id);
          checkClientStatus(session.user.id);
        }, 0);
      }
      
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkAdminStatus = async (userId: string) => {
    try {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      
      setIsAdmin(!!data);
    } catch (error) {
      console.error('Error checking admin status:', error);
    }
  };

  const checkEditorStatus = async (userId: string) => {
    try {
      // Check via user_roles table instead of RPC with invalid role
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();
      
      // Check if role is 'coordenador' which may act as editor
      setIsEditor(data?.role === 'coordenador' || data?.role === 'admin');
    } catch (error) {
      console.error('Error checking editor status:', error);
      setIsEditor(false);
    }
  };

  const checkClientStatus = async (userId: string) => {
    try {
      // Check if user has client role via client_users table
      const { data: clientUser } = await (supabase as any)
        .from('client_users')
        .select('client_id')
        .eq('user_id', userId)
        .maybeSingle();
      
      if (clientUser?.client_id) {
        setIsClient(true);
        setClientId(clientUser.client_id);
        setIsClientLinked(true);
      } else {
        setIsClient(false);
        setClientId(undefined);
        setIsClientLinked(false);
      }
    } catch (error) {
      console.error('Error checking client status:', error);
      setIsClient(false);
      setClientId(undefined);
      setIsClientLinked(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      toast({
        title: 'Erro no login',
        description: error.message,
        variant: 'destructive',
      });
      setLoading(false);
      return { error };
    }

    // Verificar se o usuário está aprovado
    const { data: profile } = await (supabase as any)
      .from('profiles')
      .select('approved')
      .eq('user_id', (await supabase.auth.getUser()).data.user?.id)
      .single();

    if (profile && !profile.approved) {
      await supabase.auth.signOut();
      toast({
        title: 'Acesso negado',
        description: 'Sua conta ainda não foi aprovada pelo administrador.',
        variant: 'destructive',
      });
      setLoading(false);
      return { error: new Error('Conta não aprovada') };
    }

    return { error: null };
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) {
      toast({
        title: 'Erro ao sair',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  return {
    user,
    session,
    loading,
    isAdmin,
    isEditor,
    isClient,
    clientId,
    isClientLinked,
    signIn,
    signOut,
  };
};
