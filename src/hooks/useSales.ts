import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import type { Sale, SaleWithUserNames, CreateSaleData, SaleFilters } from '@/types/sale';

export const useSales = (filters?: SaleFilters) => {
  return useQuery({
    queryKey: ['sales', filters],
    queryFn: async (): Promise<SaleWithUserNames[]> => {
      let query = (supabase as any)
        .from('sales')
        .select('*')
        .order('sale_date', { ascending: false });

      if (filters?.startDate) {
        query = query.gte('sale_date', filters.startDate);
      }
      if (filters?.endDate) {
        query = query.lte('sale_date', filters.endDate);
      }
      if (filters?.closer_id) {
        query = query.eq('closer_id', filters.closer_id);
      }
      if (filters?.sdr_id) {
        query = query.eq('sdr_id', filters.sdr_id);
      }
      if (filters?.client_name) {
        query = query.ilike('client_name', `%${filters.client_name}%`);
      }

      const { data: sales, error } = await query;

      if (error) throw error;

      const userIds = [...new Set([
        ...sales.map((sale: any) => sale.closer_id).filter(Boolean),
        ...sales.map((sale: any) => sale.sdr_id).filter(Boolean)
      ])];

      let profileMap = new Map();
      
      if (userIds.length > 0) {
        const { data: profiles } = await (supabase as any)
          .from('profiles')
          .select('user_id, name')
          .in('user_id', userIds);
        
        profileMap = new Map(profiles?.map((profile: any) => [profile.user_id, profile.name]) || []);
      }

      return sales.map((sale: any) => ({
        ...sale,
        closer_name: sale.closer_id ? profileMap.get(sale.closer_id) : undefined,
        sdr_name: sale.sdr_id ? profileMap.get(sale.sdr_id) : undefined,
      }));
    },
  });
};

