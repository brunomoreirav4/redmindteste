export type MhsType = 'muito_desapontado' | 'pouco_desapontado' | 'nada_desapontado' | 'indiferente';

export interface ClientSatisfaction {
  id: string;
  client_id: string;
  survey_date: string;
  nps: number | null;
  mhs: MhsType | null;
  csat_atendimento: number | null;
  csat_campanhas: number | null;
  csat_copys: number | null;
  csat_designs: number | null;
  csat_prazos: number | null;
  csat_resultados: number | null;
  created_at: string;
  updated_at: string;
}

export interface ClientSatisfactionWithClient extends ClientSatisfaction {
  client_name?: string;
}
