
-- ============================================================
-- Migration: Create all missing tables for Cloud migration
-- ============================================================

-- 1. profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  name text NOT NULL,
  email text NOT NULL,
  cpf text,
  setor text,
  cargo text,
  approved boolean NOT NULL DEFAULT false,
  approved_by uuid,
  approved_at timestamptz,
  seniority text,
  current_level_id uuid,
  current_month_usage integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins can manage all profiles" ON public.profiles FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Allow insert profiles" ON public.profiles FOR INSERT TO authenticated WITH CHECK (true);

-- 2. seniority_levels
CREATE TABLE IF NOT EXISTS public.seniority_levels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  level_name text NOT NULL,
  description text,
  required_credits integer DEFAULT 0,
  order_index integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.seniority_levels ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view seniority_levels" ON public.seniority_levels FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins manage seniority_levels" ON public.seniority_levels FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. leads
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  origin text NOT NULL DEFAULT 'Portal',
  empresa text NOT NULL DEFAULT '',
  nome text NOT NULL DEFAULT '',
  telefone text,
  status text DEFAULT 'Tentativa de Contato',
  segmento text,
  modelo_vendas text,
  faturamento text,
  faturamento_tipo text,
  sdr text,
  bdr text,
  closer text,
  data_agendamento text,
  data_reuniao text,
  data_venda text,
  valor_venda numeric,
  recomendacoes integer DEFAULT 0,
  data_compra text,
  hora_compra text,
  valor_lead numeric,
  cidade text,
  estado text,
  produto text,
  origem_especifica text,
  faz_anuncio text,
  socio text,
  urgencia text,
  responsavel_compra text,
  data_recomendacao text,
  canal_origem_recomendacao text,
  data_indicacao text,
  indicador text,
  origem_evento text,
  client_id uuid,
  origem_externa boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view leads" ON public.leads FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can insert leads" ON public.leads FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can update leads" ON public.leads FOR UPDATE USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can delete leads" ON public.leads FOR DELETE USING (auth.uid() IS NOT NULL);

-- 4. lead_transcriptions
CREATE TABLE IF NOT EXISTS public.lead_transcriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  title text NOT NULL,
  meeting_date date NOT NULL,
  transcript_text text NOT NULL,
  is_vectorized boolean DEFAULT false,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lead_transcriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage lead_transcriptions" ON public.lead_transcriptions FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 5. lead_transcription_chunks
CREATE TABLE IF NOT EXISTS public.lead_transcription_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  origin_transcription_id uuid REFERENCES public.lead_transcriptions(id) ON DELETE CASCADE,
  chunk_content text NOT NULL,
  chunk_index integer NOT NULL DEFAULT 0,
  embedding text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lead_transcription_chunks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage lead_transcription_chunks" ON public.lead_transcription_chunks FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 6. lead_files
CREATE TABLE IF NOT EXISTS public.lead_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lead_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage lead_files" ON public.lead_files FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 7. lead_links
CREATE TABLE IF NOT EXISTS public.lead_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.leads(id) ON DELETE CASCADE,
  name text NOT NULL,
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lead_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage lead_links" ON public.lead_links FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 8. features
CREATE TABLE IF NOT EXISTS public.features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text,
  status text NOT NULL DEFAULT 'backlog',
  tipo text NOT NULL DEFAULT 'melhoria',
  prioridade text,
  anexo_url text,
  solicitante_id uuid,
  created_by uuid,
  versao text,
  responsavel text,
  responsavel_execucao_id uuid,
  impacto text,
  motivo_rejeicao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.features ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage features" ON public.features FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 9. feature_comments
CREATE TABLE IF NOT EXISTS public.feature_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  feature_id uuid NOT NULL REFERENCES public.features(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  comment_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.feature_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage feature_comments" ON public.feature_comments FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 10. squads
CREATE TABLE IF NOT EXISTS public.squads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.squads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage squads" ON public.squads FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 11. squad_members
CREATE TABLE IF NOT EXISTS public.squad_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  squad_id uuid NOT NULL REFERENCES public.squads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(squad_id, user_id)
);
ALTER TABLE public.squad_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage squad_members" ON public.squad_members FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 12. page_settings
CREATE TABLE IF NOT EXISTS public.page_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  name text NOT NULL,
  is_visible boolean DEFAULT true,
  display_order integer DEFAULT 0,
  icon text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.page_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view page_settings" ON public.page_settings FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage page_settings" ON public.page_settings FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 13. monetizacao
