import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function classifyError(status: number): string {
  if (status === 401 || status === 403) return "invalid_token";
  if (status === 404) return "endpoint_not_found";
  if (status === 429) return "rate_limit";
  return "upstream_error";
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** Build eKyte URL with apiKey as query param (NOT header) */
function buildEkyteUrl(
  baseUrl: string,
  endpoint: string,
  apiKey: string,
  params?: Record<string, string>,
): string {
  const url = new URL(`${baseUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`);
  url.searchParams.set("apiKey", apiKey);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (k !== "apiKey") url.searchParams.set(k, v);
    });
  }
  return url.toString();
}

/** Fetch a single page from eKyte API (no auth header — apiKey is in URL) */
async function fetchEkytePage(fullUrl: string) {
  const res = await fetch(fullUrl, {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  return res;
}

/** Auto-paginate: fetch all pages and merge `data` arrays */
async function fetchAllPages(
  baseUrl: string,
  endpoint: string,
  apiKey: string,
  params?: Record<string, string>,
): Promise<{ data: unknown[]; totalPages: number; totalSize: number }> {
  const allData: unknown[] = [];
  let page = 1;
  let totalPages = 1;
  let totalSize = 0;

  while (page <= totalPages) {
    const url = buildEkyteUrl(baseUrl, endpoint, apiKey, { ...params, page: String(page) });
    const res = await fetchEkytePage(url);

    if (!res.ok) {
      const errorText = await res.text();
      const errorCode = classifyError(res.status);
      throw { errorCode, status: res.status, errorText, url };
    }

    const json = await res.json();

    // eKyte envelope: { error, data, paging }
    if (json.error) {
      throw {
        errorCode: "upstream_error",
        status: Number(json.error.code) || 400,
        errorText: json.error.message || JSON.stringify(json.error),
        url,
      };
    }

    const pageData = Array.isArray(json.data) ? json.data : json.data ? [json.data] : [];
    allData.push(...pageData);

    if (json.paging) {
      totalPages = json.paging.totalPages || 1;
      totalSize = json.paging.totalCollectionSize || 0;
    } else {
      // No paging = single page
      totalPages = 1;
    }

    page++;
  }

  return { data: allData, totalPages, totalSize };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // ── Auth check ──
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const token = authHeader.replace("Bearer ", "");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    // Allow service role key (used by other edge functions like ekyte-performance-api)
    let isAuthorized = false;
    if (serviceRoleKey && token === serviceRoleKey) {
      isAuthorized = true;
    } else {
      const supabase = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: authHeader } } },
      );
      const { data: { user: authUser }, error: authError } = await supabase.auth.getUser();
      isAuthorized = !authError && !!authUser;
    }

    if (!isAuthorized) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    // ── Env vars ──
    const EKYTE_API_TOKEN = Deno.env.get("EKYTE_API_TOKEN");
    const EKYTE_BASE_URL = Deno.env.get("EKYTE_BASE_URL");

    if (!EKYTE_API_TOKEN) {
      return jsonResponse({ error_code: "missing_config", message: "EKYTE_API_TOKEN não configurado." }, 500);
    }
    if (!EKYTE_BASE_URL) {
      return jsonResponse({ error_code: "missing_config", message: "EKYTE_BASE_URL não configurado." }, 500);
    }

    try {
      new URL(EKYTE_BASE_URL);
    } catch {
      return jsonResponse({
        error_code: "invalid_base_url",
        message: "EKYTE_BASE_URL não é uma URL válida. Deve ser: https://api.ekyte.com",
      }, 500);
    }

    const body = await req.json();
    const { endpoint, params, action, paginate } = body as {
      endpoint?: string;
      params?: Record<string, string>;
      action?: string;
      paginate?: boolean;
    };

    // ── Health check ──
    if (action === "healthcheck") {
      const testUrl = buildEkyteUrl(EKYTE_BASE_URL, "v1.0/workspaces", EKYTE_API_TOKEN, { page: "1" });
      try {
        const testRes = await fetchEkytePage(testUrl);
        if (testRes.ok) {
          const json = await testRes.json();
          if (json.error) {
            return jsonResponse({
              status: "error",
              error_code: "upstream_error",
              message: json.error.message || "Erro na API do eKyte.",
              base_url_valid: true,
              token_valid: false,
            });
          }
          return jsonResponse({
            status: "ok",
            message: "Conexão com eKyte estabelecida com sucesso.",
            base_url_valid: true,
            token_valid: true,
            workspaces_count: Array.isArray(json.data) ? json.data.length : 0,
          });
        }

        const errorText = await testRes.text();
        const errorCode = classifyError(testRes.status);
        return jsonResponse({
          status: "error",
          error_code: errorCode,
          upstream_status: testRes.status,
          message:
            errorCode === "invalid_token"
              ? "Token do eKyte inválido ou expirado. Atualize o EKYTE_API_TOKEN."
              : errorCode === "endpoint_not_found"
              ? "URL base do eKyte incorreta (404). Use https://api.ekyte.com"
              : `Erro upstream: ${testRes.status} - ${errorText.substring(0, 200)}`,
          base_url_valid: errorCode !== "endpoint_not_found",
          token_valid: errorCode !== "invalid_token",
        });
      } catch (fetchErr) {
        const msg = fetchErr instanceof Error ? fetchErr.message : "Unknown";
        return jsonResponse({
          status: "error",
          error_code: "connection_failed",
          message: `Não foi possível conectar à URL: ${msg}`,
          base_url_valid: false,
          token_valid: false,
        });
      }
    }

    // ── Normal proxy ──
    if (!endpoint) {
      return jsonResponse({ error_code: "bad_request", message: "Missing endpoint" }, 400);
    }

    // Auto-paginate mode: fetch all pages and return merged data
    if (paginate) {
      try {
        const result = await fetchAllPages(EKYTE_BASE_URL, endpoint, EKYTE_API_TOKEN, params);
        return jsonResponse(result);
      } catch (err: any) {
        if (err.errorCode) {
          console.error(`eKyte API error [${err.status}] on ${endpoint}: ${String(err.errorText).substring(0, 200)}`);
          return jsonResponse({
            error_code: err.errorCode,
            upstream_status: err.status,
            endpoint,
            message:
              err.errorCode === "invalid_token"
                ? "Token do eKyte inválido ou expirado."
                : err.errorCode === "endpoint_not_found"
                ? `Endpoint '${endpoint}' não encontrado (404).`
                : err.errorCode === "rate_limit"
                ? "Rate limit atingido na API do eKyte."
                : `Erro ${err.status}: ${String(err.errorText).substring(0, 200)}`,
          }, err.status || 500);
        }
        throw err;
      }
    }

    // Single page mode (legacy)
    const url = buildEkyteUrl(EKYTE_BASE_URL, endpoint, EKYTE_API_TOKEN, params);
    const ekyteRes = await fetchEkytePage(url);

    if (!ekyteRes.ok) {
      const errorText = await ekyteRes.text();
      const errorCode = classifyError(ekyteRes.status);
      console.error(`eKyte API error [${ekyteRes.status}] on ${endpoint}: ${errorText.substring(0, 200)}`);
      return jsonResponse({
        error_code: errorCode,
        upstream_status: ekyteRes.status,
        endpoint,
        message:
          errorCode === "invalid_token"
            ? "Token do eKyte inválido ou expirado."
            : errorCode === "endpoint_not_found"
            ? `Endpoint '${endpoint}' não encontrado (404).`
            : errorCode === "rate_limit"
            ? "Rate limit atingido na API do eKyte."
            : `Erro ${ekyteRes.status}: ${errorText.substring(0, 200)}`,
      }, ekyteRes.status);
    }

    const json = await ekyteRes.json();

    // Check for envelope error
    if (json.error) {
      return jsonResponse({
        error_code: "upstream_error",
        message: json.error.message || "Erro na API do eKyte.",
      }, Number(json.error.code) || 400);
    }

    // Return just the data (unwrap envelope)
    return jsonResponse({ data: json.data, paging: json.paging || null });
  } catch (error) {
    console.error("ekyte-proxy error:", error);
    const msg = error instanceof Error ? error.message : "Unknown error";
    return jsonResponse({ error_code: "proxy_error", message: msg }, 500);
  }
});
