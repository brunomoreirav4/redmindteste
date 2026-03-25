import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { ClientNode, NodeType } from '@/types/client';
import { toast } from 'sonner';

const buildTree = (nodes: ClientNode[]): ClientNode[] => {
  const nodeMap = new Map<string, ClientNode>();
  const rootNodes: ClientNode[] = [];

  nodes.forEach(node => {
    nodeMap.set(node.id, { ...node, children: [] });
  });

  nodes.forEach(node => {
    const currentNode = nodeMap.get(node.id)!;
    
    if (node.parent_id === null) {
      rootNodes.push(currentNode);
    } else {
      const parent = nodeMap.get(node.parent_id);
      if (parent) {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(currentNode);
      } else {
        rootNodes.push(currentNode);
      }
    }
  });

  const sortNodes = (nodes: ClientNode[]) => {
    nodes.sort((a, b) => a.order_index - b.order_index);
    nodes.forEach(node => {
      if (node.children && node.children.length > 0) {
        sortNodes(node.children);
      }
    });
  };

  sortNodes(rootNodes);
  return rootNodes;
};

export const useClientNodes = (clientId: string) => {
  return useQuery({
    queryKey: ['client-nodes', clientId],
    queryFn: async () => {
      if (!clientId) return [];
      
      const { data, error } = await (supabase as any)
        .from('client_nodes')
        .select('*')
        .eq('client_id', clientId)
        .order('order_index', { ascending: true });

      if (error) throw error;
      
      const nodes = (data || []) as ClientNode[];
      return buildTree(nodes);
    },
    enabled: !!clientId,
  });
};

export const useCreateClientNode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: {
      client_id: string;
      parent_id?: string | null;
      title: string;
      icon?: string;
      node_type: NodeType;
      content?: any;
      order_index?: number;
    }) => {
      const { data: result, error } = await (supabase as any)
        .from('client_nodes')
        .insert([data])
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['client-nodes', variables.client_id] });
      toast.success('Nó criado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao criar nó:', error);
      toast.error('Erro ao criar nó');
    },
  });
};

export const useUpdateClientNode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { 
      id: string; 
      data: Partial<ClientNode> 
    }) => {
      const { data: result, error } = await (supabase as any)
        .from('client_nodes')
        .update(data)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return result;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['client-nodes', data.client_id] });
      toast.success('Nó atualizado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao atualizar nó:', error);
      toast.error('Erro ao atualizar nó');
    },
  });
};

export const useDeleteClientNode = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, clientId }: { id: string; clientId: string }) => {
      const { error } = await (supabase as any)
        .from('client_nodes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      return { id, clientId };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['client-nodes', data.clientId] });
      toast.success('Nó deletado com sucesso!');
    },
    onError: (error) => {
      console.error('Erro ao deletar nó:', error);
      toast.error('Erro ao deletar nó');
    },
  });
};

export const useClientNodeDetails = (nodeId: string | null) => {
  return useQuery({
    queryKey: ['client-node', nodeId],
    queryFn: async () => {
      if (!nodeId) return null;
      
      const { data, error } = await (supabase as any)
        .from('client_nodes')
        .select('*')
        .eq('id', nodeId)
        .single();

      if (error) throw error;
      return data as ClientNode;
    },
    enabled: !!nodeId,
  });
};
