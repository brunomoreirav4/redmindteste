import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface PageSetting {
  id: string;
  page_key: string;
  display_name: string;
  is_visible: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface SystemPageDefinition {
  key: string;
  name: string;
}

export const DEFAULT_SYSTEM_PAGES: SystemPageDefinition[] = [
  { key: "dashboard", name: "Dashboard" },
  { key: "clients", name: "Clientes" },
  { key: "client-portal", name: "Portal Cliente" },
  { key: "leads", name: "Leads" },
  { key: "sales", name: "Vendas" },
  { key: "sales-team-insights", name: "Insights Vendas" },
  { key: "monetizacao", name: "Monetização" },
  { key: "churn", name: "Churn" },
  { key: "receita", name: "Receita" },
  { key: "client-satisfaction", name: "Satisfação" },
  { key: "squads", name: "Squads" },
  { key: "ideas", name: "Ideias" },
  { key: "features", name: "Features" },
  { key: "social-media", name: "Social Media" },
  { key: "social-media-insights", name: "SM Insights" },
  { key: "anuncios", name: "Anúncios" },
  { key: "optimizations", name: "Otimizações" },
  { key: "optimization-approvals", name: "Aprovações" },
  { key: "optimization-configs", name: "Config. Otimizações" },
  { key: "recruitment", name: "Recrutamento" },
  { key: "users", name: "Usuários" },
  { key: "ai-usage", name: "Uso de IA" },
  { key: "historico", name: "Histórico" },
  { key: "page-settings", name: "Configurar Páginas" },
  { key: "webhook-docs", name: "Webhook Docs" },
  { key: "courses", name: "Cursos" },
  { key: "trilha", name: "Trilha" },
  { key: "playbooks", name: "Playbooks" },
  { key: "shortcuts", name: "Atalhos" },
  { key: "ekyte", name: "Ekyte" },
  { key: "admin-trilha", name: "Admin Trilha" },
];

// Map DB columns (key, name) to our interface (page_key, display_name)
const mapPageSetting = (row: any): PageSetting => ({
  id: row.id,
  page_key: row.key,
  display_name: row.name,
  is_visible: row.is_visible ?? true,
  display_order: row.display_order ?? 999,
  created_at: row.created_at,
  updated_at: row.updated_at,
});

export const usePageSettings = () => {
  return useQuery({
    queryKey: ["page-settings"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("page_settings")
        .select("*")
        .order("display_order");

      if (error) throw error;
      return (data || []).map(mapPageSetting) as PageSetting[];
    },
  });
};

export const useUpdatePageSetting = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ 
      id, 
      display_name, 
      is_visible,
      display_order 
    }: { 
      id: string; 
      display_name?: string; 
      is_visible?: boolean;
      display_order?: number;
    }) => {
      const updates: any = {};
      if (display_name !== undefined) updates.name = display_name;
      if (is_visible !== undefined) updates.is_visible = is_visible;
      if (display_order !== undefined) updates.display_order = display_order;

      const { data, error } = await (supabase as any)
        .from("page_settings")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["page-settings"] });
      toast.success("Configuração atualizada com sucesso!");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar configuração: ${error.message}`);
    },
  });
};

export const useSyncMissingPages = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (pages: SystemPageDefinition[]) => {
      const { data: existingPages } = await (supabase as any)
        .from("page_settings")
        .select("key");

      const existingKeys = new Set(existingPages?.map((p: any) => p.key) || []);
      const missingPages = pages.filter(p => !existingKeys.has(p.key));

      if (missingPages.length === 0) return [];

      const { data: maxOrderData } = await (supabase as any)
        .from("page_settings")
        .select("display_order")
        .order("display_order", { ascending: false })
        .limit(1);

      const maxOrder = maxOrderData?.[0]?.display_order || 0;

      const newPages = missingPages.map((page, index) => ({
        key: page.key,
        name: page.name,
        is_visible: true,
        display_order: maxOrder + index + 1,
      }));

      const { data, error } = await (supabase as any)
        .from("page_settings")
        .insert(newPages)
        .select();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["page-settings"] });
    },
  });
};
