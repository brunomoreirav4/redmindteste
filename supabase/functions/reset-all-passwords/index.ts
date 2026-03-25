import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-admin-key',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? ''
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''

    // Verify via service role key in x-admin-key header or Authorization bearer
    const adminKey = req.headers.get('x-admin-key') || ''
    const authHeader = req.headers.get('Authorization') || ''
    const bearerToken = authHeader.replace('Bearer ', '')
    
    const isServiceRole = adminKey === serviceRoleKey || bearerToken === serviceRoleKey

    if (!isServiceRole) {
      // Try normal user auth + admin check
      const anonKey = Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ?? Deno.env.get('SUPABASE_ANON_KEY') ?? ''
      const supabaseClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } }
      })
      const { data: { user } } = await supabaseClient.auth.getUser()
      if (!user) {
        return new Response(JSON.stringify({ error: 'Não autorizado' }), {
          status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
      const { data: adminRole } = await supabaseClient
        .from('user_roles').select('role').eq('user_id', user.id).eq('role', 'admin').maybeSingle()
      if (!adminRole) {
        return new Response(JSON.stringify({ error: 'Apenas admins' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
      }
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)
    const { users } = await req.json()
    const results = []
    for (const u of users) {
      const { error } = await supabaseAdmin.auth.admin.updateUserById(u.userId, { password: u.newPassword })
      results.push({ userId: u.userId, success: !error, error: error?.message })
    }
    const userIds = users.map((u: any) => u.userId)
    await supabaseAdmin.from('profiles').update({ must_change_password: true }).in('user_id', userIds)

    return new Response(JSON.stringify({ results }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