CREATE TABLE IF NOT EXISTS public.monetizacao (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mes text NOT NULL,
  receita_total numeric DEFAULT 0,
  mrr_ativo numeric DEFAULT 0,
  clientes_total integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.monetizacao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage monetizacao" ON public.monetizacao FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 14. vendas
CREATE TABLE IF NOT EXISTS public.vendas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mes text NOT NULL,
  tipo text NOT NULL,
  valor numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.vendas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage vendas" ON public.vendas FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 15. churn
CREATE TABLE IF NOT EXISTS public.churn (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mes text NOT NULL,
  valor_churn numeric DEFAULT 0,
  clientes_churn integer DEFAULT 0,
  taxa_churn numeric DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.churn ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage churn" ON public.churn FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 16. client_users
CREATE TABLE IF NOT EXISTS public.client_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, client_id)
);
ALTER TABLE public.client_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage client_users" ON public.client_users FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 17. google_ads_insights
CREATE TABLE IF NOT EXISTS public.google_ads_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  account_id text,
  account_name text,
  campaign_id text,
  campaign_name text,
  ad_group_id text,
  ad_group_name text,
  ad_id text,
  ad_name text,
  date date,
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  spend numeric DEFAULT 0,
  conversions numeric DEFAULT 0,
  cost_per_conversion numeric,
  ctr numeric,
  cpc numeric,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.google_ads_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view google_ads_insights" ON public.google_ads_insights FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can insert google_ads_insights" ON public.google_ads_insights FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update google_ads_insights" ON public.google_ads_insights FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete google_ads_insights" ON public.google_ads_insights FOR DELETE USING (auth.uid() IS NOT NULL);

-- 18. meta_ads_insights
CREATE TABLE IF NOT EXISTS public.meta_ads_insights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  account_id text NOT NULL,
  account_name text NOT NULL,
  date_start text,
  date_stop text,
  date date,
  campaign_id text,
  campaign_name text,
  adset_id text,
  adset_name text,
  ad_id text,
  ad_name text,
  impressions integer,
  reach integer,
  frequency numeric,
  clicks integer,
  unique_clicks integer,
  inline_link_clicks integer,
  spend numeric,
  cpm numeric,
  cpc numeric,
  ctr numeric,
  inline_link_click_ctr numeric,
  cost_per_inline_link_click numeric,
  cost_per_unique_click numeric,
  conversions_leads integer,
  cost_per_conversion_leads numeric,
  conversions_messaging integer,
  cost_per_conversion_messaging numeric,
  add_to_cart integer,
  checkouts_initiated integer,
  purchases integer,
  roas numeric,
  customer_name text,
  customer_phone text,
  customer_email text,
  raw_actions jsonb,
  raw_cost_per_action jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.meta_ads_insights ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view meta_ads_insights" ON public.meta_ads_insights FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Authenticated users can insert meta_ads_insights" ON public.meta_ads_insights FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users can update meta_ads_insights" ON public.meta_ads_insights FOR UPDATE USING (true);
CREATE POLICY "Authenticated users can delete meta_ads_insights" ON public.meta_ads_insights FOR DELETE USING (auth.uid() IS NOT NULL);

-- 19. courses
CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  cover_url text,
  banner_url text,
  instructor text,
  duration_hours numeric,
  level text,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view courses" ON public.courses FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage courses" ON public.courses FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 20. course_modules
CREATE TABLE IF NOT EXISTS public.course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  cover_url text,
  order_index integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view course_modules" ON public.course_modules FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage course_modules" ON public.course_modules FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 21. lessons
