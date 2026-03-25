export type SaleType = 'Saber' | 'Ter' | 'Executar' | 'Potencializar';

export type SaleLeadOrigin = 'Broker' | 'Recomendação' | 'Indicação' | 'Atribuição' | 'Outbound' | 'Eventos' | 'Colab' | 'anuncio' | 'broker' | 'indicacao' | 'organico' | 'Deal broker' | 'Portal' | 'Recuperação Matriz' | 'M&A';

export type ServiceType = 
  | 'Estruturação Estratégica'
  | 'Estruturação Comercial'
  | 'Meta ads'
  | 'Google ads'
  | 'CRM'
  | 'Social Media'
  | 'Criativos'
  | 'Assessoria de Growth'
  | 'Landing Page'
  | 'Ecommerce'
  | 'Site Institucional';

export interface Sale {
  id: string;
  client_name: string;
  cnpj: string;
  stakeholder_name: string;
  lead_origin: SaleLeadOrigin;
  sale_type: SaleType;
  escopo_value: number;
  fee_value: number;
  total_value: number;
  contracted_services: ServiceType[];
  closer_id: string | null;
  sdr_id: string | null;
  sale_date: string;
  created_at: string;
  updated_at: string;
  lead_id?: string | null;
  client_id?: string | null;
  valor_venda?: number | null;
  produto?: string[] | null;
  forma_pagamento?: string | null;
  duracao_contrato?: string | null;
}

export interface SaleWithUserNames extends Sale {
  closer_name?: string;
  sdr_name?: string;
}

export interface CreateSaleData {
  client_name: string;
  cnpj: string;
  stakeholder_name: string;
  lead_origin: SaleLeadOrigin;
  sale_type: SaleType;
  escopo_value: number;
  fee_value: number;
  contracted_services: ServiceType[];
  closer_id: string | null;
  sdr_id: string | null;
  sale_date: string;
  duracao_contrato?: string | null;
}

export interface SaleFilters {
  startDate?: string;
  endDate?: string;
  closer_id?: string;
  sdr_id?: string;
  client_name?: string;
}