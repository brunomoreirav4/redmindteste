import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { logWebhook } from '@/hooks/useWebhookLogs';
import type { LeadOrigin } from '@/types/lead';

export interface Lead {
  id: string;
  origin: LeadOrigin;
  empresa: string;
  nome: string;
  telefone?: string;
  status?: string;
  segmento?: string;
  modelo_vendas?: string;
  faturamento?: string;
  sdr?: string;
  bdr?: string;
  closer?: string;
  data_agendamento?: string;
  data_reuniao?: string;
  data_venda?: string;
  valor_venda?: number;
  recomendacoes?: number;
  data_compra?: string;
  hora_compra?: string;
  valor_lead?: number;
  cidade?: string;
  estado?: string;
  produto?: string;
  origem_especifica?: string;
  faz_anuncio?: string;
  socio?: string;
  urgencia?: string;
  responsavel_compra?: string;
  data_recomendacao?: string;
  canal_origem_recomendacao?: string;
  data_indicacao?: string;
  indicador?: string;
  origem_evento?: string;
  client_id?: string;
  created_at: string;
}

export interface LeadFormData {
  origin: LeadOrigin;
  empresa: string;
  nome: string;
  status?: string;
  segmento?: string;
  modeloVendas?: string;
  faturamento?: string;
  sdr?: string;
  closer?: string;
  dataAgendamento?: string;
  dataReuniao?: string;
  dataVenda?: string;
  valorVenda?: number;
  recomendacoes?: number;
  dataCompra?: string;
  horaCompra?: string;
  valorLead?: number;
  cidade?: string;
  estado?: string;
  produto?: string;
  origem?: string;
  fazAnuncio?: string;
  socio?: string;
  urgencia?: string;
  responsavelCompra?: string;
  dataRecomendacao?: string;
  canalOrigemRecomendacao?: string;
  dataIndicacao?: string;
  indicador?: string;
}

