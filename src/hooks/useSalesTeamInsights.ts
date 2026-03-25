import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface SalesTeamInsight {
  id: string;
  user_id: string;
  data: string;
  num_ligacoes: number;
  tempo_linha_minutos: number;
  leads_conectados_ligacao: number;
  leads_conectados_whatsapp: number;
  follow_ligacao: number;
  follow_whatsapp: number;
  reunioes_agendadas: number;
  reunioes_realizadas: number;
  noshow: number;
  vendas: number;
  created_at: string;
  updated_at: string;
  // joined
  user_name?: string;
}

export interface CreateSalesTeamInsight {
  data: string;
  num_ligacoes: number;
  tempo_linha_minutos: number;
  leads_conectados_ligacao: number;
  leads_conectados_whatsapp: number;
  follow_ligacao: number;
  follow_whatsapp: number;
  reunioes_agendadas: number;
  reunioes_realizadas: number;
  noshow: number;
  vendas: number;
}

export const useSalesTeamInsights = (filters?: {
  startDate?: string;
  endDate?: string;
  userId?: string;
}) => {
  return useQuery({
    queryKey: ["sales-team-insights", filters],
    queryFn: async () => {
      let query = (supabase as any)
        .from("sales_team_insights")
        .select("*")
        .order("data", { ascending: false });

      if (filters?.startDate) {
        query = query.gte("data", filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte("data", filters.endDate);
      }
      if (filters?.userId && filters.userId !== "all") {
        query = query.eq("user_id", filters.userId);
      }

      const { data, error } = await query;
      if (error) throw error;

      // Get user names
      const userIds = [...new Set((data || []).map((d: any) => d.user_id))];
      let profileMap: Record<string, string> = {};
      if (userIds.length > 0) {
        const { data: profiles } = await (supabase as any)
          .from("profiles")
          .select("user_id, name")
          .in("user_id", userIds);
        if (profiles) {
          profileMap = Object.fromEntries(
            profiles.map((p: any) => [p.user_id, p.name])
          );
        }
      }

      return (data || []).map((row: any) => ({
        ...row,
        user_name: profileMap[row.user_id] || "Desconhecido",
      })) as SalesTeamInsight[];
    },
  });
};

export const useCreateSalesTeamInsight = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (insight: CreateSalesTeamInsight) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Usuário não autenticado");

      const { data, error } = await (supabase as any)
        .from("sales_team_insights")
        .insert({ ...insight, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-team-insights"] });
      toast.success("Insight registrado com sucesso!");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao registrar insight: ${error.message}`);
    },
  });
};

export const useDeleteSalesTeamInsight = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("sales_team_insights")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales-team-insights"] });
      toast.success("Registro removido com sucesso!");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao remover: ${error.message}`);
    },
  });
};
