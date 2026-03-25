import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function fetchAllPages(baseUrl: string, endpoint: string, apiKey: string, params?: Record<string, string>) {
  const allData: any[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const url = new URL(`${baseUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`);
    url.searchParams.set("apiKey", apiKey);
    url.searchParams.set("page", String(page));
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (k !== "apiKey" && k !== "page") url.searchParams.set(k, v);
      });
    }

    const res = await fetch(url.toString(), { method: "GET", headers: { Accept: "application/json" } });

    if (!res.ok) {
      const errorText = await res.text();
      throw new Error(`eKyte API ${res.status}: ${errorText.substring(0, 300)}`);
    }

    const json = await res.json();
    if (json.error) {
      throw new Error(json.error.message || JSON.stringify(json.error));
    }

    const pageData = Array.isArray(json.data) ? json.data : json.data ? [json.data] : [];
    allData.push(...pageData);

    if (json.paging) {
      totalPages = json.paging.totalPages || 1;
    }
    page++;
  }

  return allData;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const EKYTE_API_TOKEN = Deno.env.get("EKYTE_API_TOKEN");
    const EKYTE_BASE_URL = Deno.env.get("EKYTE_BASE_URL");

    if (!EKYTE_API_TOKEN || !EKYTE_BASE_URL) {
      return jsonResponse({ error: "EKYTE_API_TOKEN ou EKYTE_BASE_URL não configurados." }, 500);
    }

    // 1. Fetch workspaces to extract squad IDs
    const workspaces = await fetchAllPages(EKYTE_BASE_URL, "v1.0/workspaces", EKYTE_API_TOKEN);
    
    if (workspaces.length > 0) {
      console.log("First workspace keys:", Object.keys(workspaces[0]));
      console.log("First workspace sample:", JSON.stringify(workspaces[0]).substring(0, 500));
    }

    // 2. Discover companyIds: try /v1.0/companies first, fallback to squad.id from workspaces
    let companyIds: string[] = [];

    try {
      const companies = await fetchAllPages(EKYTE_BASE_URL, "v1.0/companies", EKYTE_API_TOKEN);
      console.log(`Companies endpoint returned ${companies.length} companies`);
      if (companies.length > 0) {
        console.log("First company sample:", JSON.stringify(companies[0]).substring(0, 500));
        companyIds = [...new Set(companies.map((c: any) => String(c.id)).filter(Boolean))];
      }
    } catch (companiesErr: any) {
      console.log(`Companies endpoint failed: ${companiesErr.message?.substring(0, 200)}`);
    }

    // Fallback: use squad.id from workspaces as companyId
    if (companyIds.length === 0) {
      const squadIds = [...new Set(
        workspaces
          .map((w: any) => {
            const sid = w.squad?.id || w.squadId;
            return sid ? String(sid) : null;
          })
          .filter(Boolean)
      )] as string[];
      console.log(`Using ${squadIds.length} squad IDs as companyId fallback:`, squadIds);
      companyIds = squadIds;
    }

    console.log(`Will try ${companyIds.length} companyIds for users endpoint:`, companyIds);

    // 3. Fetch users per companyId
    let allUsers: any[] = [];
    
    // First try without companyId
    try {
      allUsers = await fetchAllPages(EKYTE_BASE_URL, "v1.0/users", EKYTE_API_TOKEN);
      console.log(`Global users fetch returned ${allUsers.length} users`);
    } catch (err: any) {
      console.log(`Global users fetch failed: ${err.message?.substring(0, 200)}`);
      
      // Fetch per companyId
      if (companyIds.length > 0) {
        const seenIds = new Set<string>();
        for (const companyId of companyIds) {
          try {
            const companyUsers = await fetchAllPages(EKYTE_BASE_URL, "v1.0/users", EKYTE_API_TOKEN, { companyId });
            for (const u of companyUsers) {
              const uid = String(u.id);
              if (!seenIds.has(uid)) {
                seenIds.add(uid);
                allUsers.push(u);
              }
            }
            console.log(`companyId ${companyId}: found ${companyUsers.length} users`);
          } catch (companyErr: any) {
            console.warn(`Failed to fetch users for companyId ${companyId}:`, companyErr.message?.substring(0, 200));
          }
        }
      }
    }

    if (allUsers.length === 0) {
      return jsonResponse({
        success: true,
        total_from_api: 0,
        upserted: 0,
        errors: 0,
        message: "Nenhum usuário encontrado na API do eKyte.",
        company_ids_tried: companyIds,
      });
    }

    // 4. Upsert into local table
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    let upserted = 0;
    let errors = 0;

    for (const u of allUsers) {
      const ekyteId = String(u.id);
      const name = u.name || u.username || "";
      const email = u.email || "";

      const { error: upsertError } = await supabaseAdmin
        .from("ekyte_users")
        .upsert(
          {
            ekyte_id: ekyteId,
            name,
            email,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "ekyte_id", ignoreDuplicates: false }
        );

      if (upsertError) {
        console.error(`Failed to upsert ekyte_id=${ekyteId}:`, upsertError.message);
        errors++;
      } else {
        upserted++;
      }
    }

    return jsonResponse({
      success: true,
      total_from_api: allUsers.length,
      upserted,
      errors,
      company_ids_used: companyIds.length,
    });
  } catch (error) {
    console.error("sync-ekyte-users error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error: msg }, 500);
  }
});
