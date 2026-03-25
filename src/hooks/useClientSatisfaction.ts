import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ClientSatisfaction, ClientSatisfactionWithClient } from "@/types/satisfaction";
import { toast } from "sonner";

export const useClientSatisfaction = () => {
  const queryClient = useQueryClient();

  const { data: satisfactions = [], isLoading } = useQuery({
    queryKey: ["client-satisfaction"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("client_satisfaction")
        .select(`
          *,
          clients!inner(name)
        `)
        .order("survey_date", { ascending: false });

      if (error) throw error;

      return (data || []).map((item: any) => ({
        ...item,
        client_name: item.clients?.name,
      })) as ClientSatisfactionWithClient[];
    },
  });

  const createSatisfaction = useMutation({
    mutationFn: async (satisfaction: Omit<ClientSatisfaction, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await (supabase as any)
        .from("client_satisfaction")
        .insert(satisfaction)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-satisfaction"] });
      toast.success("Pesquisa de satisfação adicionada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao adicionar pesquisa de satisfação");
      console.error(error);
    },
  });

  const updateSatisfaction = useMutation({
    mutationFn: async ({ id, ...satisfaction }: Partial<ClientSatisfaction> & { id: string }) => {
      const { data, error } = await (supabase as any)
        .from("client_satisfaction")
        .update(satisfaction)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-satisfaction"] });
      toast.success("Pesquisa de satisfação atualizada com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao atualizar pesquisa de satisfação");
      console.error(error);
    },
  });

  const deleteSatisfaction = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("client_satisfaction")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["client-satisfaction"] });
      toast.success("Pesquisa de satisfação excluída com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao excluir pesquisa de satisfação");
      console.error(error);
    },
  });

  return {
    satisfactions,
    isLoading,
    createSatisfaction,
    updateSatisfaction,
    deleteSatisfaction,
  };
};
