export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_usage_logs: {
        Row: {
          client_id: string | null
          cost_estimate: number
          created_at: string
          feature_used: string
          id: string
          input_tokens: number
          lead_id: string | null
          model_used: string
          output_tokens: number
          provider: string
          total_tokens: number
          user_id: string
        }
        Insert: {
          client_id?: string | null
          cost_estimate?: number
          created_at?: string
          feature_used: string
          id?: string
          input_tokens?: number
          lead_id?: string | null
          model_used: string
          output_tokens?: number
          provider: string
          total_tokens?: number
          user_id: string
        }
        Update: {
          client_id?: string | null
          cost_estimate?: number
          created_at?: string
          feature_used?: string
          id?: string
          input_tokens?: number
          lead_id?: string | null
          model_used?: string
          output_tokens?: number
          provider?: string
          total_tokens?: number
          user_id?: string
        }
        Relationships: []
      }
      calendar_shares: {
        Row: {
          client_id: string
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          is_active: boolean | null
          share_token: string
        }
        Insert: {
          client_id: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          share_token: string
        }
        Update: {
          client_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean | null
          share_token?: string
        }
        Relationships: []
      }
      cargos: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          descricao: string | null
          formato_okr: string | null
          id: string
          modo_cumulatividade: string | null
          nome: string
          senioridade_minima: string | null
          tem_matriz_desenvolvimento: boolean | null
          tem_trilhas: boolean | null
          updated_at: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          formato_okr?: string | null
          id?: string
          modo_cumulatividade?: string | null
          nome: string
          senioridade_minima?: string | null
          tem_matriz_desenvolvimento?: boolean | null
          tem_trilhas?: boolean | null
          updated_at?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          descricao?: string | null
          formato_okr?: string | null
          id?: string
          modo_cumulatividade?: string | null
          nome?: string
          senioridade_minima?: string | null
          tem_matriz_desenvolvimento?: boolean | null
          tem_trilhas?: boolean | null
          updated_at?: string | null
        }
        Relationships: []
      }
      churn: {
        Row: {
          clientes_churn: number | null
          created_at: string
          id: string
          mes: string
          taxa_churn: number | null
          valor_churn: number | null
        }
        Insert: {
          clientes_churn?: number | null
          created_at?: string
          id?: string
          mes: string
          taxa_churn?: number | null
          valor_churn?: number | null
        }
        Update: {
          clientes_churn?: number | null
          created_at?: string
          id?: string
          mes?: string
          taxa_churn?: number | null
          valor_churn?: number | null
        }
        Relationships: []
      }
      churn_records: {
        Row: {
          client_id: string
          created_at: string
          data_finalizacao: string | null
          data_solicitacao: string
          data_ultimo_pagamento: string | null
          id: string
          motivo: string | null
          produto: string
          status: string
          tipo: string
          updated_at: string
          valor: number
        }
        Insert: {
          client_id: string
          created_at?: string
          data_finalizacao?: string | null
          data_solicitacao: string
          data_ultimo_pagamento?: string | null
          id?: string
          motivo?: string | null
          produto: string
          status?: string
          tipo: string
          updated_at?: string
          valor?: number
        }
        Update: {
          client_id?: string
          created_at?: string
          data_finalizacao?: string | null
          data_solicitacao?: string
          data_ultimo_pagamento?: string | null
          id?: string
          motivo?: string | null
          produto?: string
          status?: string
          tipo?: string
          updated_at?: string
          valor?: number
        }
        Relationships: [
          {
            foreignKeyName: "churn_records_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_creatives: {
        Row: {
          client_id: string
          created_at: string
          description: string | null
          id: string
          media_type: string
          source_type: string
          title: string
          updated_at: string
          url: string
        }
        Insert: {
          client_id: string
          created_at?: string
          description?: string | null
          id?: string
          media_type: string
          source_type: string
          title: string
          updated_at?: string
          url: string
        }
        Update: {
          client_id?: string
          created_at?: string
          description?: string | null
          id?: string
          media_type?: string
          source_type?: string
          title?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      client_kickoff_answers: {
        Row: {
          answers: Json
          client_id: string
          created_at: string
          id: string
          submission_date: string
        }
        Insert: {
          answers?: Json
          client_id: string
          created_at?: string
          id?: string
          submission_date: string
        }
        Update: {
          answers?: Json
          client_id?: string
          created_at?: string
          id?: string
          submission_date?: string
        }
        Relationships: []
      }
      client_links: {
        Row: {
          client_id: string
          created_at: string
          id: string
          name: string
          url: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          name: string
          url: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          name?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_links_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      client_nodes: {
        Row: {
          client_id: string
          content: Json | null
          created_at: string
          icon: string | null
          id: string
          node_type: string
          order_index: number | null
          parent_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          client_id: string
          content?: Json | null
          created_at?: string
          icon?: string | null
          id?: string
          node_type?: string
          order_index?: number | null
          parent_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          content?: Json | null
          created_at?: string
          icon?: string | null
          id?: string
          node_type?: string
          order_index?: number | null
          parent_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      client_satisfaction: {
        Row: {
          client_id: string
          created_at: string
          csat_atendimento: number | null
          csat_campanhas: number | null
          csat_copys: number | null
          csat_designs: number | null
          csat_prazos: number | null
          csat_resultados: number | null
          id: string
          mhs: string | null
          nps: number | null
          survey_date: string
          updated_at: string
        }
        Insert: {
          client_id: string
          created_at?: string
          csat_atendimento?: number | null
          csat_campanhas?: number | null
          csat_copys?: number | null
          csat_designs?: number | null
          csat_prazos?: number | null
          csat_resultados?: number | null
          id?: string
          mhs?: string | null
          nps?: number | null
          survey_date: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          created_at?: string
          csat_atendimento?: number | null
          csat_campanhas?: number | null
          csat_copys?: number | null
          csat_designs?: number | null
          csat_prazos?: number | null
          csat_resultados?: number | null
          id?: string
          mhs?: string | null
          nps?: number | null
          survey_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      client_transcriptions: {
        Row: {
          client_id: string
          created_at: string
          id: string
          meeting_date: string
          recording_url: string | null
          title: string
          transcript_text: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          meeting_date: string
          recording_url?: string | null
          title: string
          transcript_text: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          meeting_date?: string
          recording_url?: string | null
          title?: string
          transcript_text?: string
        }
        Relationships: []
      }
      client_users: {
        Row: {
          client_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_users_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          ameacas: string | null
          boas_praticas_identidade: string | null
          boas_praticas_trafego: string | null
          ca_meta_ads: number | null
          client_end_date: string | null
          client_start_date: string | null
          cnpj: string | null
          company_address: string | null
          coordenador_email: string | null
          coordenador_id: string | null
          coordenador_name: string | null
          cor_apoio: string | null
          cor_principal: string | null
          cor_secundaria: string | null
          created_at: string
          desejos: string | null
          design_email: string | null
          design_id: string | null
          design_name: string | null
          diferenciais: string | null
          dores: string | null
          ekyte_workspace_id: string | null
          ekyte_workspace_number: number | null
          escopo_value: number | null
          estilos: string[] | null
          fee_value: number | null
          flag_saude: string | null
          forcas: string | null
          fraquezas: string | null
          icp: string | null
          id: string
          id_google_ads: string | null
          info_gerais: string | null
          investimento_google_ads: number | null
          investimento_meta_ads: number | null
          kpi_1: string | null
          kpi_1_tipo: string | null
          kpi_1_valor: number | null
          kpi_2: string | null
          kpi_2_tipo: string | null
          kpi_2_valor: number | null
          kpi_3: string | null
          kpi_3_tipo: string | null
          kpi_3_valor: number | null
          login_email: string | null
          logo_drive_url: string | null
          logo_url: string | null
          manager: string | null
          manual_boas_praticas: string | null
          meta_tipo: string | null
          meta_valor: number | null
          metas: string | null
          metas_cliente: string | null
          modulos_contratados: string[] | null
          name: string
          nota_final: number | null
          o_que_evitar: string | null
          objetivo_smart: string | null
          objetivo_smart_tipo: string | null
          objetivo_smart_valor: number | null
          observacoes_precificacao: string | null
          oportunidades: string | null
          persona: string | null
          pilar_entregas_prazo: number | null
          pilar_entregas_qualidade: number | null
          pilar_relacionamento: number | null
          pilar_vendas: number | null
          principais_concorrentes: string | null
          publico_alvo: string | null
          resultados_esperados: string | null
          social_media_email: string | null
          social_media_id: string | null
          social_media_name: string | null
          squad_id: string | null
          stakeholder_name: string | null
          stakeholder_phone: string | null
          status: string
          swot_cenario: string | null
          tech_email: string | null
          tech_id: string | null
          tech_name: string | null
          teve_primeiro_checkin: boolean | null
          tipografia_principal: string | null
          tipografia_secundaria: string | null
          tom_de_voz: string | null
          traffic_manager_email: string | null
          traffic_manager_id: string | null
          traffic_manager_name: string | null
          type: string
          updated_at: string
          vende: string | null
          verba_midia: string | null
        }
        Insert: {
          ameacas?: string | null
          boas_praticas_identidade?: string | null
          boas_praticas_trafego?: string | null
          ca_meta_ads?: number | null
          client_end_date?: string | null
          client_start_date?: string | null
          cnpj?: string | null
          company_address?: string | null
          coordenador_email?: string | null
          coordenador_id?: string | null
          coordenador_name?: string | null
          cor_apoio?: string | null
          cor_principal?: string | null
          cor_secundaria?: string | null
          created_at?: string
          desejos?: string | null
          design_email?: string | null
          design_id?: string | null
          design_name?: string | null
          diferenciais?: string | null
          dores?: string | null
          ekyte_workspace_id?: string | null
          ekyte_workspace_number?: number | null
          escopo_value?: number | null
          estilos?: string[] | null
          fee_value?: number | null
          flag_saude?: string | null
          forcas?: string | null
          fraquezas?: string | null
          icp?: string | null
          id?: string
          id_google_ads?: string | null
          info_gerais?: string | null
          investimento_google_ads?: number | null
          investimento_meta_ads?: number | null
          kpi_1?: string | null
          kpi_1_tipo?: string | null
          kpi_1_valor?: number | null
          kpi_2?: string | null
          kpi_2_tipo?: string | null
          kpi_2_valor?: number | null
          kpi_3?: string | null
          kpi_3_tipo?: string | null
          kpi_3_valor?: number | null
          login_email?: string | null
          logo_drive_url?: string | null
          logo_url?: string | null
          manager?: string | null
          manual_boas_praticas?: string | null
          meta_tipo?: string | null
          meta_valor?: number | null
          metas?: string | null
          metas_cliente?: string | null
          modulos_contratados?: string[] | null
          name: string
          nota_final?: number | null
          o_que_evitar?: string | null
          objetivo_smart?: string | null
          objetivo_smart_tipo?: string | null
          objetivo_smart_valor?: number | null
          observacoes_precificacao?: string | null
          oportunidades?: string | null
          persona?: string | null
          pilar_entregas_prazo?: number | null
          pilar_entregas_qualidade?: number | null
          pilar_relacionamento?: number | null
          pilar_vendas?: number | null
          principais_concorrentes?: string | null
          publico_alvo?: string | null
          resultados_esperados?: string | null
          social_media_email?: string | null
          social_media_id?: string | null
          social_media_name?: string | null
          squad_id?: string | null
          stakeholder_name?: string | null
          stakeholder_phone?: string | null
          status?: string
          swot_cenario?: string | null
          tech_email?: string | null
          tech_id?: string | null
          tech_name?: string | null
          teve_primeiro_checkin?: boolean | null
          tipografia_principal?: string | null
          tipografia_secundaria?: string | null
          tom_de_voz?: string | null
          traffic_manager_email?: string | null
          traffic_manager_id?: string | null
          traffic_manager_name?: string | null
          type?: string
          updated_at?: string
          vende?: string | null
          verba_midia?: string | null
        }
        Update: {
          ameacas?: string | null
          boas_praticas_identidade?: string | null
          boas_praticas_trafego?: string | null
          ca_meta_ads?: number | null
          client_end_date?: string | null
          client_start_date?: string | null
          cnpj?: string | null
          company_address?: string | null
          coordenador_email?: string | null
          coordenador_id?: string | null
          coordenador_name?: string | null
          cor_apoio?: string | null
          cor_principal?: string | null
          cor_secundaria?: string | null
          created_at?: string
          desejos?: string | null
          design_email?: string | null
          design_id?: string | null
          design_name?: string | null
          diferenciais?: string | null
          dores?: string | null
          ekyte_workspace_id?: string | null
          ekyte_workspace_number?: number | null
          escopo_value?: number | null
          estilos?: string[] | null
          fee_value?: number | null
          flag_saude?: string | null
          forcas?: string | null
          fraquezas?: string | null
          icp?: string | null
          id?: string
          id_google_ads?: string | null
          info_gerais?: string | null
          investimento_google_ads?: number | null
          investimento_meta_ads?: number | null
          kpi_1?: string | null
          kpi_1_tipo?: string | null
          kpi_1_valor?: number | null
          kpi_2?: string | null
          kpi_2_tipo?: string | null
          kpi_2_valor?: number | null
          kpi_3?: string | null
          kpi_3_tipo?: string | null
          kpi_3_valor?: number | null
          login_email?: string | null
          logo_drive_url?: string | null
          logo_url?: string | null
          manager?: string | null
          manual_boas_praticas?: string | null
          meta_tipo?: string | null
          meta_valor?: number | null
          metas?: string | null
          metas_cliente?: string | null
          modulos_contratados?: string[] | null
          name?: string
          nota_final?: number | null
          o_que_evitar?: string | null
          objetivo_smart?: string | null
          objetivo_smart_tipo?: string | null
          objetivo_smart_valor?: number | null
          observacoes_precificacao?: string | null
          oportunidades?: string | null
          persona?: string | null
          pilar_entregas_prazo?: number | null
          pilar_entregas_qualidade?: number | null
          pilar_relacionamento?: number | null
          pilar_vendas?: number | null
          principais_concorrentes?: string | null
          publico_alvo?: string | null
          resultados_esperados?: string | null
          social_media_email?: string | null
          social_media_id?: string | null
          social_media_name?: string | null
          squad_id?: string | null
          stakeholder_name?: string | null
          stakeholder_phone?: string | null
          status?: string
          swot_cenario?: string | null
          tech_email?: string | null
          tech_id?: string | null
          tech_name?: string | null
          teve_primeiro_checkin?: boolean | null
          tipografia_principal?: string | null
          tipografia_secundaria?: string | null
          tom_de_voz?: string | null
          traffic_manager_email?: string | null
          traffic_manager_id?: string | null
          traffic_manager_name?: string | null
          type?: string
          updated_at?: string
          vende?: string | null
          verba_midia?: string | null
        }
        Relationships: []
      }
      ekyte_performance_records: {
        Row: {
          created_at: string
          date: string
          estimated_hours: number
          hourly_rate: number | null
          id: string
          logged_hours: number
          squad_id: string | null
          step_executions: number
          task_category: string | null
          task_id: string
          task_name: string | null
          task_status: string | null
          updated_at: string
          user_email: string | null
          user_id: string | null
          user_name: string | null
          user_role: string | null
          workflow_step: string | null
        }
        Insert: {
          created_at?: string
          date: string
          estimated_hours?: number
          hourly_rate?: number | null
          id?: string
          logged_hours?: number
          squad_id?: string | null
          step_executions?: number
          task_category?: string | null
          task_id: string
          task_name?: string | null
          task_status?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
          user_role?: string | null
          workflow_step?: string | null
        }
        Update: {
          created_at?: string
          date?: string
          estimated_hours?: number
          hourly_rate?: number | null
          id?: string
          logged_hours?: number
          squad_id?: string | null
          step_executions?: number
          task_category?: string | null
          task_id?: string
          task_name?: string | null
          task_status?: string | null
          updated_at?: string
          user_email?: string | null
          user_id?: string | null
          user_name?: string | null
          user_role?: string | null
          workflow_step?: string | null
        }
        Relationships: []
      }
      ekyte_users: {
        Row: {
          created_at: string
          ekyte_id: string
          email: string
          id: string
          is_active: boolean
          monthly_salary: number
          name: string
          planned_monthly_hours: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          ekyte_id: string
          email?: string
          id?: string
          is_active?: boolean
          monthly_salary?: number
          name?: string
          planned_monthly_hours?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          ekyte_id?: string
          email?: string
          id?: string
          is_active?: boolean
          monthly_salary?: number
          name?: string
          planned_monthly_hours?: number
          updated_at?: string
        }
        Relationships: []
      }
      feature_comments: {
        Row: {
          comment_text: string
          created_at: string
          feature_id: string
          id: string
          user_id: string
        }
        Insert: {
          comment_text: string
          created_at?: string
          feature_id: string
          id?: string
          user_id: string
        }
        Update: {
          comment_text?: string
          created_at?: string
          feature_id?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      features: {
        Row: {
          anexo_url: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          impacto: string | null
          motivo_rejeicao: string | null
          prioridade: string | null
          responsavel: string | null
          responsavel_execucao_id: string | null
          solicitante_id: string | null
          status: string
          tipo: string
          titulo: string
          updated_at: string
          versao: string | null
        }
        Insert: {
          anexo_url?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          impacto?: string | null
          motivo_rejeicao?: string | null
          prioridade?: string | null
          responsavel?: string | null
          responsavel_execucao_id?: string | null
          solicitante_id?: string | null
          status?: string
          tipo?: string
          titulo: string
          updated_at?: string
          versao?: string | null
        }
        Update: {
          anexo_url?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          impacto?: string | null
          motivo_rejeicao?: string | null
          prioridade?: string | null
          responsavel?: string | null
          responsavel_execucao_id?: string | null
          solicitante_id?: string | null
          status?: string
          tipo?: string
          titulo?: string
          updated_at?: string
          versao?: string | null
        }
        Relationships: []
      }
      google_ads_insights: {
        Row: {
          account_id: string | null
          account_name: string | null
          ad_group_id: string | null
          ad_group_name: string | null
          ad_id: string | null
          ad_name: string | null
          campaign_id: string | null
          campaign_name: string | null
          clicks: number | null
          client_id: string | null
          conversions: number | null
          cost_per_conversion: number | null
          cpc: number | null
          created_at: string
          ctr: number | null
          date: string | null
          id: string
          impressions: number | null
          spend: number | null
        }
        Insert: {
          account_id?: string | null
          account_name?: string | null
          ad_group_id?: string | null
          ad_group_name?: string | null
          ad_id?: string | null
          ad_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          clicks?: number | null
          client_id?: string | null
          conversions?: number | null
          cost_per_conversion?: number | null
          cpc?: number | null
          created_at?: string
          ctr?: number | null
          date?: string | null
          id?: string
          impressions?: number | null
          spend?: number | null
        }
        Update: {
          account_id?: string | null
          account_name?: string | null
          ad_group_id?: string | null
          ad_group_name?: string | null
          ad_id?: string | null
          ad_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          clicks?: number | null
          client_id?: string | null
          conversions?: number | null
          cost_per_conversion?: number | null
          cpc?: number | null
          created_at?: string
          ctr?: number | null
          date?: string | null
          id?: string
          impressions?: number | null
          spend?: number | null
        }
        Relationships: []
      }
      ideas: {
        Row: {
          assigned_to: string | null
          attachment_url: string | null
          client_id: string | null
          created_at: string
          created_by: string
          description: string | null
          expected_completion_date: string | null
          id: string
          links: Json | null
          priority: string
          squad_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          assigned_to?: string | null
          attachment_url?: string | null
          client_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          expected_completion_date?: string | null
          id?: string
          links?: Json | null
          priority?: string
          squad_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          attachment_url?: string | null
          client_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          expected_completion_date?: string | null
          id?: string
          links?: Json | null
          priority?: string
          squad_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      lead_files: {
        Row: {
          created_at: string
          created_by: string | null
          file_name: string
          file_type: string | null
          file_url: string
          id: string
          lead_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          file_name: string
          file_type?: string | null
          file_url: string
          id?: string
          lead_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          file_name?: string
          file_type?: string | null
          file_url?: string
          id?: string
          lead_id?: string
        }
        Relationships: []
      }
      lead_links: {
        Row: {
          created_at: string
          id: string
          lead_id: string
          name: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          lead_id: string
          name: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          lead_id?: string
          name?: string
          url?: string
        }
        Relationships: []
      }
      lead_transcriptions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_vectorized: boolean | null
          lead_id: string
          meeting_date: string
          title: string
          transcript_text: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_vectorized?: boolean | null
          lead_id: string
          meeting_date: string
          title: string
          transcript_text: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_vectorized?: boolean | null
          lead_id?: string
          meeting_date?: string
          title?: string
          transcript_text?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          bdr: string | null
          canal_origem_recomendacao: string | null
          cidade: string | null
          client_id: string | null
          closer: string | null
          created_at: string
          data_agendamento: string | null
          data_compra: string | null
          data_indicacao: string | null
          data_recomendacao: string | null
          data_reuniao: string | null
          data_venda: string | null
          empresa: string
          estado: string | null
          faturamento: string | null
          faturamento_tipo: string | null
          faz_anuncio: string | null
          hora_compra: string | null
          id: string
          indicador: string | null
          modelo_vendas: string | null
          nome: string
          origem_especifica: string | null
          origem_evento: string | null
          origem_externa: boolean | null
          origin: string
          produto: string | null
          recomendacoes: number | null
          responsavel_compra: string | null
          sdr: string | null
          segmento: string | null
          socio: string | null
          status: string | null
          telefone: string | null
          urgencia: string | null
          valor_lead: number | null
          valor_venda: number | null
        }
        Insert: {
          bdr?: string | null
          canal_origem_recomendacao?: string | null
          cidade?: string | null
          client_id?: string | null
          closer?: string | null
          created_at?: string
          data_agendamento?: string | null
          data_compra?: string | null
          data_indicacao?: string | null
          data_recomendacao?: string | null
          data_reuniao?: string | null
          data_venda?: string | null
          empresa?: string
          estado?: string | null
          faturamento?: string | null
          faturamento_tipo?: string | null
          faz_anuncio?: string | null
          hora_compra?: string | null
          id?: string
          indicador?: string | null
          modelo_vendas?: string | null
          nome?: string
          origem_especifica?: string | null
          origem_evento?: string | null
          origem_externa?: boolean | null
          origin?: string
          produto?: string | null
          recomendacoes?: number | null
          responsavel_compra?: string | null
          sdr?: string | null
          segmento?: string | null
          socio?: string | null
          status?: string | null
          telefone?: string | null
          urgencia?: string | null
          valor_lead?: number | null
          valor_venda?: number | null
        }
        Update: {
          bdr?: string | null
          canal_origem_recomendacao?: string | null
          cidade?: string | null
          client_id?: string | null
          closer?: string | null
          created_at?: string
          data_agendamento?: string | null
          data_compra?: string | null
          data_indicacao?: string | null
          data_recomendacao?: string | null
          data_reuniao?: string | null
          data_venda?: string | null
          empresa?: string
          estado?: string | null
          faturamento?: string | null
          faturamento_tipo?: string | null
          faz_anuncio?: string | null
          hora_compra?: string | null
          id?: string
          indicador?: string | null
          modelo_vendas?: string | null
          nome?: string
          origem_especifica?: string | null
          origem_evento?: string | null
          origem_externa?: boolean | null
          origin?: string
          produto?: string | null
          recomendacoes?: number | null
          responsavel_compra?: string | null
          sdr?: string | null
          segmento?: string | null
          socio?: string | null
          status?: string | null
          telefone?: string | null
          urgencia?: string | null
          valor_lead?: number | null
          valor_venda?: number | null
        }
        Relationships: []
      }
      meta_ads_insights: {
        Row: {
          account_id: string
          account_name: string
          ad_id: string | null
          ad_name: string | null
          add_to_cart: number | null
          adset_id: string | null
          adset_name: string | null
          campaign_id: string | null
          campaign_name: string | null
          checkouts_initiated: number | null
          clicks: number | null
          client_id: string | null
          conversions_leads: number | null
          conversions_messaging: number | null
          cost_per_conversion_leads: number | null
          cost_per_conversion_messaging: number | null
          cost_per_inline_link_click: number | null
          cost_per_unique_click: number | null
          cpc: number | null
          cpm: number | null
          created_at: string
          ctr: number | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          date: string | null
          date_start: string | null
          date_stop: string | null
          frequency: number | null
          id: string
          impressions: number | null
          inline_link_click_ctr: number | null
          inline_link_clicks: number | null
          purchases: number | null
          raw_actions: Json | null
          raw_cost_per_action: Json | null
          reach: number | null
          roas: number | null
          spend: number | null
          unique_clicks: number | null
          updated_at: string
        }
        Insert: {
          account_id: string
          account_name: string
          ad_id?: string | null
          ad_name?: string | null
          add_to_cart?: number | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          checkouts_initiated?: number | null
          clicks?: number | null
          client_id?: string | null
          conversions_leads?: number | null
          conversions_messaging?: number | null
          cost_per_conversion_leads?: number | null
          cost_per_conversion_messaging?: number | null
          cost_per_inline_link_click?: number | null
          cost_per_unique_click?: number | null
          cpc?: number | null
          cpm?: number | null
          created_at?: string
          ctr?: number | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          date?: string | null
          date_start?: string | null
          date_stop?: string | null
          frequency?: number | null
          id?: string
          impressions?: number | null
          inline_link_click_ctr?: number | null
          inline_link_clicks?: number | null
          purchases?: number | null
          raw_actions?: Json | null
          raw_cost_per_action?: Json | null
          reach?: number | null
          roas?: number | null
          spend?: number | null
          unique_clicks?: number | null
          updated_at?: string
        }
        Update: {
          account_id?: string
          account_name?: string
          ad_id?: string | null
          ad_name?: string | null
          add_to_cart?: number | null
          adset_id?: string | null
          adset_name?: string | null
          campaign_id?: string | null
          campaign_name?: string | null
          checkouts_initiated?: number | null
          clicks?: number | null
          client_id?: string | null
          conversions_leads?: number | null
          conversions_messaging?: number | null
          cost_per_conversion_leads?: number | null
          cost_per_conversion_messaging?: number | null
          cost_per_inline_link_click?: number | null
          cost_per_unique_click?: number | null
          cpc?: number | null
          cpm?: number | null
          created_at?: string
          ctr?: number | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          date?: string | null
          date_start?: string | null
          date_stop?: string | null
          frequency?: number | null
          id?: string
          impressions?: number | null
          inline_link_click_ctr?: number | null
          inline_link_clicks?: number | null
          purchases?: number | null
          raw_actions?: Json | null
          raw_cost_per_action?: Json | null
          reach?: number | null
          roas?: number | null
          spend?: number | null
          unique_clicks?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      monetizacao: {
        Row: {
          clientes_total: number | null
          created_at: string
          id: string
          mes: string
          mrr_ativo: number | null
          receita_total: number | null
        }
        Insert: {
          clientes_total?: number | null
          created_at?: string
          id?: string
          mes: string
          mrr_ativo?: number | null
          receita_total?: number | null
        }
        Update: {
          clientes_total?: number | null
          created_at?: string
          id?: string
          mes?: string
          mrr_ativo?: number | null
          receita_total?: number | null
        }
        Relationships: []
      }
      monetizacao_columns: {
        Row: {
          created_at: string
          id: string
          order_index: number | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          order_index?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          order_index?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      monetizacao_deal_columns: {
        Row: {
          column_id: string
          created_at: string
          deal_id: string
          id: string
        }
        Insert: {
          column_id: string
          created_at?: string
          deal_id: string
          id?: string
        }
        Update: {
          column_id?: string
          created_at?: string
          deal_id?: string
          id?: string
        }
        Relationships: []
      }
      monetizacao_deals: {
        Row: {
          client_id: string | null
          closer_id: string | null
          created_at: string
          data_account_planning: string | null
          data_deadline: string | null
          data_finalizacao_ot: string | null
          data_ganho: string | null
          data_mao_levantada: string | null
          data_proposta_enviada: string | null
          fee_value: number | null
          id: string
          motivo_perda: string | null
          nome: string
          observacoes: string | null
          ot_value: number | null
          produtos: string[] | null
          responsavel_id: string | null
          status: string | null
          step: string | null
          tipo_monetizacao: string | null
          tipo_pagamento: string | null
          updated_at: string
          variavel_percent: number | null
        }
        Insert: {
          client_id?: string | null
          closer_id?: string | null
          created_at?: string
          data_account_planning?: string | null
          data_deadline?: string | null
          data_finalizacao_ot?: string | null
          data_ganho?: string | null
          data_mao_levantada?: string | null
          data_proposta_enviada?: string | null
          fee_value?: number | null
          id?: string
          motivo_perda?: string | null
          nome: string
          observacoes?: string | null
          ot_value?: number | null
          produtos?: string[] | null
          responsavel_id?: string | null
          status?: string | null
          step?: string | null
          tipo_monetizacao?: string | null
          tipo_pagamento?: string | null
          updated_at?: string
          variavel_percent?: number | null
        }
        Update: {
          client_id?: string | null
          closer_id?: string | null
          created_at?: string
          data_account_planning?: string | null
          data_deadline?: string | null
          data_finalizacao_ot?: string | null
          data_ganho?: string | null
          data_mao_levantada?: string | null
          data_proposta_enviada?: string | null
          fee_value?: number | null
          id?: string
          motivo_perda?: string | null
          nome?: string
          observacoes?: string | null
          ot_value?: number | null
          produtos?: string[] | null
          responsavel_id?: string | null
          status?: string | null
          step?: string | null
          tipo_monetizacao?: string | null
          tipo_pagamento?: string | null
          updated_at?: string
          variavel_percent?: number | null
        }
        Relationships: []
      }
      objetivos: {
        Row: {
          created_at: string | null
          descricao: string
          id: string
          metricas: Json | null
          nivel_id: string | null
          prazo_padrao: string | null
          tipo: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          descricao: string
          id?: string
          metricas?: Json | null
          nivel_id?: string | null
          prazo_padrao?: string | null
          tipo: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          descricao?: string
          id?: string
          metricas?: Json | null
          nivel_id?: string | null
          prazo_padrao?: string | null
          tipo?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      optimization_form_config: {
        Row: {
          config_json: Json
          created_at: string
          id: string
          is_active: boolean | null
          platform: string
          title: string
          updated_at: string
        }
        Insert: {
          config_json?: Json
          created_at?: string
          id?: string
          is_active?: boolean | null
          platform: string
          title: string
          updated_at?: string
        }
        Update: {
          config_json?: Json
          created_at?: string
          id?: string
          is_active?: boolean | null
          platform?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      optimization_submissions: {
        Row: {
          approval_status: string | null
          approved_at: string | null
          approver_id: string | null
          client_id: string
          created_at: string
          id: string
          optimization_data: Json
          platform: string
          rejection_reason: string | null
          responsible_user_id: string
          submission_date: string
          updated_at: string
        }
        Insert: {
          approval_status?: string | null
          approved_at?: string | null
          approver_id?: string | null
          client_id: string
          created_at?: string
          id?: string
          optimization_data?: Json
          platform: string
          rejection_reason?: string | null
          responsible_user_id: string
          submission_date?: string
          updated_at?: string
        }
        Update: {
          approval_status?: string | null
          approved_at?: string | null
          approver_id?: string | null
          client_id?: string
          created_at?: string
          id?: string
          optimization_data?: Json
          platform?: string
          rejection_reason?: string | null
          responsible_user_id?: string
          submission_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "optimization_submissions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      page_settings: {
        Row: {
          created_at: string
          display_order: number | null
          icon: string | null
          id: string
          is_visible: boolean | null
          key: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number | null
          icon?: string | null
          id?: string
          is_visible?: boolean | null
          key: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number | null
          icon?: string | null
          id?: string
          is_visible?: boolean | null
          key?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      pdi_notificacoes: {
        Row: {
          created_at: string | null
          id: string
          lida: boolean | null
          link: string | null
          mensagem: string | null
          tipo: string
          titulo: string
          usuario_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          lida?: boolean | null
          link?: string | null
          mensagem?: string | null
          tipo: string
          titulo: string
          usuario_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          lida?: boolean | null
          link?: string | null
          mensagem?: string | null
          tipo?: string
          titulo?: string
          usuario_id?: string | null
        }
        Relationships: []
      }
      plano_acao_itens: {
        Row: {
          concluido: boolean | null
          created_at: string | null
          data_conclusao: string | null
          descricao: string
          id: string
          plano_id: string | null
          prazo: string | null
          referencia_id: string | null
          tipo: string | null
        }
        Insert: {
          concluido?: boolean | null
          created_at?: string | null
          data_conclusao?: string | null
          descricao: string
          id?: string
          plano_id?: string | null
          prazo?: string | null
          referencia_id?: string | null
          tipo?: string | null
        }
        Update: {
          concluido?: boolean | null
          created_at?: string | null
          data_conclusao?: string | null
          descricao?: string
          id?: string
          plano_id?: string | null
          prazo?: string | null
          referencia_id?: string | null
          tipo?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plano_acao_itens_plano_id_fkey"
            columns: ["plano_id"]
            isOneToOne: false
            referencedRelation: "planos_acao"
            referencedColumns: ["id"]
          },
        ]
      }
      planos_acao: {
        Row: {
          avaliacao_id: string | null
          created_at: string | null
          descricao: string
          id: string
          updated_at: string | null
          usuario_id: string | null
        }
        Insert: {
          avaliacao_id?: string | null
          created_at?: string | null
          descricao: string
          id?: string
          updated_at?: string | null
          usuario_id?: string | null
        }
        Update: {
          avaliacao_id?: string | null
          created_at?: string | null
          descricao?: string
          id?: string
          updated_at?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      playbooks: {
        Row: {
          categoria: string | null
          conteudo: string | null
          created_at: string
          created_by: string | null
          descricao: string | null
          id: string
          is_public: boolean | null
          link_url: string | null
          status: string
          tags: string[] | null
          titulo: string
          updated_at: string
        }
        Insert: {
          categoria?: string | null
          conteudo?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          is_public?: boolean | null
          link_url?: string | null
          status?: string
          tags?: string[] | null
          titulo: string
          updated_at?: string
        }
        Update: {
          categoria?: string | null
          conteudo?: string | null
          created_at?: string
          created_by?: string | null
          descricao?: string | null
          id?: string
          is_public?: boolean | null
          link_url?: string | null
          status?: string
          tags?: string[] | null
          titulo?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          approved: boolean
          approved_at: string | null
          approved_by: string | null
          cargo: string | null
          cpf: string | null
          created_at: string
          current_level_id: string | null
          current_month_usage: number | null
          email: string
          id: string
          must_change_password: boolean | null
          name: string
          ramal_3c: number | null
          seniority: string | null
          setor: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          cargo?: string | null
          cpf?: string | null
          created_at?: string
          current_level_id?: string | null
          current_month_usage?: number | null
          email: string
          id?: string
          must_change_password?: boolean | null
          name: string
          ramal_3c?: number | null
          seniority?: string | null
          setor?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          approved?: boolean
          approved_at?: string | null
          approved_by?: string | null
          cargo?: string | null
          cpf?: string | null
          created_at?: string
          current_level_id?: string | null
          current_month_usage?: number | null
          email?: string
          id?: string
          must_change_password?: boolean | null
          name?: string
          ramal_3c?: number | null
          seniority?: string | null
          setor?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recruitment_columns: {
        Row: {
          color: string | null
          created_at: string
          id: string
          name: string
          order_index: number | null
          updated_at: string
        }
        Insert: {
          color?: string | null
          created_at?: string
          id?: string
          name: string
          order_index?: number | null
          updated_at?: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: string
          name?: string
          order_index?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      recruitment_custom_fields: {
        Row: {
          created_at: string
          field_name: string
          field_options: Json | null
          field_type: string
          id: string
          is_active: boolean | null
          order_index: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          field_name: string
          field_options?: Json | null
          field_type?: string
          id?: string
          is_active?: boolean | null
          order_index?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          field_name?: string
          field_options?: Json | null
          field_type?: string
          id?: string
          is_active?: boolean | null
          order_index?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      recruitment_files: {
        Row: {
          created_at: string
          file_name: string
          file_size: number | null
          file_type: string | null
          file_url: string
          id: string
          lead_id: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          file_name: string
          file_size?: number | null
          file_type?: string | null
          file_url: string
          id?: string
          lead_id: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          file_size?: number | null
          file_type?: string | null
          file_url?: string
          id?: string
          lead_id?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "recruitment_files_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "recruitment_leads"
            referencedColumns: ["id"]
          },
        ]
      }
      recruitment_leads: {
        Row: {
          column_id: string | null
          created_at: string
          created_by: string | null
          custom_data: Json | null
          drive_url: string | null
          email: string | null
          id: string
          linkedin_url: string | null
          name: string
          notes: string | null
          phone: string | null
          portfolio_url: string | null
          position: string | null
          salary_expectation: number | null
          updated_at: string
        }
        Insert: {
          column_id?: string | null
          created_at?: string
          created_by?: string | null
          custom_data?: Json | null
          drive_url?: string | null
          email?: string | null
          id?: string
          linkedin_url?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          portfolio_url?: string | null
          position?: string | null
          salary_expectation?: number | null
          updated_at?: string
        }
        Update: {
          column_id?: string | null
          created_at?: string
          created_by?: string | null
          custom_data?: Json | null
          drive_url?: string | null
          email?: string | null
          id?: string
          linkedin_url?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          portfolio_url?: string | null
          position?: string | null
          salary_expectation?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "recruitment_leads_column_id_fkey"
            columns: ["column_id"]
            isOneToOne: false
            referencedRelation: "recruitment_columns"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          client_id: string | null
          client_name: string
          closer_id: string | null
          cnpj: string | null
          contracted_services: string[] | null
          created_at: string
          duracao_contrato: string | null
          escopo_value: number | null
          fee_value: number | null
          forma_pagamento: string | null
          id: string
          lead_id: string | null
          lead_origin: string | null
          produto: string[] | null
          sale_date: string
          sale_type: string
          sdr_id: string | null
          stakeholder_name: string | null
          total_value: number | null
          updated_at: string
          valor_venda: number | null
        }
        Insert: {
          client_id?: string | null
          client_name: string
          closer_id?: string | null
          cnpj?: string | null
          contracted_services?: string[] | null
          created_at?: string
          duracao_contrato?: string | null
          escopo_value?: number | null
          fee_value?: number | null
          forma_pagamento?: string | null
          id?: string
          lead_id?: string | null
          lead_origin?: string | null
          produto?: string[] | null
          sale_date: string
          sale_type?: string
          sdr_id?: string | null
          stakeholder_name?: string | null
          total_value?: number | null
          updated_at?: string
          valor_venda?: number | null
        }
        Update: {
          client_id?: string | null
          client_name?: string
          closer_id?: string | null
          cnpj?: string | null
          contracted_services?: string[] | null
          created_at?: string
          duracao_contrato?: string | null
          escopo_value?: number | null
          fee_value?: number | null
          forma_pagamento?: string | null
          id?: string
          lead_id?: string | null
          lead_origin?: string | null
          produto?: string[] | null
          sale_date?: string
          sale_type?: string
          sdr_id?: string | null
          stakeholder_name?: string | null
          total_value?: number | null
          updated_at?: string
          valor_venda?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_team_insights: {
        Row: {
          created_at: string
          data: string
          follow_ligacao: number
          follow_whatsapp: number
          id: string
          leads_conectados_ligacao: number
          leads_conectados_whatsapp: number
          noshow: number
          num_ligacoes: number
          reunioes_agendadas: number
          reunioes_realizadas: number
          tempo_linha_minutos: number
          updated_at: string
          user_id: string
          vendas: number
        }
        Insert: {
          created_at?: string
          data: string
          follow_ligacao?: number
          follow_whatsapp?: number
          id?: string
          leads_conectados_ligacao?: number
          leads_conectados_whatsapp?: number
          noshow?: number
          num_ligacoes?: number
          reunioes_agendadas?: number
          reunioes_realizadas?: number
          tempo_linha_minutos?: number
          updated_at?: string
          user_id: string
          vendas?: number
        }
        Update: {
          created_at?: string
          data?: string
          follow_ligacao?: number
          follow_whatsapp?: number
          id?: string
          leads_conectados_ligacao?: number
          leads_conectados_whatsapp?: number
          noshow?: number
          num_ligacoes?: number
          reunioes_agendadas?: number
          reunioes_realizadas?: number
          tempo_linha_minutos?: number
          updated_at?: string
          user_id?: string
          vendas?: number
        }
        Relationships: []
      }
      seniority_levels: {
        Row: {
          created_at: string
          description: string | null
          id: string
          level_name: string
          order_index: number | null
          required_credits: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          level_name: string
          order_index?: number | null
          required_credits?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          level_name?: string
          order_index?: number | null
          required_credits?: number | null
        }
        Relationships: []
      }
      social_media_insights: {
        Row: {
          central_theme: string
          client_id: string
          comments_count: number | null
          content_type: string
          created_at: string
          followers_count: number | null
          format: string
          id: string
          objective: string
          post_date: string
          post_link: string
          post_time: string
          responsible_user_id: string
          saves_count: number | null
          shares_count: number | null
          social_network: string
          updated_at: string
          useful_engagement: number | null
          youtube_type: string | null
        }
        Insert: {
          central_theme: string
          client_id: string
          comments_count?: number | null
          content_type: string
          created_at?: string
          followers_count?: number | null
          format: string
          id?: string
          objective: string
          post_date: string
          post_link: string
          post_time: string
          responsible_user_id: string
          saves_count?: number | null
          shares_count?: number | null
          social_network?: string
          updated_at?: string
          useful_engagement?: number | null
          youtube_type?: string | null
        }
        Update: {
          central_theme?: string
          client_id?: string
          comments_count?: number | null
          content_type?: string
          created_at?: string
          followers_count?: number | null
          format?: string
          id?: string
          objective?: string
          post_date?: string
          post_link?: string
          post_time?: string
          responsible_user_id?: string
          saves_count?: number | null
          shares_count?: number | null
          social_network?: string
          updated_at?: string
          useful_engagement?: number | null
          youtube_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "social_media_insights_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      social_media_posts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          campaign: string | null
          client_comments: string | null
          client_feedback_at: string | null
          client_id: string | null
          content: string | null
          copy: string | null
          created_at: string
          created_by: string | null
          creative_link: string | null
          editorial_theme: string | null
          id: string
          info: string | null
          platform: string | null
          post_type: string | null
          posted_at: string | null
          rejection_reason: string | null
          scheduled_date: string | null
          scheduled_time: string | null
          share_token: string | null
          status: string | null
          title: string | null
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          campaign?: string | null
          client_comments?: string | null
          client_feedback_at?: string | null
          client_id?: string | null
          content?: string | null
          copy?: string | null
          created_at?: string
          created_by?: string | null
          creative_link?: string | null
          editorial_theme?: string | null
          id?: string
          info?: string | null
          platform?: string | null
          post_type?: string | null
          posted_at?: string | null
          rejection_reason?: string | null
          scheduled_date?: string | null
          scheduled_time?: string | null
          share_token?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          campaign?: string | null
          client_comments?: string | null
          client_feedback_at?: string | null
          client_id?: string | null
          content?: string | null
          copy?: string | null
          created_at?: string
          created_by?: string | null
          creative_link?: string | null
          editorial_theme?: string | null
          id?: string
          info?: string | null
          platform?: string | null
          post_type?: string | null
          posted_at?: string | null
          rejection_reason?: string | null
          scheduled_date?: string | null
          scheduled_time?: string | null
          share_token?: string | null
          status?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "social_media_posts_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      squad_members: {
        Row: {
          created_at: string
          id: string
          squad_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          squad_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          squad_id?: string
          user_id?: string
        }
        Relationships: []
      }
      squads: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      transcription_chunks: {
        Row: {
          chunk_content: string
          chunk_index: number
          client_id: string
          created_at: string
          embedding: string | null
          id: string
          origin_transcription_id: string | null
        }
        Insert: {
          chunk_content: string
          chunk_index?: number
          client_id: string
          created_at?: string
          embedding?: string | null
          id?: string
          origin_transcription_id?: string | null
        }
        Update: {
          chunk_content?: string
          chunk_index?: number
          client_id?: string
          created_at?: string
          embedding?: string | null
          id?: string
          origin_transcription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "transcription_chunks_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transcription_chunks_origin_transcription_id_fkey"
            columns: ["origin_transcription_id"]
            isOneToOne: false
            referencedRelation: "client_transcriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_course_progress: {
        Row: {
          completed_lessons: number | null
          course_id: string
          created_at: string
          id: string
          last_lesson_id: string | null
          last_watched_at: string | null
          progress_percentage: number | null
          total_lessons: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          completed_lessons?: number | null
          course_id: string
          created_at?: string
          id?: string
          last_lesson_id?: string | null
          last_watched_at?: string | null
          progress_percentage?: number | null
          total_lessons?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_lessons?: number | null
          course_id?: string
          created_at?: string
          id?: string
          last_lesson_id?: string | null
          last_watched_at?: string | null
          progress_percentage?: number | null
          total_lessons?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_page_permissions: {
        Row: {
          allowed_pages: string[] | null
          created_at: string
          has_all_pages_access: boolean
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          allowed_pages?: string[] | null
          created_at?: string
          has_all_pages_access?: boolean
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allowed_pages?: string[] | null
          created_at?: string
          has_all_pages_access?: boolean
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      usuario_trilhas: {
        Row: {
          ativo: boolean | null
          created_at: string | null
          id: string
          trilha_id: string | null
          usuario_id: string | null
        }
        Insert: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          trilha_id?: string | null
          usuario_id?: string | null
        }
        Update: {
          ativo?: boolean | null
          created_at?: string | null
          id?: string
          trilha_id?: string | null
          usuario_id?: string | null
        }
        Relationships: []
      }
      vendas: {
        Row: {
          created_at: string
          id: string
          mes: string
          tipo: string
          valor: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          mes: string
          tipo: string
          valor?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          mes?: string
          tipo?: string
          valor?: number | null
        }
        Relationships: []
      }
      webhook_logs: {
        Row: {
          action: string
          created_at: string
          error_message: string | null
          id: string
          lead_id: string | null
          lead_name: string | null
          payload: Json | null
          status: string
          status_code: number | null
        }
        Insert: {
          action: string
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          lead_name?: string | null
          payload?: Json | null
          status: string
          status_code?: number | null
        }
        Update: {
          action?: string
          created_at?: string
          error_message?: string | null
          id?: string
          lead_id?: string | null
          lead_name?: string | null
          payload?: Json | null
          status?: string
          status_code?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_user_token_usage: {
        Args: { p_tokens: number; p_user_id: string }
        Returns: undefined
      }
      match_lead_transcription_chunks: {
        Args: {
          match_count?: number
          match_lead_id: string
          match_threshold?: number
          query_embedding: string
        }
        Returns: {
          chunk_content: string
          chunk_index: number
          id: string
          lead_id: string
          origin_transcription_id: string
          similarity: number
        }[]
      }
      match_transcription_chunks: {
        Args: {
          match_client_id: string
          match_count?: number
          match_threshold?: number
          query_embedding: string
        }
        Returns: {
          chunk_content: string
          chunk_index: number
          client_id: string
          id: string
          origin_transcription_id: string
          similarity: number
        }[]
      }
      update_user_role: {
        Args: {
          _new_role: Database["public"]["Enums"]["app_role"]
          _target_user_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "coordenador"
        | "colaborador"
        | "editor"
        | "leitor"
        | "cliente"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "admin",
        "coordenador",
        "colaborador",
        "editor",
        "leitor",
        "cliente",
      ],
    },
  },
} as const
