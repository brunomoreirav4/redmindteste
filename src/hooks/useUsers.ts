import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { UserWithRole, CreateUserData, UserRole } from '@/types/auth';

export const useUsers = () => {
  return useQuery({
    queryKey: ['users'],
    queryFn: async (): Promise<UserWithRole[]> => {
      // Fetch all profiles without joins
      const { data: profiles, error: profilesError } = await (supabase as any)
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      const usersWithRoles = await Promise.all(
        (profiles || []).map(async (profile: any) => {
          const { data: roles } = await (supabase as any)
            .from('user_roles')
            .select('*')
            .eq('user_id', profile.user_id);

          const filteredRoles = (roles || []).filter((role: any) => 
            ['admin', 'editor', 'leitor', 'cliente'].includes(role.role)
          ) as UserRole[];

          let clientId: string | undefined;
          let clientName: string | undefined;
          const isClient = filteredRoles.some(role => role.role === 'cliente');
          
          if (isClient) {
            const { data: clientUser } = await (supabase as any)
              .from('client_users')
              .select('client_id')
              .eq('user_id', profile.user_id)
              .maybeSingle();
            clientId = clientUser?.client_id;
            if (clientId) {
              const { data: client } = await (supabase as any)
                .from('clients')
                .select('name')
                .eq('id', clientId)
                .maybeSingle();
              clientName = client?.name;
            }
          }

          return {
            ...profile,
            roles: filteredRoles,
            isAdmin: filteredRoles.some(role => role.role === 'admin'),
            isClient,
            clientId,
            clientName,
          };
        })
      );

      return usersWithRoles as any;
    },
  });
};

export const useCreateUser = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userData: CreateUserData) => {
      const { data, error } = await supabase.functions.invoke('create-user', {
        body: {
          email: userData.email,
          password: userData.password,
          name: userData.name,
          cpf: userData.cpf,
          setor: userData.setor,
          cargo: userData.cargo,
          role: userData.role,
          seniority: userData.seniority || null,
          current_level_id: userData.current_level_id || null,
        },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'Usuário criado',
        description: 'Usuário criado com sucesso!',
      });
    },
    onError: (error: any) => {
      const message = error?.context?.body?.error || error?.message || 'Erro desconhecido';
      toast({
        title: 'Erro ao criar usuário',
        description: message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteUser = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke('delete-user', {
        body: { userId },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users'] });
      await queryClient.refetchQueries({ queryKey: ['users'] });
      toast({
        title: 'Usuário deletado',
        description: 'Usuário deletado com sucesso!',
      });
    },
    onError: (error: any) => {
      const message = error?.context?.body?.error || error?.message || 'Erro desconhecido';
      toast({
        title: 'Erro ao deletar usuário',
        description: message,
        variant: 'destructive',
      });
    },
  });
};

export const useApproveUser = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { error } = await (supabase as any)
        .from('profiles')
        .update({
          approved: true,
          approved_by: (await supabase.auth.getUser()).data.user?.id,
          approved_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'Usuário aprovado',
        description: 'Usuário aprovado com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao aprovar usuário',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ userId, updates }: { 
      userId: string; 
      updates: { 
        name?: string; 
        email?: string; 
        cpf?: string; 
        setor?: 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado'; 
        cargo?: string;
        role?: string;
        current_seniority_level_id?: string;
        ramal_3c?: string;
      } 
    }) => {
      const profileUpdates: any = {};
      if (updates.name) profileUpdates.name = updates.name;
      if (updates.email) profileUpdates.email = updates.email;
      if (updates.cpf !== undefined) profileUpdates.cpf = updates.cpf;
      if (updates.setor) profileUpdates.setor = updates.setor;
      if (updates.cargo) profileUpdates.cargo = updates.cargo;
      if (updates.current_seniority_level_id !== undefined) profileUpdates.current_seniority_level_id = updates.current_seniority_level_id;
      if (updates.ramal_3c !== undefined) profileUpdates.ramal_3c = updates.ramal_3c ? parseInt(updates.ramal_3c) : null;

      if (Object.keys(profileUpdates).length > 0) {
        const { error: profileError } = await (supabase as any)
          .from('profiles')
          .update(profileUpdates)
          .eq('user_id', userId);

        if (profileError) throw profileError;
      }

      if (updates.role) {
        const { error: roleError } = await (supabase as any)
          .rpc('update_user_role', {
            _target_user_id: userId,
            _new_role: updates.role
          });

        if (roleError) throw roleError;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'Usuário atualizado',
        description: 'Usuário atualizado com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao atualizar usuário',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useConfirmUserEmail = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (userId: string) => {
      const { data, error } = await supabase.functions.invoke('confirm-user-email', {
        body: { userId },
      });

      if (error) throw error;
      if (data.error) throw new Error(data.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast({
        title: 'Email confirmado',
        description: 'Email do usuário confirmado com sucesso!',
      });
    },
    onError: (error: any) => {
      const message = error?.context?.body?.error || error?.message || 'Erro desconhecido';
      toast({
        title: 'Erro ao confirmar email',
        description: message,
        variant: 'destructive',
      });
    },
  });
};
