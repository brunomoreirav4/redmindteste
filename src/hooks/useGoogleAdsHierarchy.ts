import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface GoogleAdsHierarchy {
  campaigns: string[];
  adsets: Record<string, string[]>;
  ads: Record<string, string[]>;
}

export const useGoogleAdsHierarchy = (clientId?: string) => {
  return useQuery({
    queryKey: ["google-ads-hierarchy", clientId],
    queryFn: async (): Promise<GoogleAdsHierarchy> => {
      if (!clientId) {
        return { campaigns: [], adsets: {}, ads: {} };
      }

      const { data, error } = await (supabase as any)
        .from("google_ads_insights")
        .select("campaign_name, ad_group_name, ad_name")
        .eq("client_id", clientId)
        .not("campaign_name", "is", null)
        .not("ad_group_name", "is", null)
        .not("ad_name", "is", null);

      if (error) throw error;

      const campaigns = new Set<string>();
      const adsets: Record<string, Set<string>> = {};
      const ads: Record<string, Set<string>> = {};

      (data || []).forEach((row: any) => {
        if (row.campaign_name) {
          campaigns.add(row.campaign_name);
          
          if (row.ad_group_name) {
            if (!adsets[row.campaign_name]) {
              adsets[row.campaign_name] = new Set();
            }
            adsets[row.campaign_name].add(row.ad_group_name);
            
            if (row.ad_name) {
              if (!ads[row.ad_group_name]) {
                ads[row.ad_group_name] = new Set();
              }
              ads[row.ad_group_name].add(row.ad_name);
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