export const useLeads = () => {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      // Get total count
      const { count, error: countError } = await (supabase as any)
        .from('leads')
        .select('*', { count: 'exact', head: true });

      if (countError) throw countError;
      setTotalCount(count || 0);

      // Fetch all leads in batches of 1000
      const pageSize = 1000;
      const totalPages = Math.ceil((count || 0) / pageSize);
      let allLeads: Lead[] = [];

      for (let page = 0; page < totalPages; page++) {
        const { data, error } = await (supabase as any)
          .from('leads')
          .select('*')
          .order('created_at', { ascending: false })
          .range(page * pageSize, (page + 1) * pageSize - 1);

        if (error) throw error;
        allLeads = allLeads.concat(data || []);
      }

      setLeads(allLeads);
    } catch (error) {
      console.error('[useLeads] Erro ao buscar leads:', error);
    } finally {
      setLoading(false);
    }
  };

  const createLead = async (leadData: any): Promise<Lead | null> => {
    try {
      const dbData = {
        origin: leadData.origin,
        empresa: leadData.empresa,
        nome: leadData.nome,
        telefone: leadData.telefone,
        status: leadData.status || 'Tentativa de Contato',
        segmento: leadData.segmento,
        modelo_vendas: leadData.modelo_vendas,
        faturamento: leadData.faturamento,
        sdr: leadData.sdr,
        bdr: leadData.bdr,
        closer: leadData.closer,
        data_agendamento: leadData.data_agendamento,
        data_reuniao: leadData.data_reuniao,
        data_venda: leadData.data_venda,
        valor_venda: leadData.valor_venda,
        recomendacoes: leadData.recomendacoes || 0,
        data_compra: leadData.data_compra,
        hora_compra: leadData.hora_compra,
        valor_lead: leadData.valor_lead,
        cidade: leadData.cidade,
        estado: leadData.estado,
        produto: leadData.produto,
        origem_especifica: leadData.origem_especifica,
        faz_anuncio: leadData.faz_anuncio,
        socio: leadData.socio,
        urgencia: leadData.urgencia,
        responsavel_compra: leadData.responsavel_compra,
        data_recomendacao: leadData.data_recomendacao,
        canal_origem_recomendacao: leadData.canal_origem_recomendacao,
        data_indicacao: leadData.data_indicacao,
        indicador: leadData.indicador,
        origem_evento: leadData.origem_evento,
      };

      const { data, error } = await (supabase as any)
        .from('leads')
        .insert([dbData])
        .select()
        .single();

      if (error) throw error;
      
      setLeads(prev => [data, ...prev]);
      
      // Dispara webhook automaticamente após criar o lead (só se tiver telefone, não for externo e não for Portal)
      const phoneNumber = leadData.telefone || leadData.phone || '';
      const isExternal = data.origem_externa === true;
      const isPortal = data.origin === 'Portal';
      
      if (phoneNumber && !isExternal && !isPortal) {
        const webhookPayload = {
          phone: phoneNumber,
          name: leadData.nome || '',
          email: leadData.email || '',
          lead_url: `https://redmind.lovable.app/leads/${data.id}`,
          data: {
            id: data.id,
            origin: data.origin,
            empresa: data.empresa,
            nome: data.nome,
            telefone: data.telefone,
            status: data.status,
            segmento: data.segmento,
            modelo_vendas: data.modelo_vendas,
            faturamento: data.faturamento,
            sdr: data.sdr,
            bdr: data.bdr,
            closer: data.closer,
            data_agendamento: data.data_agendamento,
            data_reuniao: data.data_reuniao,
            data_venda: data.data_venda,
            valor_venda: data.valor_venda,
            recomendacoes: data.recomendacoes,
            data_compra: data.data_compra,
            hora_compra: data.hora_compra,
            valor_lead: data.valor_lead,
            cidade: data.cidade,
            estado: data.estado,
            produto: data.produto,
            origem_especifica: data.origem_especifica,
            faz_anuncio: data.faz_anuncio,
            socio: data.socio,
            urgencia: data.urgencia,
            responsavel_compra: data.responsavel_compra,
            data_recomendacao: data.data_recomendacao,
            canal_origem_recomendacao: data.canal_origem_recomendacao,
            data_indicacao: data.data_indicacao,
            indicador: data.indicador,
            origem_evento: data.origem_evento,
            created_at: data.created_at,
            lead_url: `https://redmind.lovable.app/leads/${data.id}`,
            action: 'create',
          }
        };

        try {
          const response = await fetch('https://puzazuoyhbzydbjnieyv.supabase.co/functions/v1/trigger-webhook?flow_id=3965382d-4b6b-4de2-855f-2d4e2fb70dc7&token=IxGhrhoP9mnCWKXLJnL3UishFZUDXCfr', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(webhookPayload),
          });
          
          await logWebhook({
            lead_id: data.id,
            lead_name: data.nome || data.empresa,
            action: 'create',
            status: response.ok ? 'success' : 'error',
            status_code: response.status,
            error_message: response.ok ? null : await response.text(),
            payload: webhookPayload,
          });
          
          console.log('[useLeads] Webhook disparado com sucesso para o lead:', data.id);
        } catch (webhookError: any) {
          await logWebhook({
            lead_id: data.id,
            lead_name: data.nome || data.empresa,
            action: 'create',
            status: 'error',
            error_message: webhookError.message || 'Erro desconhecido',
            payload: webhookPayload,
          });
          console.error('[useLeads] Erro ao disparar webhook:', webhookError);
        }
      } else {
        console.log('[useLeads] Webhook não disparado - lead sem telefone:', data.id);
      }
      
      return data;
    } catch (error) {
      console.error('Erro ao criar lead:', error);
      throw error;
    }
  };

  const updateLead = async (id: string, leadData: any): Promise<Lead | null> => {
    try {
      // Apenas incluir campos que foram explicitamente passados (não undefined)
      const updateData: any = {};
      
      Object.keys(leadData).forEach(key => {
        if (leadData[key] !== undefined) {
          updateData[key] = leadData[key];
        }
      });

      const { data, error } = await (supabase as any)
        .from('leads')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      setLeads(prev => prev.map(lead => lead.id === id ? data : lead));
      
      return data;
    } catch (error) {
      console.error('Erro ao atualizar lead:', error);
      throw error;
    }
  };

  const linkLeadToClient = async (leadId: string, clientId: string): Promise<void> => {
    try {
      const { error } = await (supabase as any)
        .from('leads')
        .update({ client_id: clientId })
        .eq('id', leadId);

      if (error) throw error;

      setLeads(prev => prev.map(lead => 
        lead.id === leadId ? { ...lead, client_id: clientId } : lead
      ));
    } catch (error) {
      console.error('Erro ao vincular lead ao cliente:', error);
      throw error;
    }
  };

  const deleteLead = async (id: string): Promise<void> => {
    try {
      const { error } = await (supabase as any)
        .from('leads')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setLeads(prev => prev.filter(lead => lead.id !== id));
    } catch (error) {
      console.error('Erro ao deletar lead:', error);
      throw error;
    }
  };

  const getLeadsByOrigin = (origin: LeadOrigin) => {
    return leads.filter(lead => lead.origin === origin);
  };

  const getLeadStats = () => {
    const stats = {
      total: leads.length,
      organico: leads.filter(lead => lead.origin === 'organico').length,
      broker: leads.filter(lead => lead.origin === 'broker').length,
      indicacao: leads.filter(lead => lead.origin === 'indicacao').length,
      anuncio: leads.filter(lead => lead.origin === 'anuncio').length,
      ganhos: leads.filter(lead => lead.status === 'Ganho').length,
      perdidos: leads.filter(lead => lead.status?.includes('Lead Perdido')).length,
      propostas: leads.filter(lead => lead.status === 'Proposta Enviada').length,
    };

    return stats;
  };

  useEffect(() => {
    fetchLeads();
    
    const channel = (supabase as any)
      .channel('leads-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'leads' },
        (payload: any) => {
          if (payload.eventType === 'INSERT') {
            setLeads(prev => [payload.new as Lead, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setLeads(prev => prev.map(lead => 
              lead.id === (payload.new as Lead).id ? (payload.new as Lead) : lead
            ));
          } else if (payload.eventType === 'DELETE') {
            setLeads(prev => prev.filter(lead => lead.id !== (payload.old as Lead).id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return {
    leads,
    loading,
    totalCount,
    createLead,
    updateLead,
    deleteLead,
    linkLeadToClient,
    refetch: fetchLeads,
    getLeadsByOrigin,
    getLeadStats,
  };
};
