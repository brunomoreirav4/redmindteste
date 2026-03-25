import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const anonKey = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    const supabaseServiceRole = createClient(
      supabaseUrl,
      serviceRoleKey
    )

    const authHeader = req.headers.get('Authorization') || ''
    const supabaseClient = createClient(
      supabaseUrl,
      anonKey,
      { global: { headers: { Authorization: authHeader } } }
    )

    // Verificar se o usuário é admin
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) {
      console.error('[create-user] getUser error or no user', userError);
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[create-user] requested by', user.id);

    // Verificar se o usuário tem role de admin
    const { data: userRoles, error: roleCheckError } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle()

    if (roleCheckError) {
      console.error('[create-user] role check error', roleCheckError);
    }

    if (!userRoles) {
      console.warn('[create-user] access denied for', user.id);
      return new Response(
        JSON.stringify({ error: 'Acesso negado: Apenas administradores podem criar usuários' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { email, password, name, cpf, setor, cargo, role, clientId, seniority, current_level_id } = await req.json()

    // Tentar criar usuário usando service role
    let targetUserId: string | null = null;
    const { data: newUser, error: createError } = await supabaseServiceRole.auth.admin.createUser({
      email,
      password,
      user_metadata: { 
        name,
        role // Adicionar role no metadata para validação
      },
      email_confirm: true,
    })

    if (createError) {
      console.warn('[create-user] createUser error:', createError.message);
      // Se já existir, localizar usuário por email
      const { data: usersList, error: listErr } = await supabaseServiceRole.auth.admin.listUsers({ page: 1, perPage: 1000 })
      if (listErr) {
        console.error('[create-user] listUsers error:', listErr.message);
        return new Response(
          JSON.stringify({ error: createError.message }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      const found = usersList.users.find((u: any) => u.email?.toLowerCase() === email.toLowerCase())
      if (!found) {
        return new Response(
          JSON.stringify({ error: createError.message }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
      targetUserId = found.id
    } else {
      targetUserId = newUser.user.id
    }

    // Criar/atualizar profile
    const { error: profileError } = await supabaseServiceRole
      .from('profiles')
      .upsert({
        user_id: targetUserId!,
        name,
        email,
        cpf: cpf || null,
        setor: setor || 'operacao',
        cargo: cargo || 'coordenador',
        seniority: seniority || null,
        current_level_id: current_level_id || null,
      }, { onConflict: 'user_id' })

    if (profileError) {
      console.error('[create-user] Erro ao criar/atualizar profile:', profileError)
    }

    // Garantir role do usuário
    const { error: roleError } = await supabaseServiceRole
      .from('user_roles')
      .upsert({
        user_id: targetUserId!,
        role,
      }, { onConflict: 'user_id,role' })

    if (roleError) {
      console.error('[create-user] Erro ao criar role:', roleError)
    }

    // Vincular ao cliente, se informado
    if (clientId) {
      const { error: linkError } = await supabaseServiceRole
        .from('client_users')
        .upsert({ user_id: targetUserId!, client_id: clientId }, { onConflict: 'user_id,client_id' })
      if (linkError) {
        console.error('[create-user] Erro ao vincular client_user:', linkError)
      }
    } else {
      // Caso não venha clientId, tentar localizar pelo login_email
      const { data: clientMatch } = await supabaseServiceRole
        .from('clients')
        .select('id')
        .eq('login_email', email.toLowerCase())
        .maybeSingle()
      if (clientMatch?.id) {
        await supabaseServiceRole
          .from('client_users')
          .upsert({ user_id: targetUserId!, client_id: clientMatch.id }, { onConflict: 'user_id,client_id' })
      }
    }

    return new Response(
      JSON.stringify({ success: true, userId: targetUserId }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})