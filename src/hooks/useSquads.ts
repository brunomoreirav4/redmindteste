import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import type { Squad, SquadWithMembers, CreateSquadData, UpdateSquadData } from "@/types/squad";

export function useSquads() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: squads, isLoading } = useQuery({
    queryKey: ["squads"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("squads")
        .select("*")
        .order("name");

      if (error) throw error;
      return data as Squad[];
    },
  });

  const { data: squadsWithMembers } = useQuery({
    queryKey: ["squads-with-members"],
    queryFn: async () => {
      const { data: squadsData, error: squadsError } = await (supabase as any)
        .from("squads")
        .select("*")
        .order("name");

      if (squadsError) throw squadsError;

      const squadsWithMembersData = await Promise.all(
        squadsData.map(async (squad: any) => {
          const { data: membersData, error: membersError } = await (supabase as any)
            .from("squad_members")
            .select("user_id")
            .eq("squad_id", squad.id);

          if (membersError) throw membersError;

          const userIds = membersData.map((m: any) => m.user_id);
          
          if (userIds.length === 0) {
            return { ...squad, members: [] };
          }

          const { data: usersData, error: usersError } = await (supabase as any)
            .from("profiles")
            .select("user_id, name, email")
            .in("user_id", userIds);

          if (usersError) throw usersError;

          return {
            ...squad,
            members: usersData,
          };
        })
      );

      return squadsWithMembersData as SquadWithMembers[];
    },
  });

  const createSquad = useMutation({
    mutationFn: async (data: CreateSquadData) => {
      const { data: squadData, error: squadError } = await (supabase as any)
        .from("squads")
        .insert({
          name: data.name,
          description: data.description,
        })
        .select()
        .single();

      if (squadError) throw squadError;

      if (data.member_ids.length > 0) {
        const { error: membersError } = await (supabase as any)
          .from("squad_members")
          .insert(
            data.member_ids.map((user_id) => ({
              squad_id: squadData.id,
              user_id,
            }))
          );

        if (membersError) throw membersError;
      }

      return squadData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["squads"] });
      queryClient.invalidateQueries({ queryKey: ["squads-with-members"] });
      toast({
        title: "Squad criado",
        description: "O squad foi criado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao criar squad",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateSquad = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateSquadData }) => {
      const { error: squadError } = await (supabase as any)
        .from("squads")
        .update({
          name: data.name,
          description: data.description,
        })
        .eq("id", id);

      if (squadError) throw squadError;

      if (data.member_ids !== undefined) {
        const { error: deleteError } = await (supabase as any)
          .from("squad_members")
          .delete()
          .eq("squad_id", id);

        if (deleteError) throw deleteError;

        if (data.member_ids.length > 0) {
          const { error: membersError } = await (supabase as any)
            .from("squad_members")
            .insert(
              data.member_ids.map((user_id) => ({
                squad_id: id,
                user_id,
              }))
            );

          if (membersError) throw membersError;
        }
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["squads"] });
      queryClient.invalidateQueries({ queryKey: ["squads-with-members"] });
      toast({
        title: "Squad atualizado",
        description: "O squad foi atualizado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao atualizar squad",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteSquad = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any).from("squads").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["squads"] });
      queryClient.invalidateQueries({ queryKey: ["squads-with-members"] });
      toast({
        title: "Squad deletado",
        description: "O squad foi deletado com sucesso.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Erro ao deletar squad",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    squads,
    squadsWithMembers,
    isLoading,
    createSquad,
    updateSquad,
    deleteSquad,
  };
}
