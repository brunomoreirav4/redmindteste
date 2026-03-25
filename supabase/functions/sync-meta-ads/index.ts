import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.4";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  console.log('=== SYNC-META-ADS FUNCTION START ===');
  console.log('Method:', req.method);
  console.log('URL:', req.url);
  console.log('Headers:', Object.fromEntries(req.headers.entries()));

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('Handling OPTIONS request');
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get environment variables
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const metaAdsToken = Deno.env.get('META_ADS_ACCESS_TOKEN');

    console.log('Environment check:', {
      hasSupabaseUrl: !!supabaseUrl,
      hasSupabaseKey: !!supabaseKey,
      hasMetaToken: !!metaAdsToken,
      metaTokenLength: metaAdsToken?.length || 0
    });

    if (!metaAdsToken) {
      console.error('META_ADS_ACCESS_TOKEN not configured');
      return new Response(
        JSON.stringify({ success: false, error: 'META_ADS_ACCESS_TOKEN não configurado' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl!, supabaseKey!);

    // Parse request body with extensive logging
    console.log('Reading request body...');
    let text = '';
    try {
      text = await req.text();
      console.log('Raw body received:', text);
      console.log('Body length:', text.length);
      console.log('Body type:', typeof text);
    } catch (readError) {
      console.error('Error reading request body:', readError);
      return new Response(
        JSON.stringify({ success: false, error: 'Erro ao ler corpo da requisição' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!text || text.trim() === '') {
      console.error('Request body is empty');
      return new Response(
        JSON.stringify({ success: false, error: 'Corpo da requisição está vazio' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    let body;
    try {
      body = JSON.parse(text);
      console.log('Parsed body:', body);
    } catch (parseError) {
      console.error('JSON parse error:', parseError);
      console.error('Failed to parse text:', text.substring(0, 200));
      return new Response(
        JSON.stringify({ success: false, error: 'JSON inválido no corpo da requisição' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { startDate, endDate, accountIds } = body;

    // Validate required fields
    if (!startDate || !endDate) {
      throw new Error('startDate e endDate são obrigatórios');
    }

    if (!accountIds || !Array.isArray(accountIds) || accountIds.length === 0) {
      throw new Error('accountIds é obrigatório e deve ser um array não vazio');
    }

    // Process only 1 account at a time to avoid timeout
    const accountId = accountIds[0];
    
    console.log('Syncing Meta Ads data:', { 
      startDate, 
      endDate, 
      accountId,
      totalAccountsReceived: accountIds.length
    });

    // Helper function for delay
    const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

    // Fields to fetch from Meta API
    const fields = [
      'campaign_id',
      'campaign_name',
      'adset_id',
      'adset_name',
      'ad_id',
      'ad_name',
      'account_name',
      'impressions',
      'reach',
      'frequency',
      'clicks',
      'unique_clicks',
      'inline_link_clicks',
      'spend',
      'cpm',
      'cpc',
      'ctr',
      'inline_link_click_ctr',
      'cost_per_inline_link_click',
      'cost_per_unique_click',
      'actions',
      'cost_per_action_type'
    ].join(',');

    // Fetch insights with pagination
    const allInsights: any[] = [];
    let nextPageUrl: string | null = `https://graph.facebook.com/v21.0/act_${accountId}/insights?` +
      `fields=${fields}&` +
      `time_range={"since":"${startDate}","until":"${endDate}"}&` +
      `time_increment=1&` +
      `level=ad&` +
      `limit=100&` +
      `access_token=${metaAdsToken}`;

    let pageCount = 0;
    const MAX_PAGES = 10;

    console.log(`Starting pagination for account ${accountId}`);

    while (nextPageUrl && pageCount < MAX_PAGES) {
      pageCount++;
      console.log(`Fetching page ${pageCount}/${MAX_PAGES} for account ${accountId}...`);

      try {
        const response = await fetch(nextPageUrl);
        const responseText = await response.text();
        
        console.log(`Page ${pageCount} response: status=${response.status}, length=${responseText.length}`);

        if (!responseText || responseText.trim() === '') {
          console.error('Meta API returned empty response');
          throw new Error('Meta API retornou resposta vazia');
        }

        let data;
        try {
          data = JSON.parse(responseText);
        } catch (e) {
          console.error('Failed to parse Meta API response:', responseText.substring(0, 500));
          throw new Error('Resposta inválida da Meta API');
        }

        // Check for errors
        if (data.error) {
          console.error('Meta API Error:', data.error);

          // Invalid/expired token (common Meta error)
          if (data.error.code === 190) {
            return new Response(
              JSON.stringify({
                success: false,
                error: `Token do Meta Ads inválido/expirado para a conta ${accountId}: ${data.error.message}`,
                code: 'META_TOKEN_INVALID',
                accountId,
              }),
              {
                status: 401,
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
              }
            );
          }

          // Handle rate limit (code 4)
          if (data.error.code === 4 || data.error.error_subcode === 1504022) {
            console.log('Rate limit detected, waiting 5 seconds...');
            await delay(5000);
            continue; // Retry same page
          }

          throw new Error(`Erro ao buscar dados da conta ${accountId}: ${data.error.message || 'Erro desconhecido'}`);
        }

        // Add insights
        if (data.data && data.data.length > 0) {
          allInsights.push(...data.data);
          console.log(`Page ${pageCount}: ${data.data.length} insights (total: ${allInsights.length})`);
        } else {
          console.log(`Page ${pageCount}: No data`);
        }

        // Get next page URL
        nextPageUrl = data.paging?.next || null;

      } catch (fetchError) {
        console.error(`Error fetching page ${pageCount}:`, fetchError);
        throw fetchError;
      }
    }

    console.log(`Finished fetching. Total insights: ${allInsights.length}`);

    if (allInsights.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'Nenhum dado encontrado para o período selecionado',
          inserted: 0,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Delete existing records for the same period and account
    console.log(`Deleting existing records for account ${accountId} between ${startDate} and ${endDate}`);
    const { error: deleteError } = await supabase
      .from('meta_ads_insights')
      .delete()
      .eq('account_id', accountId)
      .gte('date_start', startDate)
      .lte('date_stop', endDate);

    if (deleteError) {
      console.error('Error deleting existing records:', deleteError);
    }

    // Find client by ca_meta_ads
    const { data: clients } = await supabase
      .from('clients')
      .select('id, name, ca_meta_ads')
      .or(`ca_meta_ads.eq.${parseInt(accountId)},ca_meta_ads.eq.${accountId}`);

    const client = clients && clients.length > 0 ? clients[0] : null;
    console.log(`Client match for account ${accountId}:`, client ? client.name : 'Not found');

    // Process and insert insights
    const processedInsights = allInsights.map((insight) => {
      // Extract messaging conversions
      const messagingConversions = insight.actions?.find(
        (a: any) => a.action_type === 'onsite_conversion.messaging_conversation_started_7d'
      )?.value || insight.actions?.find(
        (a: any) => a.action_type === 'onsite_conversion.total_messaging_connection'
      )?.value || 0;

      const costPerMessaging = insight.cost_per_action_type?.find(
        (a: any) => a.action_type === 'onsite_conversion.messaging_conversation_started_7d'
      )?.value || insight.cost_per_action_type?.find(
        (a: any) => a.action_type === 'onsite_conversion.total_messaging_connection'
      )?.value || 0;

      // Extract leads
      const leads = insight.actions?.find(
        (a: any) => a.action_type === 'onsite_conversion.lead'
      )?.value || insight.actions?.find(
        (a: any) => a.action_type === 'lead'
      )?.value || 0;

      const costPerLead = insight.cost_per_action_type?.find(
        (a: any) => a.action_type === 'onsite_conversion.lead'
      )?.value || insight.cost_per_action_type?.find(
        (a: any) => a.action_type === 'lead'
      )?.value || 0;

      // Extract e-commerce actions
      const addToCart = insight.actions?.find((a: any) => a.action_type === 'add_to_cart')?.value || 0;
      const checkouts = insight.actions?.find((a: any) => a.action_type === 'initiate_checkout')?.value || 0;
      const purchases = insight.actions?.find((a: any) => a.action_type === 'purchase')?.value || 0;

      return {
        client_id: client?.id || null,
        account_id: accountId,
        account_name: insight.account_name,
        campaign_id: insight.campaign_id || null,
        campaign_name: insight.campaign_name || null,
        adset_id: insight.adset_id || null,
        adset_name: insight.adset_name || null,
        ad_id: insight.ad_id || null,
        ad_name: insight.ad_name || null,
        date: insight.date_start,
        date_start: insight.date_start,
        date_stop: insight.date_stop || insight.date_start,
        impressions: parseInt(insight.impressions || 0),
        reach: parseInt(insight.reach || 0),
        frequency: parseFloat(insight.frequency || 0),
        clicks: parseInt(insight.clicks || 0),
        unique_clicks: parseInt(insight.unique_clicks || 0),
        inline_link_clicks: parseInt(insight.inline_link_clicks || 0),
        spend: parseFloat(insight.spend || 0),
        cpm: parseFloat(insight.cpm || 0),
        cpc: parseFloat(insight.cpc || 0),
        ctr: parseFloat(insight.ctr || 0),
        inline_link_click_ctr: parseFloat(insight.inline_link_click_ctr || 0),
        cost_per_inline_link_click: parseFloat(insight.cost_per_inline_link_click || 0),
        cost_per_unique_click: parseFloat(insight.cost_per_unique_click || 0),
        conversions_messaging: parseInt(messagingConversions),
        cost_per_conversion_messaging: parseFloat(costPerMessaging),
        conversions_leads: parseInt(leads),
        cost_per_conversion_leads: parseFloat(costPerLead),
        add_to_cart: parseInt(addToCart),
        checkouts_initiated: parseInt(checkouts),
        purchases: parseInt(purchases),
        roas: null,
        raw_actions: insight.actions || [],
        raw_cost_per_action: insight.cost_per_action_type || [],
      };
    });

    console.log(`Inserting ${processedInsights.length} processed insights...`);

    const { data: insertedData, error: insertError } = await supabase
      .from('meta_ads_insights')
      .insert(processedInsights)
      .select();

    if (insertError) {
      console.error('Database insert error:', insertError);
      throw new Error(`Erro ao inserir dados: ${insertError.message}`);
    }

    console.log(`Successfully inserted ${insertedData?.length || 0} insights`);

    return new Response(
      JSON.stringify({
        success: true,
        message: `${insertedData?.length || 0} insights sincronizados com sucesso`,
        inserted: insertedData?.length || 0,
        accountId,
        data: insertedData,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in sync-meta-ads:', error);
    const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';

    // Normalize common Meta token error to 401 so the UI can show the right action.
    const isTokenError =
      /Error validating access token/i.test(errorMessage) ||
      /session has been invalidated/i.test(errorMessage);

    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage,
        code: isTokenError ? 'META_TOKEN_INVALID' : 'SYNC_META_ADS_ERROR',
      }),
      {
        status: isTokenError ? 401 : 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
