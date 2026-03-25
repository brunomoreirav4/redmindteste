export type ClientType = 'Saber' | 'Ter' | 'Executar' | 'Potencializar';

export interface Client {
  id: string;
  name: string;
  type: ClientType;
  status: 'Ativo' | 'Inativo';
  manager?: string;
  logo_url?: string;
  metas?: string;
  vende?: string;
  diferenciais?: string;
  info_gerais?: string;
  resultados_esperados?: string;
  swot_cenario?: string;
  publico_alvo?: string;
  verba_midia?: string;
  boas_praticas_trafego?: string;
  ekyte_workspace_id?: string;
  ekyte_workspace_number?: number;
  ca_meta_ads?: number;
  investimento_google_ads?: number;
  investimento_meta_ads?: number;
  id_google_ads?: string;
  traffic_manager_id?: string;
  traffic_manager_name?: string;
  traffic_manager_email?: string;
  coordenador_id?: string;
  coordenador_name?: string;
  coordenador_email?: string;
  design_id?: string;
  design_name?: string;
  design_email?: string;
  social_media_id?: string;
  social_media_name?: string;
  social_media_email?: string;
  tech_id?: string;
  tech_name?: string;
  tech_email?: string;
  squad_id?: string;
  login_email?: string | null;
  manual_boas_praticas?: string;
  modulos_contratados?: string[];
  created_at: string;
  updated_at: string;
  links?: ClientLink[];
  fee_value?: number;
  escopo_value?: number;
  client_start_date?: string;
  client_end_date?: string;
  stakeholder_name?: string;
  stakeholder_phone?: string;
  cnpj?: string;
  company_address?: string;
  teve_primeiro_checkin?: boolean;
  pilar_relacionamento?: number | null;
  pilar_vendas?: number | null;
  pilar_entregas_prazo?: number | null;
  pilar_entregas_qualidade?: number | null;
  nota_final?: number | null;
  flag_saude?: 'Onboarding' | 'Danger' | 'Care' | 'Safe' | null;
  // Identidade Visual
  logo_drive_url?: string;
  cor_principal?: string;
  cor_secundaria?: string;
  cor_apoio?: string;
  tipografia_principal?: string;
  tipografia_secundaria?: string;
  tom_de_voz?: string;
  estilos?: string[];
  boas_praticas_identidade?: string;
  o_que_evitar?: string;
  metas_cliente?: string;
  objetivo_smart?: string;
  kpi_1?: string;
  kpi_2?: string;
  kpi_3?: string;
  meta_tipo?: string;
  meta_valor?: number;
  objetivo_smart_tipo?: string;
  objetivo_smart_valor?: number;
  kpi_1_tipo?: string;
  kpi_1_valor?: number;
  kpi_2_tipo?: string;
  kpi_2_valor?: number;
  kpi_3_tipo?: string;
  kpi_3_valor?: number;
}

export interface ClientLink {
  id: string;
  client_id: string;
  name: string;
  url: string;
  created_at: string;
}

export interface CreateClientData {
  name: string;
  type: ClientType;
  status?: 'Ativo' | 'Inativo';
  manager?: string;
  logo_url?: string;
  metas?: string;
  vende?: string;
  diferenciais?: string;
  info_gerais?: string;
  resultados_esperados?: string;
  swot_cenario?: string;
  publico_alvo?: string;
  verba_midia?: string;
  boas_praticas_trafego?: string;
  principais_concorrentes?: string;
  ekyte_workspace_id?: string;
  ekyte_workspace_number?: number;
  ca_meta_ads?: number;
  investimento_google_ads?: number;
  investimento_meta_ads?: number;
  id_google_ads?: string;
  traffic_manager_id?: string;
  traffic_manager_name?: string;
  traffic_manager_email?: string;
  login_email?: string | null;
  manual_boas_praticas?: string;
  modulos_contratados?: string[];
  fee_value?: number;
  escopo_value?: number;
  observacoes_precificacao?: string;
  client_start_date?: string;
  client_end_date?: string;
  stakeholder_name?: string;
  stakeholder_phone?: string;
  cnpj?: string;
  company_address?: string;
  // Novos campos de Público Alvo
  icp?: string;
  dores?: string;
  desejos?: string;
  persona?: string;
  // Novos campos de SWOT
  forcas?: string;
  fraquezas?: string;
  oportunidades?: string;
  ameacas?: string;
  teve_primeiro_checkin?: boolean;
  pilar_relacionamento?: number | null;
  pilar_vendas?: number | null;
  pilar_entregas_prazo?: number | null;
  pilar_entregas_qualidade?: number | null;
  // Identidade Visual
  logo_drive_url?: string;
  cor_principal?: string;
  cor_secundaria?: string;
  cor_apoio?: string;
  tipografia_principal?: string;
  tipografia_secundaria?: string;
  tom_de_voz?: string;
  estilos?: string[];
  boas_praticas_identidade?: string;
  o_que_evitar?: string;
  metas_cliente?: string;
  objetivo_smart?: string;
  kpi_1?: string;
  kpi_2?: string;
  kpi_3?: string;
  meta_tipo?: string;
  meta_valor?: number;
  objetivo_smart_tipo?: string;
  objetivo_smart_valor?: number;
  kpi_1_tipo?: string;
  kpi_1_valor?: number;
  kpi_2_tipo?: string;
  kpi_2_valor?: number;
  kpi_3_tipo?: string;
  kpi_3_valor?: number;
}

export interface UpdateClientData extends Partial<CreateClientData> {}

export interface KickoffAnswer {
  id: string;
  client_id: string;
  submission_date: string;
  answers: Record<string, any>;
  created_at?: string;
}

export interface MeetingTranscription {
  id: string;
  client_id: string;
  meeting_date: string;
  title: string;
  transcript_text: string;
  created_at?: string;
}

export type NodeType = 'pasta' | 'link' | 'pagina';

export interface ClientNode {
  id: string;
  client_id: string;
  parent_id: string | null;
  title: string;
  icon: string | null;
  node_type: NodeType;
  content: any;
  order_index: number;
  created_at?: string;
  updated_at?: string;
  children?: ClientNode[];
}