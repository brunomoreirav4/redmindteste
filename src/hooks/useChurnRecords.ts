import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { ChurnRecord, ChurnRecordWithClient, ChurnTipo, ChurnStatus } from "@/types/churnRecord";
import { toast } from "sonner";

const shouldDeactivateClient = (tipo: ChurnTipo, status: ChurnStatus): boolean => {
  if (tipo === 'downsell') return false;
  if (status === 'aviso_previo') return false;
  return true;
};

export const useChurnRecords = () => {
  const queryClient = useQueryClient();

  const { data: churnRecords = [], isLoading } = useQuery({
    queryKey: ["churn-records"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("churn_records")
        .select(`
          *,
          clients!inner(name, squad_id)
        `)
        .order("data_solicitacao", { ascending: false });

      if (error) throw error;

      return (data || []).map((item: any) => ({
        ...item,
        client_name: item.clients?.name,
        squad_id: item.clients?.squad_id,
      })) as ChurnRecordWithClient[];
    },
  });

  const updateClientStatus = async (clientId: string, status: string) => {
    const { error } = await (supabase as any)
      .from("clients")
      .update({ status })
      .eq("id", clientId);
    
    if (error) throw error;
  };

  const createChurnRecord = useMutation({
    mutationFn: async (churnRecord: Omit<ChurnRecord, "id" | "created_at" | "updated_at">) => {
      const { data, error } = await (supabase as any)
        .from("churn_records")
        .insert(churnRecord)
        .select()
        .single();

      if (error) throw error;

      if (shouldDeactivateClient(churnRecord.tipo, churnRecord.status)) {
        await updateClientStatus(churnRecord.client_id, 'Inativo');
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["churn-records"] });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success("Churn registrado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao registrar churn");
      console.error(error);
    },
  });

  const updateChurnRecord = useMutation({
    mutationFn: async ({ id, ...churnRecord }: Partial<ChurnRecord> & { id: string }) => {
      const { data, error } = await (supabase as any)
        .from("churn_records")
        .update(churnRecord)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;

      if (churnRecord.tipo && churnRecord.status && data.client_id) {
        if (shouldDeactivateClient(churnRecord.tipo, churnRecord.status)) {
          await updateClientStatus(data.client_id, 'Inativo');
        } else {
          await updateClientStatus(data.client_id, 'Ativo');
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["churn-records"] });
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success("Churn atualizado com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao atualizar churn");
      console.error(error);
    },
  });

  const deleteChurnRecord = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from("churn_records")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["churn-records"] });
      toast.success("Churn excluído com sucesso!");
    },
    onError: (error) => {
      toast.error("Erro ao excluir churn");
      console.error(error);
    },
  });

  const applyRetroactiveChurnStatus = useMutation({
    mutationFn: async () => {
      const { data: allChurns, error: fetchError } = await (supabase as any)
        .from("churn_records")
        .select("*");

      if (fetchError) throw fetchError;

      let updatedCount = 0;
      
      for (const churn of allChurns || []) {
        if (shouldDeactivateClient(churn.tipo, churn.status)) {
          await updateClientStatus(churn.client_id, 'Inativo');
          updatedCount++;
        }
      }

      return updatedCount;
    },
    onSuccess: (count) => {
      queryClient.invalidateQueries({ queryKey: ["clients"] });
      toast.success(`${count} clientes atualizados para status Inativo!`);
    },
    onError: (error) => {
      toast.error("Erro ao aplicar status retroativo");
      console.error(error);
    },
  });

  return {
    churnRecords,
    isLoading,
    createChurnRecord,
    updateChurnRecord,
    deleteChurnRecord,
    applyRetroactiveChurnStatus,
  };
};
