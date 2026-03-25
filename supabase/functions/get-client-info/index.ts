import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.38.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface ClientInfo {
  id: string;
  name: string;
  type: string;
  status: string;
  logo_url?: string;
  alinhamento: {
    metas?: string;
    resultados_esperados?: string;
    info_gerais?: string;
  };
  produto: {
    vende?: string;
    diferenciais?: string;
  };
  publico_alvo: {
    publico_alvo?: string;
    icp?: string;
    persona?: string;
    dores?: string;
    desejos?: string;
  };
  swot: {
    swot_cenario?: string;
    forcas?: string;
    fraquezas?: string;
    oportunidades?: string;
    ameacas?: string;
    principais_concorrentes?: string;
  };
  plano_midia: {
    verba_midia?: string;
    boas_praticas_trafego?: string;
    manual_boas_praticas?: string;
    ca_meta_ads?: number;
    investimento_google_ads?: number;
    investimento_meta_ads?: number;
    id_google_ads?: string;
    ekyte_workspace_id?: string;
    ekyte_workspace_number?: number;
    traffic_manager_id?: string;
    traffic_manager_name?: string;
    traffic_manager_email?: string;
  };
  contrato: {
    fee_value?: number;
    escopo_value?: number;
    client_start_date?: string;
    client_end_date?: string;
    modulos_contratados?: string[];
  };
  stakeholder: {
    stakeholder_name?: string;
    stakeholder_phone?: string;
    cnpj?: string;
    company_address?: string;
    login_email?: string;
  };
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get client_id from query params
    const url = new URL(req.url);
    const clientId = url.searchParams.get('client_id');

    if (!clientId) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing client_id parameter',
          message: 'Please provide a client_id in the query string'
        }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log('Fetching client info for client_id:', clientId);

    // Fetch client data
    const { data: client, error } = await supabase
      .from('clients')
      .select('*')
      .eq('id', clientId)
      .single();

    if (error) {
      console.error('Error fetching client:', error);
      return new Response(
        JSON.stringify({ 
          error: 'Client not found',
          message: error.message
        }),
        { 
          status: 404, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Structure the response with organized cards
    const response: ClientInfo = {
      id: client.id,
      name: client.name,
      type: client.type,
      status: client.status,
      logo_url: client.logo_url,
      alinhamento: {
        metas: client.metas,
        resultados_esperados: client.resultados_esperados,
        info_gerais: client.info_gerais,
      },
      produto: {
        vende: client.vende,
        diferenciais: client.diferenciais,
      },
      publico_alvo: {
        publico_alvo: client.publico_alvo,
        icp: client.icp,
        persona: client.persona,
        dores: client.dores,
        desejos: client.desejos,
      },
      swot: {
        swot_cenario: client.swot_cenario,
        forcas: client.forcas,
        fraquezas: client.fraquezas,
        oportunidades: client.oportunidades,
        ameacas: client.ameacas,
        principais_concorrentes: client.principais_concorrentes,
      },
      plano_midia: {
        verba_midia: client.verba_midia,
        boas_praticas_trafego: client.boas_praticas_trafego,
        manual_boas_praticas: client.manual_boas_praticas,
        ca_meta_ads: client.ca_meta_ads,
        investimento_google_ads: client.investimento_google_ads,
        investimento_meta_ads: client.investimento_meta_ads,
        id_google_ads: client.id_google_ads,
        ekyte_workspace_id: client.ekyte_workspace_id,
        ekyte_workspace_number: client.ekyte_workspace_number,
        traffic_manager_id: client.traffic_manager_id,
        traffic_manager_name: client.traffic_manager_name,
        traffic_manager_email: client.traffic_manager_email,
      },
      contrato: {
        fee_value: client.fee_value,
        escopo_value: client.escopo_value,
        client_start_date: client.client_start_date,
        client_end_date: client.client_end_date,
        modulos_contratados: client.modulos_contratados,
      },
      stakeholder: {
        stakeholder_name: client.stakeholder_name,
        stakeholder_phone: client.stakeholder_phone,
        cnpj: client.cnpj,
        company_address: client.company_address,
        login_email: client.login_email,
      },
    };

    console.log('Successfully fetched client info');

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Unexpected error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: errorMessage
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
