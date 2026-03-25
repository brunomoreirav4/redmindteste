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
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    if (!serviceRoleKey) {
      console.error('[delete-user] Missing SUPABASE_SERVICE_ROLE_KEY');
      return new Response(
        JSON.stringify({ error: 'Configuração ausente no servidor (service role). Contate o administrador.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const supabaseServiceRole = createClient(supabaseUrl, serviceRoleKey)
    const supabaseClient = createClient(
      supabaseUrl,
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } }
    )

    // Verificar se o usuário é admin
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser()
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: 'Não autorizado' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Verificar se o usuário tem role de admin
    const { data: userRoles } = await supabaseClient
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle()

    if (!userRoles) {
      return new Response(
        JSON.stringify({ error: 'Acesso negado: Apenas administradores podem deletar usuários' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const { userId } = await req.json()

    // Não permitir que admin delete a si próprio
    if (userId === user.id) {
      return new Response(
        JSON.stringify({ error: 'Você não pode deletar seu próprio usuário' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('[delete-user] Attempting to delete user:', userId);
    console.log('[delete-user] Using Supabase URL:', supabaseUrl);

    // 1) Best-effort cleanup of dependent rows in public schema to avoid FK violations
    // (Most common cause of "Database error deleting user" in auth.admin.deleteUser)
    // NOTE: We only touch public schema tables/columns we know reference auth.users.

    type RefAction = 'delete' | 'set_null'

    const refTargets: Array<{ table: string; column: string; action: RefAction }> = [
      // Hard-owned rows (should disappear with the user)
      { table: 'user_roles', column: 'user_id', action: 'delete' },
      { table: 'user_page_permissions', column: 'user_id', action: 'delete' },
      { table: 'profiles', column: 'user_id', action: 'delete' },
      { table: 'client_users', column: 'user_id', action: 'delete' },
      { table: 'user_course_progress', column: 'user_id', action: 'delete' },
      { table: 'user_lesson_progress', column: 'user_id', action: 'delete' },
      { table: 'lesson_comments', column: 'user_id', action: 'delete' },
      { table: 'lesson_ratings', column: 'user_id', action: 'delete' },
      { table: 'ai_usage_logs', column: 'user_id', action: 'delete' },
      { table: 'squad_members', column: 'user_id', action: 'delete' },
      { table: 'feature_comments', column: 'user_id', action: 'delete' },
      { table: 'equipe', column: 'user_id', action: 'delete' },
      { table: 'user_metric_progress', column: 'user_id', action: 'delete' },

      // References we want to keep but detach from deleted user
      { table: 'clients', column: 'coordenador_id', action: 'set_null' },
      { table: 'clients', column: 'design_id', action: 'set_null' },
      { table: 'clients', column: 'social_media_id', action: 'set_null' },
      { table: 'clients', column: 'tech_id', action: 'set_null' },
      { table: 'clients', column: 'traffic_manager_id', action: 'set_null' },
      { table: 'profiles', column: 'approved_by', action: 'set_null' },
      { table: 'ideas', column: 'created_by', action: 'set_null' },
      { table: 'sales', column: 'closer_id', action: 'set_null' },
      { table: 'sales', column: 'sdr_id', action: 'set_null' },
      { table: 'leads', column: 'created_by', action: 'set_null' },
      { table: 'equipe', column: 'coordenador_id', action: 'set_null' },
      { table: 'features', column: 'created_by', action: 'set_null' },
      { table: 'features', column: 'responsavel_execucao_id', action: 'set_null' },
      { table: 'features', column: 'solicitante_id', action: 'set_null' },
      { table: 'playbooks', column: 'approved_by', action: 'set_null' },
      { table: 'playbooks', column: 'created_by', action: 'set_null' },
      { table: 'playbooks', column: 'reviewed_by', action: 'set_null' },
      { table: 'social_media_posts', column: 'created_by', action: 'set_null' },
      { table: 'calendar_shares', column: 'created_by', action: 'set_null' },
      { table: 'client_course_access', column: 'granted_by', action: 'set_null' },
      { table: 'recruitment_leads', column: 'created_by', action: 'set_null' },
      { table: 'recruitment_files', column: 'uploaded_by', action: 'set_null' },
      { table: 'user_metric_progress', column: 'reviewed_by', action: 'set_null' },
      { table: 'lead_files', column: 'created_by', action: 'set_null' },
      { table: 'lead_transcriptions', column: 'created_by', action: 'set_null' },
    ]

    const cleanupErrors: Array<{ table: string; column: string; action: RefAction; message: string }> = []

    for (const { table, column, action } of refTargets) {
      if (action === 'delete') {
        const { error } = await supabaseServiceRole.from(table).delete().eq(column, userId)
        if (error) {
          console.error(`[delete-user] Cleanup delete error on ${table}.${column}:`, error)
          cleanupErrors.push({ table, column, action, message: error.message })
        }
      } else {
        const { error } = await supabaseServiceRole.from(table).update({ [column]: null }).eq(column, userId)
        if (error) {
          console.error(`[delete-user] Cleanup set_null error on ${table}.${column}:`, error)
          cleanupErrors.push({ table, column, action, message: error.message })
        }
      }
    }

    // 1.1) If deletion still fails, we return a detailed list of remaining references (by count)
    const blockingRefs: Array<{ table: string; column: string; action: RefAction; count: number }> = []
    for (const { table, column, action } of refTargets) {
      const { count, error } = await supabaseServiceRole
        .from(table)
        .select('*', { count: 'exact', head: true })
        .eq(column, userId)

      if (error) {
        // ignore here; it will show up in cleanupErrors already
        continue
      }

      if ((count ?? 0) > 0) {
        blockingRefs.push({ table, column, action, count: count ?? 0 })
      }
    }

    // 2) Delete auth user using service role
    const { error: deleteError } = await supabaseServiceRole.auth.admin.deleteUser(userId)

     if (deleteError) {
       console.error('[delete-user] Delete error (full):', deleteError);
       return new Response(
         JSON.stringify({
           error: deleteError.message || 'Erro ao deletar usuário',
           code: (deleteError as any).code,
           status: (deleteError as any).status,
           blockingRefs,
           cleanupErrors,
         }),
         { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
       )
     }

    console.log('[delete-user] User deleted successfully');

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (error) {
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})