export const useCreateSale = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (saleData: any) => {
      let clientId = saleData.client_id;
      let cnpj = saleData.cnpj || '';
      let stakeholderName = '';
      let leadOrigin: any = saleData.lead_origin || 'Broker';

      let closerId: string | null = saleData.closer_id || null;
      let sdrId: string | null = saleData.sdr_id || null;

      // Coletar todos os nomes de SDR/BDR/Closer para buscar IDs
      const namesToFind: string[] = [];
      
      // Usar nomes passados diretamente do modal (saleData.sdr, saleData.bdr)
      if (saleData.sdr) namesToFind.push(saleData.sdr);
      if (saleData.bdr) namesToFind.push(saleData.bdr);
      if (saleData.closer) namesToFind.push(saleData.closer);

      if (saleData.lead_id) {
        const { data: leadData } = await (supabase as any)
          .from('leads')
          .select('origin, nome, empresa, closer, sdr, bdr')
          .eq('id', saleData.lead_id)
          .maybeSingle();
        
        if (leadData) {
          leadOrigin = leadData.origin;
          if (!stakeholderName && leadData.nome) {
            stakeholderName = leadData.nome;
          }

          // Adicionar nomes do lead se não vieram do modal
          if (leadData.closer && !namesToFind.includes(leadData.closer)) {
            namesToFind.push(leadData.closer);
          }
          if (leadData.sdr && !namesToFind.includes(leadData.sdr)) {
            namesToFind.push(leadData.sdr);
          }
          if (leadData.bdr && !namesToFind.includes(leadData.bdr)) {
            namesToFind.push(leadData.bdr);
          }

          // Buscar IDs dos profiles por nome
          if (namesToFind.length > 0) {
            const { data: profiles } = await (supabase as any)
              .from('profiles')
              .select('user_id, name')
              .in('name', namesToFind);

            console.log('=== BUSCA SDR/CLOSER ===');
            console.log('Nomes a buscar:', namesToFind);
            console.log('Profiles encontrados:', profiles);

            if (profiles && profiles.length > 0) {
              const profileMap = new Map(profiles.map((p: any) => [p.name, p.user_id]));
              
              // Closer: prioriza saleData.closer, depois leadData.closer
              const closerName = saleData.closer || leadData.closer;
              if (closerName) {
                closerId = (profileMap.get(closerName) as string) || null;
                console.log('Closer:', closerName, '-> ID:', closerId);
              }
              
              // SDR: prioriza saleData.sdr, depois saleData.bdr, depois leadData.sdr, depois leadData.bdr
              const sdrName = saleData.sdr || saleData.bdr || leadData.sdr || leadData.bdr;
              if (sdrName) {
                sdrId = (profileMap.get(sdrName) as string) || null;
                console.log('SDR:', sdrName, '-> ID:', sdrId);
              }
            }
          }
        }
      } else if (namesToFind.length > 0) {
        // Se não tem lead_id mas tem nomes passados diretamente
        const { data: profiles } = await (supabase as any)
          .from('profiles')
          .select('user_id, name')
          .in('name', namesToFind);

        if (profiles && profiles.length > 0) {
          const profileMap = new Map(profiles.map((p: any) => [p.name, p.user_id]));
          
          if (saleData.closer) {
            closerId = (profileMap.get(saleData.closer) as string) || null;
          }
          const sdrName = saleData.sdr || saleData.bdr;
          if (sdrName) {
            sdrId = (profileMap.get(sdrName) as string) || null;
          }
        }
      }

      if (saleData.stakeholder_name) {
        stakeholderName = saleData.stakeholder_name;
      }

      if (!clientId && saleData.client_name) {
        console.log('=== CRIAÇÃO DE CLIENTE ===');
        console.log('client_name:', saleData.client_name);
        console.log('cnpj recebido:', cnpj);

        // Busca por nome
        const { data: existingClient, error: searchError } = await (supabase as any)
          .from('clients')
          .select('id, cnpj, stakeholder_name')
          .eq('name', saleData.client_name)
          .maybeSingle();

        console.log('Busca por nome - Resultado:', existingClient, 'Erro:', searchError);

        if (existingClient) {
          clientId = existingClient.id;
          console.log('✅ Cliente existente encontrado por nome, ID:', clientId);
          if (!cnpj) {
            cnpj = existingClient.cnpj || '';
          }
          stakeholderName = existingClient.stakeholder_name || stakeholderName;
        } else {
          // Busca por CNPJ
          if (cnpj && cnpj !== 'N/A' && cnpj.trim() !== '') {
            console.log('Buscando por CNPJ:', cnpj);
            const { data: existingClientByCnpj, error: cnpjSearchError } = await (supabase as any)
              .from('clients')
              .select('id, cnpj, stakeholder_name')
              .eq('cnpj', cnpj)
              .maybeSingle();

            console.log('Busca por CNPJ - Resultado:', existingClientByCnpj, 'Erro:', cnpjSearchError);

            if (existingClientByCnpj) {
              clientId = existingClientByCnpj.id;
              console.log('✅ Cliente existente encontrado por CNPJ, ID:', clientId);
              stakeholderName = existingClientByCnpj.stakeholder_name || stakeholderName;
            }
          }

          // Criar novo cliente se não encontrou
          if (!clientId) {
            console.log('🔄 Tentando CRIAR novo cliente:', saleData.client_name);
            
            // Mapear sale_type para type do cliente
            // sale_type: Saber, Ter, Executar, Potencializar
            // type do client: Saber, Ter, Executar, Potencializar, Escopo Fechado
            const saleTypeToClientType: Record<string, string> = {
              'Saber': 'Saber',
              'Ter': 'Ter',
              'Executar': 'Executar',
              'Potencializar': 'Potencializar',
            };
            const clientType = saleTypeToClientType[saleData.sale_type] || 'Executar';
            
            const insertData = {
              name: saleData.client_name,
              type: clientType,
              status: 'Ativo',
              cnpj: cnpj || null,
              stakeholder_name: stakeholderName || null,
              fee_value: saleData.fee_value || null,
              escopo_value: saleData.escopo_value || null,
              client_start_date: saleData.sale_date || null,
              modulos_contratados: saleData.produto || null,
            };
            console.log('Dados para inserção:', insertData);

            const { data: newClient, error: clientError } = await (supabase as any)
              .from('clients')
              .insert(insertData)
              .select()
              .single();

            if (clientError) {
              console.error('❌ ERRO ao criar cliente:', clientError);
              throw new Error(`Erro ao criar cliente: ${clientError.message}`);
            }
            
            console.log('✅ Cliente criado com sucesso:', newClient);
            clientId = newClient.id;
          }
        }
      } else if (clientId) {
        const { data: clientData } = await (supabase as any)
          .from('clients')
          .select('cnpj, stakeholder_name')
          .eq('id', clientId)
          .maybeSingle();
        
        if (clientData) {
          if (!cnpj) {
            cnpj = clientData.cnpj || '';
          }
          stakeholderName = clientData.stakeholder_name || stakeholderName;
        }
      }

      const serviceTypeMap: Record<string, string> = {
        'Assessoria de Growth': 'Assessoria de Growth',
        'Criativos': 'Criativos',
        'CRM': 'CRM',
        'Google ads': 'Google ads',
        'Meta ads': 'Meta ads',
        'Social Media': 'Social Media',
        'Estruturação Estratégica': 'Estruturação Estratégica',
        'Estruturação Comercial': 'Estruturação Comercial',
      };

      const contractedServices = (saleData.produto || [])
        .map((p: string) => serviceTypeMap[p])
        .filter((p: string) => p !== undefined);

      if (contractedServices.length === 0 && saleData.produto && saleData.produto.length > 0) {
        contractedServices.push('Assessoria de Growth' as any);
      }

      const finalCnpj = cnpj || 'N/A';
      const finalStakeholder = stakeholderName || 'N/A';

      const completeSaleData = {
        lead_id: saleData.lead_id || null,
        client_id: clientId || null,
        client_name: saleData.client_name,
        cnpj: finalCnpj,
        stakeholder_name: finalStakeholder,
        lead_origin: leadOrigin,
        sale_type: saleData.sale_type || 'Executar',
        escopo_value: saleData.escopo_value || 0,
        fee_value: saleData.fee_value || 0,
        valor_venda: saleData.valor_lead || 0,
        contracted_services: contractedServices,
        produto: saleData.produto || null,
        forma_pagamento: saleData.forma_pagamento || null,
        sale_date: saleData.sale_date,
        closer_id: closerId,
        sdr_id: sdrId,
        duracao_contrato: saleData.duracao_contrato || null,
      };
      
      const { data, error } = await (supabase as any)
        .from('sales')
        .insert(completeSaleData as any)
        .select()
        .single();

      if (error) throw error;

      if (clientId) {
        try {
          const clientUpdateData: any = {
            stakeholder_name: finalStakeholder,
            fee_value: saleData.fee_value || 0,
            escopo_value: saleData.escopo_value || 0,
          };

          if (saleData.cnpj && saleData.cnpj !== 'N/A' && saleData.cnpj.trim() !== '') {
            clientUpdateData.cnpj = saleData.cnpj;
          }

          if (saleData.stakeholder_phone) {
            clientUpdateData.stakeholder_phone = saleData.stakeholder_phone;
          }

          const { data: clientData } = await (supabase as any)
            .from('clients')
            .select('client_start_date')
            .eq('id', clientId)
            .maybeSingle();

          if (clientData && !clientData.client_start_date) {
            clientUpdateData.client_start_date = saleData.sale_date;
          }

          if (saleData.produto && saleData.produto.length > 0) {
            clientUpdateData.modulos_contratados = saleData.produto;
          }

          await (supabase as any)
            .from('clients')
            .update(clientUpdateData)
            .eq('id', clientId);
        } catch (clientUpdateError) {
          console.error('Erro ao atualizar cliente:', clientUpdateError);
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['clients'] });
      toast({
        title: 'Venda registrada',
        description: 'Venda registrada com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao registrar venda',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateSale = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...updateData }: Partial<Sale> & { id: string }) => {
      const { data, error } = await (supabase as any)
        .from('sales')
        .update(updateData as any)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast({
        title: 'Venda atualizada',
        description: 'Venda atualizada com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao atualizar venda',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};

export const useDeleteSale = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await (supabase as any)
        .from('sales')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast({
        title: 'Venda removida',
        description: 'Venda removida com sucesso!',
      });
    },
    onError: (error: any) => {
      toast({
        title: 'Erro ao remover venda',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
};
