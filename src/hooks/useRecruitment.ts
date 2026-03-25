import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import type { RecruitmentColumn, RecruitmentLead, RecruitmentCustomField, RecruitmentFile } from "@/types/recruitment";

// Columns
export const useRecruitmentColumns = () => {
  return useQuery({
    queryKey: ["recruitment-columns"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("recruitment_columns")
        .select("*")
        .order("order_index");
      
      if (error) throw error;
      return data as RecruitmentColumn[];
    },
  });
};

export const useCreateColumn = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (column: Omit<RecruitmentColumn, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await (supabase as any)
        .from("recruitment_columns")
        .insert([column])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-columns"] });
      toast.success("Coluna criada com sucesso");
    },
    onError: () => {
      toast.error("Erro ao criar coluna");
    },
  });
};

export const useUpdateColumn = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<RecruitmentColumn> }) => {
      const { data, error } = await (supabase as any)
        .from("recruitment_columns")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-columns"] });
      toast.success("Coluna atualizada com sucesso");
    },
    onError: () => {
      toast.error("Erro ao atualizar coluna");
    },
  });
};

export const useDeleteColumn = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("recruitment_columns")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-columns"] });
      toast.success("Coluna excluída com sucesso");
    },
    onError: () => {
      toast.error("Erro ao excluir coluna");
    },
  });
};

// Leads
export const useRecruitmentLeads = () => {
  return useQuery({
    queryKey: ["recruitment-leads"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("recruitment_leads")
        .select("*")
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as RecruitmentLead[];
    },
  });
};

export const useCreateLead = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (lead: Omit<RecruitmentLead, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await (supabase as any)
        .from("recruitment_leads")
        .insert([lead])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-leads"] });
      toast.success("Candidato criado com sucesso");
    },
    onError: () => {
      toast.error("Erro ao criar candidato");
    },
  });
};

export const useUpdateLead = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<RecruitmentLead> }) => {
      const { data, error } = await (supabase as any)
        .from("recruitment_leads")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-leads"] });
      toast.success("Candidato atualizado com sucesso");
    },
    onError: () => {
      toast.error("Erro ao atualizar candidato");
    },
  });
};

export const useDeleteLead = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("recruitment_leads")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-leads"] });
      toast.success("Candidato excluído com sucesso");
    },
    onError: () => {
      toast.error("Erro ao excluir candidato");
    },
  });
};

// Custom Fields
export const useCustomFields = () => {
  return useQuery({
    queryKey: ["recruitment-custom-fields"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("recruitment_custom_fields")
        .select("*")
        .eq("is_active", true)
        .order("order_index");
      
      if (error) throw error;
      return data as RecruitmentCustomField[];
    },
  });
};

export const useCreateCustomField = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (field: Omit<RecruitmentCustomField, 'id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await (supabase as any)
        .from("recruitment_custom_fields")
        .insert([field])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-custom-fields"] });
      toast.success("Campo criado com sucesso");
    },
    onError: () => {
      toast.error("Erro ao criar campo");
    },
  });
};

export const useUpdateCustomField = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<RecruitmentCustomField> }) => {
      const { data, error } = await (supabase as any)
        .from("recruitment_custom_fields")
        .update(updates)
        .eq("id", id)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-custom-fields"] });
      toast.success("Campo atualizado com sucesso");
    },
    onError: () => {
      toast.error("Erro ao atualizar campo");
    },
  });
};

export const useDeleteCustomField = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("recruitment_custom_fields")
        .update({ is_active: false })
        .eq("id", id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-custom-fields"] });
      toast.success("Campo excluído com sucesso");
    },
    onError: () => {
      toast.error("Erro ao excluir campo");
    },
  });
};

// Files
export const useLeadFiles = (leadId: string) => {
  return useQuery({
    queryKey: ["recruitment-files", leadId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("recruitment_files")
        .select("*")
        .eq("lead_id", leadId)
        .order("created_at", { ascending: false });
      
      if (error) throw error;
      return data as RecruitmentFile[];
    },
    enabled: !!leadId,
  });
};

export const useUploadFile = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ leadId, file }: { leadId: string; file: File }) => {
      const fileExt = file.name.split('.').pop();
      const fileName = `${leadId}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('recruitment-files')
        .upload(fileName, file);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('recruitment-files')
        .getPublicUrl(fileName);
      
      const { data, error } = await (supabase as any)
        .from("recruitment_files")
        .insert([{
          lead_id: leadId,
          file_name: file.name,
          file_url: publicUrl,
          file_type: file.type,
          file_size: file.size,
        }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-files", variables.leadId] });
      toast.success("Arquivo enviado com sucesso");
    },
    onError: () => {
      toast.error("Erro ao enviar arquivo");
    },
  });
};

export const useDeleteFile = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, fileUrl, leadId }: { id: string; fileUrl: string; leadId: string }) => {
      const fileName = fileUrl.split('/recruitment-files/')[1];
      
      const { error: storageError } = await supabase.storage
        .from('recruitment-files')
        .remove([fileName]);
      
      if (storageError) throw storageError;
      
      const { error } = await (supabase as any)
        .from("recruitment_files")
        .delete()
        .eq("id", id);
      
      if (error) throw error;
      return leadId;
    },
    onSuccess: (leadId) => {
      queryClient.invalidateQueries({ queryKey: ["recruitment-files", leadId] });
      toast.success("Arquivo excluído com sucesso");
    },
    onError: () => {
      toast.error("Erro ao excluir arquivo");
    },
  });
};
