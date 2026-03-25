import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface MonetizacaoColumn { id: string; title: string; order_index: number; created_at: string; updated_at: string; }
export interface MonetizacaoDeal { id: string; nome: string; client_id?: string; responsavel_id?: string; closer_id?: string; fee_value?: number; ot_value?: number; variavel_percent?: number; tipo_pagamento?: string; tipo_monetizacao?: string; produtos?: string[]; observacoes?: string; status?: string; created_at: string; updated_at: string; }
export interface DealColumnMapping { id: string; deal_id: string; column_id: string; created_at: string; }
export type MonetizacaoDealWithRelations = MonetizacaoDeal & { client?: { name: string } | null; responsavel?: { name: string } | null; data_ganho?: string; data_account_planning?: string; step?: string; data_deadline?: string; data_mao_levantada?: string; data_proposta_enviada?: string; data_finalizacao_ot?: string; motivo_perda?: string; };

const VALID_DEAL_COLUMNS = [
  'nome', 'client_id', 'closer_id', 'responsavel_id', 'fee_value', 'ot_value',
  'variavel_percent', 'tipo_pagamento', 'tipo_monetizacao', 'produtos', 'observacoes',
  'status', 'step', 'data_account_planning', 'data_deadline', 'data_ganho',
  'data_mao_levantada', 'data_proposta_enviada', 'data_finalizacao_ot', 'motivo_perda',
];

const sanitizeDealPayload = (data: any) => {
  const sanitized: Record<string, any> = {};
  for (const key of VALID_DEAL_COLUMNS) {
    if (key in data && data[key] !== undefined) {
      sanitized[key] = data[key];
    }
  }
  return sanitized;
};

