export type ChurnProduto = 'saber' | 'ter' | 'executar' | 'potencializar';
export type ChurnTipo = 'churn' | 'downsell' | 'churn_m0' | 'reembolso';
export type ChurnStatus = 'realizado' | 'aviso_previo' | 'revertido';
export type ChurnMotivo = 'resultado' | 'relacionamento' | 'inadimplencia';

export interface ChurnRecord {
  id: string;
  client_id: string;
  data_solicitacao: string;
  data_ultimo_pagamento: string | null;
  data_finalizacao: string | null;
  produto: ChurnProduto;
  tipo: ChurnTipo;
  valor: number;
  status: ChurnStatus;
  motivo: ChurnMotivo | null;
  created_at: string;
  updated_at: string;
}

export interface ChurnRecordWithClient extends ChurnRecord {
  client_name?: string;
  squad_id?: string;
}
