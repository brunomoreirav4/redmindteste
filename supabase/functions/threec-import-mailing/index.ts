import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const apiToken = Deno.env.get('THREEC_API_TOKEN');
    const threecInstance = Deno.env.get('THREEC_SUBDOMAIN');

    if (!apiToken || !threecInstance) {
      throw new Error('Credenciais da 3C Plus não configuradas');
    }

    const { leads, listName } = await req.json();

    if (!leads || !Array.isArray(leads) || leads.length === 0) {
      throw new Error('Nenhum lead fornecido');
    }

    const normalize3CHost = (value: string) => {
      let host = value.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '');
      host = host.replace(/\/api\/v1$/i, '');
      host = host.split('/')[0];

      // Normalize malformed host patterns seen in saved secrets
      host = host.replace(/\.3c\.plus\.3c\.fluxoti\.com$/i, '.3c.fluxoti.com');
      host = host.replace(/\.3c\.plus$/i, '');
      host = host.replace(/\.3c$/i, '');

      // If a full domain was provided, keep it
      if (host.includes('.')) return host;

      // Default domain pattern expected by 3C API
      return `${host}.3c.fluxoti.com`;
    };

    const host = normalize3CHost(threecInstance);
    const baseUrl = `https://${host}/api/v1`;
    const campaignName = listName || `Importação RedMind ${new Date().toISOString().split('T')[0]}`;

    const parseApiResponse = async (res: Response) => {
      const raw = await res.text();
      if (!raw) return { status: res.status, detail: res.statusText };

      try {
        return JSON.parse(raw);
      } catch {
        return { status: res.status, detail: raw };
      }
    };

    // ========== Step 1: Fetch qualification lists to find "BDR PRO" ==========
    console.log('Fetching qualification lists...');
    let qualificationListId: number | null = null;
    try {
      const qualRes = await fetch(`${baseUrl}/qualification_lists?api_token=${apiToken}`);
      const qualData = await qualRes.json();
      if (qualData.data) {
        const bdrPro = qualData.data.find((q: any) =>
          q.name?.toUpperCase().includes('BDR PRO')
        );
        if (bdrPro) {
          qualificationListId = bdrPro.id;
          console.log(`Found qualification list "BDR PRO" with ID: ${qualificationListId}`);
        } else {
          console.log('Qualification list "BDR PRO" not found, proceeding without it');
        }
      }
    } catch (e) {
      console.error('Error fetching qualification lists:', e);
    }

    // ========== Step 2: Create campaign ==========
    console.log(`Creating new campaign: ${campaignName}`);
    const createCampaignBody = new FormData();
    createCampaignBody.append('name', campaignName);
    createCampaignBody.append('start_time', '08:00');
    createCampaignBody.append('end_time', '18:30');
    if (!qualificationListId) {
      throw new Error('Lista de Qualificação "BDR PRO" não encontrada na 3C Plus');
    }
    createCampaignBody.append('qualification_list', String(qualificationListId));

    const campaignResponse = await fetch(
      `${baseUrl}/campaigns?api_token=${apiToken}`,
      { method: 'POST', body: createCampaignBody }
    );

    const campaignResult = await campaignResponse.json();
    console.log('3C Plus create campaign response:', JSON.stringify(campaignResult));

    if (!campaignResult.data?.id) {
      const validationErrors = campaignResult?.errors
        ? Object.entries(campaignResult.errors)
            .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : String(msgs)}`)
            .join(' | ')
        : null;

      throw new Error(
        validationErrors
          ? `Erro ao criar campanha na 3C Plus: ${validationErrors}`
          : `Erro ao criar campanha na 3C Plus: ${campaignResult.detail || JSON.stringify(campaignResult)}`
      );
    }

    const campaignId = campaignResult.data.id;
    console.log(`Campaign created with ID: ${campaignId}`);

    // ========== Step 3: Update campaign with strategy settings ==========
    console.log('Updating campaign strategy settings...');
    try {
      const strategySettings = {
        // Horário de atendimento
        time_start: '08:00',
        time_end: '18:30',
        // Estratégia
        wait_time: 3,
        ring_time: 25,
        max_dial_attempts: 3,
        max_talk_time: 0, // Ilimitado
        manual_call_time: 0, // Ilimitado
        max_calls_per_agent: 0, // Ilimitado (limite do sistema)
        // Ações do gestor
        smart_filter: true,
        dnc: true,
        block_list: true,
        amd: true,
        finish_on_fail: true,
        predictive_ai: false,
        horizontal_dialing: false,
        // Ações do agente
        agent_dashboard: false,
        allow_edit: false,
        hide_customer_number: false,
        auto_copy_identifier: false,
        manual_call: true,
      };

      const patchRes = await fetch(
        `${baseUrl}/campaigns/${campaignId}?api_token=${apiToken}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(strategySettings),
        }
      );
      const patchResult = await patchRes.json();
      console.log('Campaign strategy update response:', JSON.stringify(patchResult));
    } catch (e) {
      console.error('Error updating campaign strategy (continuing):', e);
    }

    // ========== Step 4: Fetch agents and add to campaign ==========
    console.log('Fetching agents list...');
    try {
      const agentsRes = await fetch(`${baseUrl}/agents?api_token=${apiToken}`);
      const agentsData = await agentsRes.json();

      if (agentsData.data) {
        // Find agents by extension numbers (ramal): 1003 (Caio) and 1002 (Thalles)
        const targetExtensions = [1003, 1002];
        const targetAgents = agentsData.data.filter((agent: any) => {
          const ext = agent.extension?.extension_number ?? agent.ramal ?? agent.extension;
          return targetExtensions.includes(Number(ext));
        });

        if (targetAgents.length > 0) {
          const agentIds = targetAgents.map((a: any) => a.id);
          console.log(`Adding agents to campaign: ${JSON.stringify(agentIds)}`);

          const addAgentsBody = new FormData();
          agentIds.forEach((id: number, idx: number) => {
            addAgentsBody.append(`agents[${idx}]`, String(id));
          });

          const addAgentsRes = await fetch(
            `${baseUrl}/campaigns/${campaignId}/agents?api_token=${apiToken}`,
            { method: 'POST', body: addAgentsBody }
          );
          const addAgentsResult = await addAgentsRes.json();
          console.log('Add agents response:', JSON.stringify(addAgentsResult));
        } else {
          console.log('Target agents (1003, 1002) not found in agents list');
          // Log available agents for debugging
          const available = agentsData.data.map((a: any) => ({
            id: a.id,
            name: a.name,
            extension: a.extension || a.ramal,
          }));
          console.log('Available agents:', JSON.stringify(available.slice(0, 10)));
        }
      }
    } catch (e) {
      console.error('Error adding agents (continuing):', e);
    }

    // ========== Step 5: Create mailing list in the campaign ==========
    console.log('Creating mailing list...');
    const listBody = new FormData();
    listBody.append('name', campaignName);

    const listResponse = await fetch(
      `${baseUrl}/campaigns/${campaignId}/lists?api_token=${apiToken}`,
      { method: 'POST', body: listBody }
    );
    const listResult = await parseApiResponse(listResponse);
    console.log('3C Plus create list response:', JSON.stringify(listResult));

    if (!listResult.data?.id) {
      throw new Error(`Erro ao criar lista na 3C Plus: ${listResult.detail || JSON.stringify(listResult)}`);
    }

    const listId = listResult.data.id;
    console.log(`List created with ID: ${listId}`);

    // ========== Step 6: Insert leads into the created list ==========
    // Deduplicate leads by normalized phone number (DDD + número) to avoid duplicates in 3C Plus
    const normalizePhoneFor3C = (rawValue: string) => {
      const digits = (rawValue || '').replace(/\D/g, '');
      if (!digits) return null;

      // Remove country code when present and keep local number with DDD
      const withoutCountry = digits.startsWith('55') && digits.length > 11
        ? digits.slice(2)
        : digits;
      const local = withoutCountry.length > 11 ? withoutCountry.slice(-11) : withoutCountry;

      if (local.length < 10) return null;

      const areacode = local.slice(0, 2);
      const phone = local.slice(2);

      return {
        areacode,
        phone,
        areacodephone: `${areacode}${phone}`,
      };
    };

    const seenPhones = new Set<string>();
    const simpleMailingItems: { identifier: string; Nome: string; Telefone: string }[] = [];
    let counter = 1;

    for (const lead of leads) {
      const parsedPhone = normalizePhoneFor3C(lead.telefone || lead.phone || '');
      if (!parsedPhone || seenPhones.has(parsedPhone.areacodephone)) continue;

      seenPhones.add(parsedPhone.areacodephone);
      simpleMailingItems.push({
        identifier: String(counter++),
        Nome: (lead.nome || '').replace(/"/g, ''),
        Telefone: parsedPhone.areacodephone,
      });
    }

    if (simpleMailingItems.length === 0) {
      throw new Error('Nenhum telefone válido encontrado para inserir no mailing');
    }

    console.log(`Uploading ${simpleMailingItems.length} unique leads to list ${listId} via CSV...`);

    const csvHeader = 'identifier;Nome;Telefone';
    const csvRows = simpleMailingItems.map((item) => {
      const safeNome = String(item.Nome || '').replace(/"/g, '""');
      return `${item.identifier};"${safeNome}";${item.Telefone}`;
    });
    const csvContent = `${csvHeader}\n${csvRows.join('\n')}`;

    const csvForm = new FormData();
    csvForm.append('delimiter', '"');
    csvForm.append('separator', ';');
    csvForm.append('has_header', '1');
    csvForm.append(
      'mailing',
      new Blob([csvContent], { type: 'text/csv' }),
      `mailing-${campaignId}-${Date.now()}.csv`
    );

    // Prefer the CSV endpoint (mais estável para importação em massa)
    let uploadResult: any = null;
    const csvUploadResponse = await fetch(
      `${baseUrl}/campaigns/${campaignId}/lists/${listId}/mailing?api_token=${apiToken}`,
      { method: 'POST', body: csvForm }
    );
    uploadResult = await parseApiResponse(csvUploadResponse);
    console.log('3C Plus CSV mailing upload response:', JSON.stringify(uploadResult));

    const uploadFailed =
      !csvUploadResponse.ok ||
      (uploadResult?.status && Number(uploadResult.status) >= 400) ||
      uploadResult?.errors;

    if (uploadFailed) {
      const validationErrors = uploadResult?.errors
        ? Object.entries(uploadResult.errors)
            .map(([field, msgs]) => `${field}: ${Array.isArray(msgs) ? msgs.join(', ') : String(msgs)}`)
            .join(' | ')
        : null;

      throw new Error(
        validationErrors
          ? `Erro ao inserir leads na lista: ${validationErrors}`
          : `Erro ao inserir leads na lista: ${uploadResult?.detail || JSON.stringify(uploadResult)}`
      );
    }

    const insertedCount = simpleMailingItems.length;

    return new Response(
      JSON.stringify({
        success: true,
        message: `${insertedCount} lead(s) enviado(s) para a 3C Plus (campanha: ${campaignName})`,
        data: {
          campaign_id: campaignId,
          list_id: listId,
          qualification_list_id: qualificationListId,
          imported_count: insertedCount,
          upload_result: uploadResult,
        },
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error: any) {
    console.error('Erro ao enviar mailing para 3C Plus:', error);
    const rawMessage = error?.message || 'Erro desconhecido ao integrar com a 3C Plus';
    const isCertError = /UnknownIssuer|invalid peer certificate/i.test(rawMessage);

    const safeMessage = isCertError
      ? 'Falha SSL ao conectar na 3C Plus (certificado inválido/host incorreto). Revise o segredo THREEC_SUBDOMAIN (use apenas o tenant, ex: onnisdiamantecosta).'
      : rawMessage;

    return new Response(
      JSON.stringify({ success: false, error: safeMessage }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