export const useMonetizacaoDeals = () => {
  const [columns, setColumns] = useState<MonetizacaoColumn[]>([]);
  const [deals, setDeals] = useState<MonetizacaoDealWithRelations[]>([]);
  const [dealMappings, setDealMappings] = useState<DealColumnMapping[]>([]);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const fetchColumns = async () => {
    const { data, error } = await (supabase as any).from('monetizacao_columns').select('*').order('order_index', { ascending: true });
    if (!error) setColumns(data || []);
    return data || [];
  };

  const fetchDeals = async () => {
    const { data, error } = await (supabase as any).from('monetizacao_deals').select('*').order('created_at', { ascending: false });
    if (error) return [];
    const dealsWithRelations = await Promise.all((data || []).map(async (deal: any) => {
      const dealWithRelations: any = { ...deal };
      if (deal.client_id) {
        const { data: clientData } = await (supabase as any).from('clients').select('name').eq('id', deal.client_id).single();
        dealWithRelations.client = clientData;
      }
      if (deal.responsavel_id) {
        const { data: responsavelData } = await (supabase as any).from('profiles').select('name').eq('user_id', deal.responsavel_id).single();
        dealWithRelations.responsavel = responsavelData;
      }
      return dealWithRelations;
    }));
    setDeals(dealsWithRelations);
    return dealsWithRelations;
  };

  const fetchDealMappings = async () => {
    const { data, error } = await (supabase as any).from('monetizacao_deal_columns').select('*');
    if (!error) setDealMappings(data || []);
    return data || [];
  };

  const refetchAll = async () => {
    await Promise.all([fetchColumns(), fetchDeals(), fetchDealMappings()]);
  };

  const createColumn = async (column: any) => { await (supabase as any).from('monetizacao_columns').insert(column); await fetchColumns(); };
  const updateColumn = async (id: string, updates: any) => { await (supabase as any).from('monetizacao_columns').update(updates).eq('id', id); await fetchColumns(); };
  const deleteColumn = async (id: string) => { await (supabase as any).from('monetizacao_columns').delete().eq('id', id); await fetchColumns(); };

  const updateDealMapping = async (dealId: string, columnId: string): Promise<boolean> => {
    // Delete existing mapping first
    const { error: deleteError } = await (supabase as any).from('monetizacao_deal_columns').delete().eq('deal_id', dealId);
    if (deleteError) {
      console.error('Error deleting deal mapping:', deleteError);
      return false;
    }
    // Insert new mapping
    const { error: insertError } = await (supabase as any).from('monetizacao_deal_columns').insert({ deal_id: dealId, column_id: columnId });
    if (insertError) {
      console.error('Error inserting deal mapping:', insertError);
      return false;
    }
    return true;
  };

  const createDeal = async (deal: any, columnId: string) => {
    const { data: columnData } = await (supabase as any).from('monetizacao_columns').select('title').eq('id', columnId).single();
    const sanitized = sanitizeDealPayload({ ...deal, status: columnData?.title });
    const { data, error } = await (supabase as any).from('monetizacao_deals').insert([sanitized]).select().single();
    if (error) {
      toast({ title: 'Erro ao criar deal', description: error.message, variant: 'destructive' });
      return false;
    }
    if (data) {
      const mappingOk = await updateDealMapping(data.id, columnId);
      if (!mappingOk) {
        toast({ title: 'Erro ao vincular deal à coluna', variant: 'destructive' });
        return false;
      }
    }
    await refetchAll();
    return true;
  };

  const updateDeal = async (id: string, updates: any, columnId?: string): Promise<boolean> => {
    const sanitized = sanitizeDealPayload(updates);
    
    if (columnId) {
      const { data: columnData, error: colError } = await (supabase as any).from('monetizacao_columns').select('title').eq('id', columnId).single();
      if (colError || !columnData) {
        toast({ title: 'Erro ao buscar coluna', description: colError?.message, variant: 'destructive' });
        return false;
      }
      sanitized.status = columnData.title;
      
      const mappingOk = await updateDealMapping(id, columnId);
      if (!mappingOk) {
        toast({ title: 'Erro ao atualizar vínculo da coluna', variant: 'destructive' });
        return false;
      }
    }
    
    const { error } = await (supabase as any).from('monetizacao_deals').update(sanitized).eq('id', id);
    if (error) {
      toast({ title: 'Erro ao atualizar deal', description: error.message, variant: 'destructive' });
      return false;
    }
    
    await refetchAll();
    return true;
  };

  const deleteDeal = async (id: string) => {
    await (supabase as any).from('monetizacao_deal_columns').delete().eq('deal_id', id);
    await (supabase as any).from('monetizacao_deals').delete().eq('id', id);
    await refetchAll();
  };

  const moveDealToColumn = async (dealId: string, columnId: string) => {
    const { data: columnData, error: colError } = await (supabase as any).from('monetizacao_columns').select('id, title').eq('id', columnId).single();
    if (colError || !columnData) {
      toast({ title: 'Erro ao mover deal', description: 'Coluna não encontrada', variant: 'destructive' });
      return;
    }
    
    // Update status on the deal
    const { error: statusError } = await (supabase as any).from('monetizacao_deals').update({ status: columnData.title }).eq('id', dealId);
    if (statusError) {
      toast({ title: 'Erro ao atualizar status', description: statusError.message, variant: 'destructive' });
      return;
    }
    
    // Update mapping
    const mappingOk = await updateDealMapping(dealId, columnId);
    if (!mappingOk) {
      toast({ title: 'Erro ao mover deal', description: 'Falha ao atualizar vínculo', variant: 'destructive' });
      return;
    }
    
    await refetchAll();
  };

  const getDealsByColumn = (columnId: string) => {
    const mappedDealIds = dealMappings.filter(m => m.column_id === columnId).map(m => m.deal_id);
    return deals.filter(d => mappedDealIds.includes(d.id));
  };

  useEffect(() => { setLoading(true); Promise.all([fetchColumns(), fetchDeals(), fetchDealMappings()]).finally(() => setLoading(false)); }, []);

  return { columns, deals, dealMappings, loading, createColumn, updateColumn, deleteColumn, createDeal, updateDeal, deleteDeal, moveDealToColumn, getDealsByColumn, refetch: refetchAll };
};
