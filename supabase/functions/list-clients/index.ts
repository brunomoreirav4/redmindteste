import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-api-key',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    // Validate API key
    const apiKey = req.headers.get('x-api-key')
    const validKey = Deno.env.get('CLIENTS_API_KEY')

    if (!validKey) {
      console.error('CLIENTS_API_KEY not configured')
      return new Response(
        JSON.stringify({ error: 'Server configuration error' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!apiKey || apiKey !== validKey) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized', message: 'Invalid or missing x-api-key header' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, serviceRoleKey)

    const url = new URL(req.url)
    const status = url.searchParams.get('status')
    const fields = url.searchParams.get('fields')
    const clientId = url.searchParams.get('client_id')

    let query = supabase.from('clients').select(fields || 'id,name,type,status,logo_url,fee_value,escopo_value,manager,squad_id,client_start_date,client_end_date,stakeholder_name,stakeholder_phone,cnpj,coordenador_name,traffic_manager_name,design_name,social_media_name')

    if (clientId) {
      query = query.eq('id', clientId)
    }

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error } = await query.order('name')

    if (error) {
      console.error('Error fetching clients:', error)
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify({ clients: data, total: data?.length || 0 }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    console.error('Unexpected error:', error)
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
