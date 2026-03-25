import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const body = await req.text();
    console.log("Received raw body:", body);

    let data;
    try {
      data = JSON.parse(body);
    } catch {
      console.error("Failed to parse JSON body");
      return new Response(
        JSON.stringify({ error: "Invalid JSON body" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Handle array or single object
    const insights = Array.isArray(data) ? data : [data];
    console.log(`Processing ${insights.length} insights`);

    // Cache for client lookups by account_id
    const clientCache: Record<string, string | null> = {};
    
    const processedInsights = [];
    let skippedCount = 0;
    let insertedCount = 0;
    let updatedCount = 0;

    for (const insight of insights) {
      const dimensions = insight.dimensions || insight;
      const metrics = insight.metrics || insight;

      const accountId = dimensions.accountId || dimensions.account_id || null;
      const accountName = dimensions.accountName || dimensions.account_name || null;
      const campaignId = dimensions.campaignId || dimensions.campaign_id || null;
      const campaignName = dimensions.campaignName || dimensions.campaign_name || null;
      const date = dimensions.date || null;

      if (!accountId || !date) {
        console.log(`Skipping insight without accountId or date`);
        skippedCount++;
        continue;
      }

      // Find client by Google Ads account ID (id_google_ads field in clients table)
      let clientId = clientCache[accountId];
      
      if (clientId === undefined) {
        const { data: clients, error: clientError } = await supabase
          .from("clients")
          .select("id, name")
          .eq("id_google_ads", accountId)
          .limit(1);
        
        if (clientError) {
          console.error("Error finding client:", clientError);
          clientCache[accountId] = null;
        } else if (clients && clients.length > 0) {
          clientId = clients[0].id;
          clientCache[accountId] = clientId;
          console.log(`Found client: ${clients[0].name} for account_id: ${accountId}`);
        } else {
          console.log(`No client found with id_google_ads: ${accountId}`);
          clientCache[accountId] = null;
        }
      }

      // Check for existing record (same date + account_id + campaign_id)
      const { data: existing, error: existingError } = await supabase
        .from("google_ads_insights")
        .select("id")
        .eq("date", date)
        .eq("account_id", accountId)
        .eq("campaign_id", campaignId)
        .maybeSingle();

      if (existingError) {
        console.error("Error checking existing record:", existingError);
      }

      const processedInsight = {
        client_id: clientCache[accountId] || null,
        account_id: accountId,
        account_name: accountName,
        campaign_id: campaignId,
        campaign_name: campaignName,
        ad_group_id: dimensions.adGroupId || dimensions.ad_group_id || null,
        ad_group_name: dimensions.adGroupName || dimensions.ad_group_name || null,
        ad_id: dimensions.adId || dimensions.ad_id || null,
        ad_name: dimensions.adName || dimensions.ad_name || null,
        date: date,
        impressions: parseInt(metrics.impressions) || 0,
        clicks: parseInt(metrics.clicks) || 0,
        spend: parseFloat(metrics.cost) || parseFloat(metrics.spend) || 0,
        conversions: parseFloat(metrics.conversions) || 0,
        ctr: metrics.ctr ? parseFloat(metrics.ctr) : null,
        cpc: metrics.cpc ? parseFloat(metrics.cpc) : null,
        cost_per_conversion: metrics.cost_per_conversion ? parseFloat(metrics.cost_per_conversion) : null,
      };

      if (existing) {
        // Update existing record
        const { error: updateError } = await supabase
          .from("google_ads_insights")
          .update(processedInsight)
          .eq("id", existing.id);

        if (updateError) {
          console.error("Error updating insight:", updateError);
        } else {
          console.log(`Updated insight for date: ${date}, campaign: ${campaignName}`);
          updatedCount++;
        }
      } else {
        // Insert new record
        const { error: insertError } = await supabase
          .from("google_ads_insights")
          .insert(processedInsight);

        if (insertError) {
          console.error("Error inserting insight:", insertError);
        } else {
          console.log(`Inserted insight for date: ${date}, campaign: ${campaignName}`);
          insertedCount++;
        }
      }

      processedInsights.push(processedInsight);
    }

    console.log(`Summary: ${insertedCount} inserted, ${updatedCount} updated, ${skippedCount} skipped`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Processed ${processedInsights.length} insights`,
        inserted: insertedCount,
        updated: updatedCount,
        skipped: skippedCount
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );

  } catch (error) {
    console.error("Error processing request:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        status: 500, 
        headers: { ...corsHeaders, "Content-Type": "application/json" } 
      }
    );
  }
});
