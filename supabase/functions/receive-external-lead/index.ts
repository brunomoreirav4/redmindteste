import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const payload = await req.json()
    console.log('[receive-external-lead] Payload recebido:', JSON.stringify(payload))

    // Validate required fields
    const contactName = payload.contact_name || payload.nome || ''
    const phoneNumber = payload.phone_number || payload.telefone || ''

    if (!contactName && !phoneNumber) {
      return new Response(
        JSON.stringify({ error: 'contact_name ou phone_number é obrigatório' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Check for duplicate by phone to avoid re-importing
    if (phoneNumber) {
      const { data: existing } = await supabase
        .from('leads')
        .select('id')
        .eq('telefone', phoneNumber)
        .limit(1)

      if (existing && existing.length > 0) {
        console.log('[receive-external-lead] Lead já existe com este telefone:', phoneNumber)
        return new Response(
          JSON.stringify({ 
            message: 'Lead já existe', 
            lead_id: existing[0].id,
            duplicate: true 
          }),
          { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    // Faturamento mapping from external CRM formats to valid enum values
    const faturamentoMap: Record<string, string> = {
      // Formatos do Genesis CRM (exatos da imagem)
      'até r$ 50k': 'Até 50 mil',
      'r$ 50k-100k': 'De 71 mil à 100 mil',
      'r$ 100k-400k': 'De 101 mil à 400 mil',
      'r$ 400k-1m': 'De 401 mil à 1 milhão',
      'mais de r$ 1m': 'Acima de 4 milhões',
      // Formatos internos
      'até 50 mil': 'Até 50 mil',
      'de 51 mil à 70 mil': 'De 51 mil à 70 mil',
      'de 71 mil à 100 mil': 'De 71 mil à 100 mil',
      'de 101 mil à 200 mil': 'De 101 mil à 200 mil',
      'de 101 mil à 400 mil': 'De 101 mil à 400 mil',
      'de 201 mil à 400 mil': 'De 201 mil à 400 mil',
      'de 401 mil à 1 milhão': 'De 401 mil à 1 milhão',
      'de 1 à 4 milhões': 'De 1 à 4 milhões',
      'acima de 4 milhões': 'Acima de 4 milhões',
    }

    const validFaturamentos = new Set([
      'Até 50 mil', 'De 51 mil à 70 mil', 'De 71 mil à 100 mil',
      'De 101 mil à 200 mil', 'De 101 mil à 400 mil', 'De 201 mil à 400 mil',
      'De 401 mil à 1 milhão', 'De 1 à 4 milhões', 'Acima de 4 milhões',
    ])

    const normalizeFaturamento = (val: string): string | null => {
      if (validFaturamentos.has(val)) return val
      const mapped = faturamentoMap[val.toLowerCase().trim()]
      if (mapped) return mapped
      console.log('[receive-external-lead] Faturamento ignorado (valor inválido):', val)
      return null
    }

    // Resolve email → user name for SDR/BDR/Closer fields
    const emailFields = ['sdr', 'bdr', 'closer']
    const emailsToResolve: string[] = []
    for (const field of emailFields) {
      const val = payload[field]
      if (val && typeof val === 'string' && val.includes('@') && !val.includes('{{')) {
        emailsToResolve.push(val.toLowerCase().trim())
      }
    }

    const emailToName: Record<string, string> = {}
    if (emailsToResolve.length > 0) {
      const { data: profiles } = await supabase
        .from('profiles')
        .select('email, name')
        .in('email', emailsToResolve)

      if (profiles) {
        for (const p of profiles) {
          if (p.email && p.name) {
            emailToName[p.email.toLowerCase()] = p.name
          }
        }
      }
      console.log('[receive-external-lead] Email→Nome resolvidos:', JSON.stringify(emailToName))
    }

    // Map CRM payload to leads table — accepts both snake_case API names and direct DB names
    const leadData: Record<string, any> = {
      // Required / core
      nome: contactName,
      telefone: phoneNumber,
      origin: (payload.origin || 'Portal') as string,
      empresa: payload.organization_id || payload.empresa || '',
      status: payload.stage_name || payload.status || 'Tentativa de Contato',
      origem_externa: true,
      origem_especifica: payload.origem_especifica || 'CRM Externo',
    }

    // Optional fields — only set if present in payload
    const optionalMappings: Record<string, string> = {
      // Dados do lead
      segmento: 'segmento',
      modelo_vendas: 'modelo_vendas',
      faturamento: 'faturamento',
      produto: 'produto',
      cidade: 'cidade',
      estado: 'estado',
      socio: 'socio',
      urgencia: 'urgencia',
      faz_anuncio: 'faz_anuncio',
      responsavel_compra: 'responsavel_compra',
      valor_lead: 'valor_lead',
      // Datas
      data_compra: 'data_compra',
      hora_compra: 'hora_compra',
      data_agendamento: 'data_agendamento',
      data_reuniao: 'data_reuniao',
      data_venda: 'data_venda',
      data_recomendacao: 'data_recomendacao',
      data_indicacao: 'data_indicacao',
      // Atribuição comercial
      sdr: 'sdr',
      bdr: 'bdr',
      closer: 'closer',
      indicador: 'indicador',
      canal_origem_recomendacao: 'canal_origem_recomendacao',
      origem_evento: 'origem_evento',
      // Valores
      valor_venda: 'valor_venda',
      recomendacoes: 'recomendacoes',
    }

    for (const [payloadKey, dbKey] of Object.entries(optionalMappings)) {
      const val = payload[payloadKey]
      // Skip undefined, null, empty strings, and unresolved template variables like {{...}}
      if (val !== undefined && val !== null && val !== '' && !String(val).includes('{{')) {
        // Special handling for faturamento enum
        if (dbKey === 'faturamento') {
          const normalized = normalizeFaturamento(String(val))
          if (normalized) leadData[dbKey] = normalized
        // Resolve email to name for SDR/BDR/Closer
        } else if (emailFields.includes(dbKey) && typeof val === 'string' && val.includes('@')) {
          const resolved = emailToName[val.toLowerCase().trim()]
          leadData[dbKey] = resolved || val
        } else {
          leadData[dbKey] = val
        }
      }
    }

    const { data, error } = await supabase
      .from('leads')
      .insert([leadData])
      .select()
      .single()

    if (error) {
      console.error('[receive-external-lead] Erro ao criar lead:', error)
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[receive-external-lead] Lead criado com sucesso:', data.id)

    return new Response(
      JSON.stringify({ 
        message: 'Lead criado com sucesso', 
        lead_id: data.id,
        duplicate: false 
      }),
      { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    console.error('[receive-external-lead] Erro:', err)
    return new Response(
      JSON.stringify({ error: 'Erro interno' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})