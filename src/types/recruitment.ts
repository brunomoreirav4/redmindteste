export interface RecruitmentColumn {
  id: string;
  name: string;
  color: string;
  order_index: number;
  created_at: string;
  updated_at: string;
}

export interface RecruitmentLead {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  position?: string;
  salary_expectation?: number;
  column_id?: string;
  notes?: string;
  linkedin_url?: string;
  portfolio_url?: string;
  drive_url?: string;
  custom_data?: Record<string, any>;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface RecruitmentCustomField {
  id: string;
  field_name: string;
  field_type: 'text' | 'number' | 'date' | 'select' | 'textarea';
  field_options?: any;
  order_index: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RecruitmentFile {
  id: string;
  lead_id: string;
  file_name: string;
  file_url: string;
  file_type?: string;
  file_size?: number;
  uploaded_by?: string;
  created_at: string;
}
