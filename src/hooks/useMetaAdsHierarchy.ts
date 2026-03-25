import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface MetaAdsHierarchy {
  campaigns: string[];
  adsets: Record<string, string[]>;
  ads: Record<string, string[]>;
}

export const useMetaAdsHierarchy = (clientId?: string) => {
  return useQuery({
    queryKey: ["meta-ads-hierarchy", clientId],
    queryFn: async (): Promise<MetaAdsHierarchy> => {
      if (!clientId) {
        return { campaigns: [], adsets: {}, ads: {} };
      }

      const { data, error } = await (supabase as any)
        .from("meta_ads_insights")
        .select("campaign_name, adset_name, ad_name")
        .eq("client_id", clientId)
        .not("campaign_name", "is", null)
        .not("adset_name", "is", null)
        .not("ad_name", "is", null);

      if (error) throw error;

      const campaigns = new Set<string>();
      const adsets: Record<string, Set<string>> = {};
      const ads: Record<string, Set<string>> = {};

      (data || []).forEach((row: any) => {
        if (row.campaign_name) {
          campaigns.add(row.campaign_name);
          
          if (row.adset_name) {
            if (!adsets[row.campaign_name]) {
              adsets[row.campaign_name] = new Set();
            }
            adsets[row.campaign_name].add(row.adset_name);
            
            if (row.ad_name) {
              if (!ads[row.adset_name]) {
                ads[row.adset_name] = new Set();
              }
              ads[row.adset_name].add(row.ad_name);
            }
          }
        }
      });

      return {
        campaigns: Array.from(campaigns).sort(),
        adsets: Object.fromEntries(
          Object.entries(adsets).map(([k, v]) => [k, Array.from(v).sort()])
        ),
        ads: Object.fromEntries(
          Object.entries(ads).map(([k, v]) => [k, Array.from(v).sort()])
        ),
      };
    },
    enabled: !!clientId,
  });
};