CREATE TABLE IF NOT EXISTS public.lessons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id uuid NOT NULL REFERENCES public.course_modules(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  cover_url text,
  video_url text,
  duration_minutes numeric,
  order_index integer DEFAULT 0,
  is_free boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view lessons" ON public.lessons FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage lessons" ON public.lessons FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 22. lesson_files
CREATE TABLE IF NOT EXISTS public.lesson_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lesson_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view lesson_files" ON public.lesson_files FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage lesson_files" ON public.lesson_files FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 23. user_course_progress
CREATE TABLE IF NOT EXISTS public.user_course_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  last_lesson_id uuid,
  completed_lessons integer DEFAULT 0,
  total_lessons integer DEFAULT 0,
  progress_percentage numeric DEFAULT 0,
  last_watched_at timestamptz DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, course_id)
);
ALTER TABLE public.user_course_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own course progress" ON public.user_course_progress FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 24. user_lesson_progress
CREATE TABLE IF NOT EXISTS public.user_lesson_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  completed boolean DEFAULT false,
  watched_percentage numeric DEFAULT 0,
  last_position_seconds numeric DEFAULT 0,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);
ALTER TABLE public.user_lesson_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can manage own lesson progress" ON public.user_lesson_progress FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 25. lesson_comments
CREATE TABLE IF NOT EXISTS public.lesson_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  comment_text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.lesson_comments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage lesson_comments" ON public.lesson_comments FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 26. lesson_ratings
CREATE TABLE IF NOT EXISTS public.lesson_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  rating integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);
ALTER TABLE public.lesson_ratings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage lesson_ratings" ON public.lesson_ratings FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 27. client_course_access
CREATE TABLE IF NOT EXISTS public.client_course_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(client_id, course_id)
);
ALTER TABLE public.client_course_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage client_course_access" ON public.client_course_access FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 28. churn_records
CREATE TABLE IF NOT EXISTS public.churn_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  data_solicitacao date NOT NULL,
  data_ultimo_pagamento date,
  data_finalizacao date,
  produto text NOT NULL,
  tipo text NOT NULL,
  valor numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'realizado',
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.churn_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage churn_records" ON public.churn_records FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 29. client_satisfaction
CREATE TABLE IF NOT EXISTS public.client_satisfaction (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  survey_date date NOT NULL,
  nps integer,
  mhs text,
  csat_atendimento integer,
  csat_campanhas integer,
  csat_copys integer,
  csat_designs integer,
  csat_prazos integer,
  csat_resultados integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.client_satisfaction ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage client_satisfaction" ON public.client_satisfaction FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 30. optimization_form_config
CREATE TABLE IF NOT EXISTS public.optimization_form_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  platform text NOT NULL,
  title text NOT NULL,
  config_json jsonb NOT NULL DEFAULT '{}',
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.optimization_form_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can view optimization_form_config" ON public.optimization_form_config FOR SELECT USING (auth.uid() IS NOT NULL);
CREATE POLICY "Admins can manage optimization_form_config" ON public.optimization_form_config FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- 31. optimization_submissions
CREATE TABLE IF NOT EXISTS public.optimization_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id),
  platform text NOT NULL,
  optimization_data jsonb NOT NULL DEFAULT '{}',
  responsible_user_id uuid NOT NULL,
  approver_id uuid,
  approval_status text DEFAULT 'Pendente',
  rejection_reason text,
  approved_at timestamptz,
  submission_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.optimization_submissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage optimization_submissions" ON public.optimization_submissions FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 32. playbooks
CREATE TABLE IF NOT EXISTS public.playbooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  titulo text NOT NULL,
  descricao text,
  conteudo text,
  categoria text,
  status text NOT NULL DEFAULT 'ativo',
  created_by uuid,
  tags text[],
  link_url text,
  is_public boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.playbooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage playbooks" ON public.playbooks FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 33. ideas
CREATE TABLE IF NOT EXISTS public.ideas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  status text NOT NULL DEFAULT 'ideia',
  priority text NOT NULL DEFAULT 'media',
  assigned_to uuid,
  created_by uuid NOT NULL,
  attachment_url text,
  client_id uuid REFERENCES public.clients(id),
  squad_id uuid REFERENCES public.squads(id),
  expected_completion_date date,
  links jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ideas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage ideas" ON public.ideas FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 34. social_media_posts
CREATE TABLE IF NOT EXISTS public.social_media_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id),
  title text,
  content text,
  platform text,
  status text DEFAULT 'rascunho',
  scheduled_date date,
  scheduled_time time,
  posted_at timestamptz,
  created_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  rejection_reason text,
  creative_link text,
  client_comments text,
  client_feedback_at timestamptz,
  copy text,
  info text,
  campaign text,
  editorial_theme text,
  post_type text,
  share_token text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.social_media_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage social_media_posts" ON public.social_media_posts FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 35. calendar_shares
