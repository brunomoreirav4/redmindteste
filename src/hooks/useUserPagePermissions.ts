import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export interface UserPagePermission {
  id: string;
  user_id: string;
  has_all_pages_access: boolean;
  allowed_pages: string[];
  created_at: string;
  updated_at: string;
}

type PostgrestishError = {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
  status?: number;
};

const isMissingTableError = (err: unknown) => {
  const e = err as PostgrestishError | null | undefined;
  // PGRST205: "Could not find the table ... in the schema cache"
  return e?.code === "PGRST205" || e?.status === 404;
};

export const useUserPagePermissions = () => {
  return useQuery({
    queryKey: ["user-page-permissions"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("user_page_permissions")
        .select("*");

      // Se a tabela ainda não existe no Supabase externo, não travar a UI.
      if (error && isMissingTableError(error)) return [] as UserPagePermission[];
      if (error) throw error;

      return (data || []) as UserPagePermission[];
    },
    retry: (failureCount, error) => {
      if (isMissingTableError(error)) return false;
      return failureCount < 2;
    },
  });
};

export const useUserPagePermission = (userId: string | undefined) => {
  return useQuery({
    queryKey: ["user-page-permission", userId],
    queryFn: async () => {
      if (!userId) return null;

      const { data, error } = await (supabase as any)
        .from("user_page_permissions")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error && isMissingTableError(error)) return null;
      if (error) throw error;

      return data as UserPagePermission | null;
    },
    enabled: !!userId,
    retry: (failureCount, error) => {
      if (isMissingTableError(error)) return false;
      return failureCount < 2;
    },
  });
};

export const useCurrentUserPagePermission = () => {
  return useQuery({
    queryKey: ["current-user-page-permission"],
    queryFn: async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return null;

      const { data, error } = await (supabase as any)
        .from("user_page_permissions")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (error && isMissingTableError(error)) return null;
      if (error) throw error;

      return data as UserPagePermission | null;
    },
    retry: (failureCount, error) => {
      if (isMissingTableError(error)) return false;
      return failureCount < 2;
    },
  });
};

export const useUpdateUserPagePermission = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      userId,
      hasAllPagesAccess,
      allowedPages,
    }: {
      userId: string;
      hasAllPagesAccess: boolean;
      allowedPages: string[];
    }) => {
      // First check if permission exists
      const { data: existing, error: existingError } = await (supabase as any)
        .from("user_page_permissions")
        .select("id")
        .eq("user_id", userId)
        .maybeSingle();

      if (existingError && isMissingTableError(existingError)) {
        throw new Error(
          "A tabela user_page_permissions não existe na instância externa configurada no app. Crie a tabela (e as policies) no seu backend externo para habilitar este recurso."
        );
      }
      if (existingError) throw existingError;

      if (existing) {
        // Update existing
        const { data, error } = await (supabase as any)
          .from("user_page_permissions")
          .update({
            has_all_pages_access: hasAllPagesAccess,
            allowed_pages: allowedPages,
          })
          .eq("user_id", userId)
          .select()
          .single();

        if (error) throw error;
        return data;
      }

      // Insert new
      const { data, error } = await (supabase as any)
        .from("user_page_permissions")
        .insert({
          user_id: userId,
          has_all_pages_access: hasAllPagesAccess,
          allowed_pages: allowedPages,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["user-page-permissions"] });
      queryClient.invalidateQueries({ queryKey: ["user-page-permission"] });
      queryClient.invalidateQueries({ queryKey: ["current-user-page-permission"] });
      toast.success("Permissões de páginas atualizadas com sucesso!");
    },
    onError: (error: Error) => {
      toast.error(`Erro ao atualizar permissões: ${error.message}`);
    },
  });
};
