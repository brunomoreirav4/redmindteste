export interface QuestionOption {
  label: string;
  next_action?: {
    type: 'next_question' | 'next_step';
    question_id?: string;
  };
}

export interface OptimizationQuestion {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'radio' | 'checkbox' | 'select';
  options?: string[] | QuestionOption[];
  required?: boolean;
  next_step_action?: 'next' | 'next_step';
  condition?: {
    field: string;
    value: string | number | boolean;
  };
}

export interface OptimizationStep {
  id: string;
  title: string;
  questions: OptimizationQuestion[];
}

export interface OptimizationConfig {
  steps: OptimizationStep[];
}

export interface OptimizationFormConfig {
  id: string;
  platform: 'Meta' | 'Google';
  title: string;
  config_json: OptimizationConfig;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OptimizationSubmission {
  id: string;
  client_id: string;
  platform: 'Meta' | 'Google';
  optimization_data: Record<string, any>;
  responsible_user_id: string;
  approver_id?: string;
  approval_status: 'Pendente' | 'Aprovado' | 'Reprovado';
  rejection_reason?: string;
  approved_at?: string;
  submission_date: string;
  created_at: string;
  updated_at: string;
}