CREATE TABLE IF NOT EXISTS public.calendar_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  share_token text NOT NULL UNIQUE,
  created_by uuid,
  expires_at timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.calendar_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage calendar_shares" ON public.calendar_shares FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 36. shortcut_categories
CREATE TABLE IF NOT EXISTS public.shortcut_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id uuid REFERENCES public.shortcut_categories(id),
  name text NOT NULL,
  description text,
  icon text,
  color text,
  display_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.shortcut_categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage shortcut_categories" ON public.shortcut_categories FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 37. shortcuts
CREATE TABLE IF NOT EXISTS public.shortcuts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.shortcut_categories(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  url text NOT NULL,
  display_order integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.shortcuts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage shortcuts" ON public.shortcuts FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 38. recruitment_columns
CREATE TABLE IF NOT EXISTS public.recruitment_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  color text DEFAULT '#3b82f6',
  order_index integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.recruitment_columns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage recruitment_columns" ON public.recruitment_columns FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 39. recruitment_leads
CREATE TABLE IF NOT EXISTS public.recruitment_leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  email text,
  phone text,
  position text,
  salary_expectation numeric,
  column_id uuid REFERENCES public.recruitment_columns(id) ON DELETE SET NULL,
  notes text,
  linkedin_url text,
  portfolio_url text,
  drive_url text,
  custom_data jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.recruitment_leads ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage recruitment_leads" ON public.recruitment_leads FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 40. recruitment_custom_fields
CREATE TABLE IF NOT EXISTS public.recruitment_custom_fields (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  field_name text NOT NULL,
  field_type text NOT NULL DEFAULT 'text',
  field_options jsonb,
  order_index integer DEFAULT 0,
  is_active boolean DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.recruitment_custom_fields ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage recruitment_custom_fields" ON public.recruitment_custom_fields FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 41. recruitment_files
CREATE TABLE IF NOT EXISTS public.recruitment_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid NOT NULL REFERENCES public.recruitment_leads(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_url text NOT NULL,
  file_type text,
  file_size integer,
  uploaded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.recruitment_files ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage recruitment_files" ON public.recruitment_files FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 42. monetizacao_columns
CREATE TABLE IF NOT EXISTS public.monetizacao_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  order_index integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.monetizacao_columns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage monetizacao_columns" ON public.monetizacao_columns FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 43. monetizacao_deals
CREATE TABLE IF NOT EXISTS public.monetizacao_deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  client_id uuid REFERENCES public.clients(id),
  responsavel_id uuid,
  closer_id uuid,
  fee_value numeric,
  ot_value numeric,
  variavel_percent numeric,
  tipo_pagamento text,
  tipo_monetizacao text,
  produtos text[],
  observacoes text,
  status text DEFAULT 'ativo',
  data_ganho date,
  data_account_planning date,
  step text,
  data_deadline date,
  data_mao_levantada date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.monetizacao_deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage monetizacao_deals" ON public.monetizacao_deals FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 44. monetizacao_deal_columns
CREATE TABLE IF NOT EXISTS public.monetizacao_deal_columns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  deal_id uuid NOT NULL REFERENCES public.monetizacao_deals(id) ON DELETE CASCADE,
  column_id uuid NOT NULL REFERENCES public.monetizacao_columns(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.monetizacao_deal_columns ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage monetizacao_deal_columns" ON public.monetizacao_deal_columns FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 45. client_nodes
CREATE TABLE IF NOT EXISTS public.client_nodes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.client_nodes(id) ON DELETE CASCADE,
  title text NOT NULL,
  icon text,
  node_type text NOT NULL DEFAULT 'pasta',
  content jsonb,
  order_index integer DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.client_nodes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage client_nodes" ON public.client_nodes FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 46. ekyte_workspaces
CREATE TABLE IF NOT EXISTS public.ekyte_workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ekyte_workspaces ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage ekyte_workspaces" ON public.ekyte_workspaces FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);

-- 47. ekyte_tasks (used by edge function)
CREATE TABLE IF NOT EXISTS public.ekyte_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id text,
  workspace_name text,
  task_id text,
  task_name text,
  status text,
  due_date date,
  assignee text,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.ekyte_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Authenticated users can manage ekyte_tasks" ON public.ekyte_tasks FOR ALL USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
