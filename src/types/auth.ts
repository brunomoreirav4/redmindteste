export interface Profile {
  id: string;
  user_id: string;
  name: string;
  email: string;
  cpf?: string;
  setor?: 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado';
  cargo?: string;
  approved: boolean;
  approved_by?: string;
  approved_at?: string;
  seniority?: 'trainee' | 'junior' | 'pleno' | 'senior' | 'especialista';
  current_level_id?: string;
  current_level?: {
    id: string;
    level_name: string;
    description?: string;
    required_credits: number;
    order_index: number;
  };
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: 'admin' | 'editor' | 'leitor' | 'cliente';
  created_at: string;
}

export interface UserWithRole extends Profile {
  roles: UserRole[];
  isAdmin: boolean;
  isClient: boolean;
  clientId?: string;
  clientName?: string;
}

export interface CreateUserData {
  email: string;
  password: string;
  name: string;
  cpf?: string;
  setor?: 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado';
  cargo?: string;
  role: 'admin' | 'editor' | 'leitor' | 'cliente';
  seniority?: 'trainee' | 'junior' | 'pleno' | 'senior' | 'especialista';
  current_level_id?: string;
}