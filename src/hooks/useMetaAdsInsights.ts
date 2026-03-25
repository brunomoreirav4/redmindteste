import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MetaAdsInsight, MetaAdsInsightWithClient, MetaAdsFilters } from "@/types/metaAds";
import { toast } from "sonner";

export const useMetaAdsInsights = (filters?: MetaAdsFilters) => {
  return useQuery({
    queryKey: ["meta-ads-insights", filters],
    queryFn: async () => {
      let allData: any[] = [];
      let from = 0;
      const pageSize = 1000;
      let hasMore = true;

      while (hasMore) {
        let query = (supabase as any)
          .from("meta_ads_insights")
          .select(`
            *,
            clients (
              name
            )
          `)
          .order("date", { ascending: false })
          .range(from, from + pageSize - 1);

        if (filters?.startDate) {
          query = query.gte("date", filters.startDate);
        }
        if (filters?.endDate) {
          query = query.lte("date", filters.endDate);
        }
        if (filters?.client_id) {
          query = query.eq("client_id", filters.client_id);
        }
        if (filters?.account_id) {
          query = query.ilike("account_id", `%${filters.account_id}%`);
        }

        const { data, error } = await query;

        if (error) throw error;

        if (data && data.length > 0) {
          allData = [...allData, ...data];
          from += pageSize;
          hasMore = data.length === pageSize;
        } else {
          hasMore = false;
        }
      }

      return allData.map((insight: any) => ({
        ...insight,
        client_name: insight.clients?.name,
      })) as MetaAdsInsightWithClient[];
    },
  });
};

export const useCreateMetaAdsInsight = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: any) => {
      const { data: result, error } = await (supabase as any)
        .from("meta_ads_insights")
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-ads-insights"] });
      toast.success("Insight adicionado com sucesso");
    },
    onError: (error: Error) => {
      console.error("Erro ao adicionar insight:", error);
      toast.error("Erro ao adicionar insight");
    },
  });
};

export const useDeleteMetaAdsInsight = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("meta_ads_insights")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meta-ads-insights"] });
      toast.success("Insight removido com sucesso");
    },
    onError: (error: Error) => {
      console.error("Erro ao remover insight:", error);
      toast.error("Erro ao remover insight");
    },
  });
};
