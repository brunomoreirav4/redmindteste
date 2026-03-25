export interface IdeaLink {
  name: string;
  url: string;
}

export interface Idea {
  id: string;
  title: string;
  description: string | null;
  status: 'ideia' | 'andamento' | 'concluido' | 'arquivado';
  priority: 'baixa' | 'media' | 'alta' | 'urgente';
  assigned_to: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
  attachment_url: string | null;
  client_id: string | null;
  squad_id: string | null;
  expected_completion_date: string | null;
  links: IdeaLink[] | null;
}

export interface IdeaWithProfile extends Idea {
  assigned_profile?: {
    name: string;
    email: string;
  } | null;
  creator_profile?: {
    name: string;
    email: string;
  } | null;
  client_name?: string | null;
  squad_name?: string | null;
}

export interface CreateIdeaData {
  title: string;
  description?: string;
  status?: 'ideia' | 'andamento' | 'concluido' | 'arquivado';
  priority?: 'baixa' | 'media' | 'alta' | 'urgente';
  assigned_to?: string;
  attachment_url?: string;
  client_id?: string | null;
  squad_id?: string | null;
  expected_completion_date?: string | null;
  links?: IdeaLink[];
}

export interface UpdateIdeaData {
  title?: string;
  description?: string;
  status?: 'ideia' | 'andamento' | 'concluido' | 'arquivado';
  priority?: 'baixa' | 'media' | 'alta' | 'urgente';
  assigned_to?: string;
  attachment_url?: string;
  client_id?: string | null;
  squad_id?: string | null;
  expected_completion_date?: string | null;
  links?: IdeaLink[];
}

export const IDEA_STATUS = {
  ideia: 'Ideia',
  andamento: 'Andamento',
  concluido: 'Concluído',
  arquivado: 'Arquivado',
} as const;

export const IDEA_PRIORITY = {
  baixa: 'Baixa',
  media: 'Média',
  alta: 'Alta',
  urgente: 'Urgente',
} as const;

export const IDEA_STATUS_COLORS = {
  ideia: 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400',
  andamento: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  concluido: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  arquivado: 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400',
} as const;

export const IDEA_PRIORITY_COLORS = {
  baixa: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  media: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  alta: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  urgente: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
} as const;
