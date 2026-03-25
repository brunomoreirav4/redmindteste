export type LeadOrigin = 'organico' | 'broker' | 'indicacao' | 'anuncio' | 'Atribuição' | 'Broker' | 'Colab' | 'Eventos' | 'Indicação' | 'Outbound' | 'Recomendação' | 'Deal broker' | 'Portal' | 'Recuperação Matriz';

export type LeadStatus = 
  | 'Ganho'
  | 'Lead Perdido'
  | 'Lead Perdido - SDR'
  | 'Lead Perdido - SDR - Sem Contato'
  | 'Proposta Enviada'
  | 'Reunião Agendada'
  | 'Tentativa de Contato'
  | 'NoShow'
  | 'Conexão';

export type ProdutoTipo = 'Assessoria' | 'Estruturação Estratégica';

export type ModeloVendas = 
  | 'Inside Sales'
  | 'PDV'
  | 'PDV + Inside'
  | 'Ecommerce + PDV';

export type FaturamentoTipo = 
  | 'Até 50 mil'
  | 'De 51 mil à 70 mil'
  | 'De 71 mil à 100 mil'
  | 'De 101 mil à 200 mil'
  | 'De 101 mil à 400 mil'
  | 'De 201 mil à 400 mil'
  | 'De 401 mil à 1 milhão'
  | 'De 1 à 4 milhões'
  | 'Acima de 4 milhões';

export type CargoTipo =
  | 'Sócio / Proprietário'
  | 'CEO / Diretor Executivo'
  | 'Diretor'
  | 'Gerente'
  | 'Coordenador'
  | 'Analista'
  | 'Sobrenome do Sócio';

export type UrgenciaTipo =
  | 'Imediatamente'
  | 'Em até três meses'
  | 'Ainda não sei'
  | '-';

// Lead Orgânico (Facebook, Google, etc.)
export interface LeadOrganico {
  empresa: string;
  nome: string;
  status: LeadStatus;
  dataCompra: string;
  horaCompra?: string;
  valorLead: number;
  cidade: string;
  estado: string;
  produto: ProdutoTipo;
  origem?: string; // Facebook, Google, etc.
  fazAnuncio?: string;
  socio: CargoTipo;
  urgencia: UrgenciaTipo;
  modeloVendas?: ModeloVendas;
  segmento?: string;
  faturamento: FaturamentoTipo;
  responsavelCompra: string;
  sdr: string;
  dataAgendamento?: string;
  closer?: string;
  dataReuniao?: string;
  recomendacoes?: number;
  valorVenda?: number;
  dataVenda?: string;
}

// Lead Broker (recomendações)
export interface LeadBroker {
  empresa: string;
  nome: string;
  status: LeadStatus;
  dataRecomendacao: string;
  indicador: string;
  canalOrigemRecomendacao: string;
  modeloVendas: ModeloVendas;
  segmento: string;
  faturamento: FaturamentoTipo;
  sdr: string;
  dataAgendamento?: string;
  closer?: string;
  dataReuniao?: string;
  recomendacoes?: number;
  valorVenda?: number;
  dataVenda?: string;
}

// Lead por Indicação
export interface LeadIndicacao {
  empresa: string;
  nome: string;
  status: LeadStatus;
  dataIndicacao: string;
  indicador: string;
  modeloVendas: ModeloVendas;
  segmento: string;
  faturamento?: FaturamentoTipo;
  sdr: string;
  dataAgendamento?: string;
  closer?: string;
  dataReuniao?: string;
  recomendacoes?: number;
  valorVenda?: number;
  dataVenda?: string;
}

// Lead por Anúncio (similar à indicação, mas específico para anúncios)
export interface LeadAnuncio {
  empresa: string;
  nome: string;
  status: LeadStatus;
  dataIndicacao: string;
  indicador: string;
  modeloVendas: ModeloVendas;
  segmento: string;
  faturamento?: FaturamentoTipo;
  sdr: string;
  dataAgendamento?: string;
  closer?: string;
  dataReuniao?: string;
  recomendacoes?: number;
  valorVenda?: number;
  dataVenda?: string;
}

export type Lead = LeadOrganico | LeadBroker | LeadIndicacao | LeadAnuncio;