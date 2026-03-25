import { Client } from "@/types/client";

export const exportClientToPDF = async (client: Client) => {
  try {
    console.log('Iniciando exportação PDF...');
    console.log('Resumo dados para PDF:', {
      nome: client.name,
      status: client.status,
      tipo: client.type,
      gestor: client.manager,
      info_gerais_len: client as any ? (client as any).info_gerais?.length : 0,
      info_gerais_preview: (client as any)?.info_gerais?.slice?.(0, 120)
    });
    
    // Importa as bibliotecas dinamicamente
    const [jsPDFModule, html2canvas] = await Promise.all([
      import('jspdf'),
      import('html2canvas')
    ]);
    
    const { jsPDF } = jsPDFModule;
    console.log('Bibliotecas carregadas');

    // Gera PDF com informações do cliente
    const reportHtml = generateClientInfoHtml(client);
    const pdf = await createPDFFromHTML(reportHtml, jsPDF, html2canvas);
    pdf.save(`${client.name.replace(/\s/g, '_')}_Informacoes.pdf`);
    
    console.log('Exportação concluída com sucesso!');
    return true;
  } catch (error) {
    console.error('Erro ao gerar PDF:', error);
    throw error;
  }
};

const createPDFFromHTML = async (reportHtml: string, jsPDF: any, html2canvas: any) => {
  // Cria elemento temporário
  const tempDiv = document.createElement('div');
  tempDiv.innerHTML = reportHtml;
  tempDiv.style.width = '794px';
  tempDiv.style.position = 'fixed';
  tempDiv.style.top = '0';
  tempDiv.style.left = '-10000px';
  tempDiv.style.pointerEvents = 'none';
  tempDiv.style.zIndex = '0';
  tempDiv.style.colorScheme = 'light';
  tempDiv.style.background = '#ffffff';
  
  document.body.appendChild(tempDiv);
  
  console.log('Elemento temporário criado, gerando canvas...');
  
  // Aguarda fontes e layout
  if ((document as any).fonts?.ready) {
    try { await (document as any).fonts.ready; } catch {}
  }
  await new Promise(resolve => setTimeout(resolve, 300));
  
  // Captura o HTML por páginas para evitar canvas gigante (causa PDF branco)
  const contentEl = tempDiv.querySelector('#pdf-content') as HTMLElement;
  const PAGE_WIDTH = 794;
  const PAGE_HEIGHT = 1123;

  // Preparar recorte por páginas (usar scroll para render estável)
  const original = {
    height: contentEl.style.height,
    overflow: contentEl.style.overflow,
    transform: contentEl.style.transform,
  };
  const originalScrollTop = contentEl.scrollTop;
  contentEl.style.height = `${PAGE_HEIGHT}px`;
  contentEl.style.overflow = 'auto';
  contentEl.style.transform = '';
  contentEl.style.background = '#ffffff';

  const totalHeight = contentEl.scrollHeight;
  const pageCount = Math.max(1, Math.ceil(totalHeight / PAGE_HEIGHT));

  console.log(`Total height: ${totalHeight}px, pages: ${pageCount}`);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();

  for (let i = 0; i < pageCount; i++) {
    const offset = i * PAGE_HEIGHT;
    contentEl.scrollTop = offset;

    await new Promise(resolve => requestAnimationFrame(() => resolve(null)));

    const canvas = await html2canvas.default(contentEl, {
      scale: 1.6,
      useCORS: true,
      allowTaint: true,
      logging: false,
      backgroundColor: '#ffffff',
      windowWidth: PAGE_WIDTH,
      windowHeight: PAGE_HEIGHT,
      scrollX: 0,
      scrollY: 0,
      foreignObjectRendering: false,
    });

    const imgData = canvas.toDataURL('image/png');
    const imgHeight = canvas.height * pdfWidth / canvas.width;

    if (i > 0) pdf.addPage();
    pdf.setFillColor(255, 255, 255);
    pdf.rect(0, 0, pdfWidth, pdfHeight, 'F');
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, imgHeight);
    console.log(`Página ${i + 1} adicionada ao PDF`);
  }

  // Restaurar estilos
  contentEl.style.height = original.height;
  contentEl.style.overflow = original.overflow;
  contentEl.style.transform = original.transform;
  contentEl.scrollTop = originalScrollTop;

  // Remove elemento temporário
  document.body.removeChild(tempDiv);
  
  return pdf;
};


const generateClientInfoHtml = (client: Client): string => {
  const c: any = client as any;

  const linksHtml = (c.links || []).map((link: any) =>
    `<li style="margin-bottom: 6px; font-size: 14px; color: #1a1a1a !important;"><strong style="color: #1a1a1a !important;">${link.name}:</strong> <a href="${link.url}" style="color:#E50914 !important; text-decoration: none;">${link.url}</a></li>`
  ).join('');

  const servicesHtml = (c.modulos_contratados || []).map((s: string) =>
    `<li style="margin-bottom: 4px; font-size: 14px; color: #1a1a1a !important;">• ${s}</li>`
  ).join('');

  const formatCurrency = (n?: number | null) =>
    (n === undefined || n === null) ? 'N/A' : n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  const formatDate = (d?: string | null) => d ? new Date(d).toLocaleDateString('pt-BR') : 'N/A';
  const render = (text?: string) => text ? (text.includes('<') ? text : text.replace(/\n/g, '<br>')) : 'N/A';

  return `
    <div id="pdf-content" style="padding: 25px; font-family: 'Inter', sans-serif; color: #1a1a1a !important; background-color: #ffffff !important; color-scheme: light;">
      <h1 style="color: #E50914 !important; border-bottom: 3px solid #E50914; padding-bottom: 15px; margin-bottom: 16px; font-size: 24px; font-weight: bold;">
        Informações do Cliente: ${c.name}
      </h1>

      <p style="margin-bottom: 16px; font-size: 14px; color: #1a1a1a !important; background-color: #e5e5e5; padding: 10px; border-radius: 6px;">
        <strong style="color: #1a1a1a !important;">Status:</strong> ${c.status} | 
        <strong style="color: #1a1a1a !important;">Tipo:</strong> ${c.type} | 
        <strong style="color: #1a1a1a !important;">Gestor:</strong> ${c.manager || 'N/A'}
      </p>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">1. Datas do Contrato</h2>
      <p style="margin-top: 8px; font-size: 14px;">
        <strong>Início:</strong> ${formatDate(c.client_start_date)} | 
        <strong>Fim:</strong> ${formatDate(c.client_end_date)}
      </p>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">2. Valores</h2>
      <p style="margin-top: 8px; font-size: 14px;"><strong>Valor do Fee:</strong> ${formatCurrency(c.fee_value)}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Valor do Escopo Fechado:</strong> ${formatCurrency(c.escopo_value)}</p>
      ${c.observacoes_precificacao ? `<div style="margin-top: 6px; font-size: 14px;"><strong>Observações de Precificação:</strong><br>${render(c.observacoes_precificacao)}</div>` : ''}

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">3. Identificação e Contatos</h2>
      <p style="margin-top: 8px; font-size: 14px;">
        <strong>CNPJ:</strong> ${c.cnpj || 'N/A'} | 
        <strong>Endereço:</strong> ${c.company_address || 'N/A'}
      </p>
      <p style="margin-top: 4px; font-size: 14px;">
        <strong>Login/Email:</strong> ${c.login_email || 'N/A'}
      </p>
      <p style="margin-top: 4px; font-size: 14px;">
        <strong>Stakeholder:</strong> ${c.stakeholder_name || 'N/A'} | 
        <strong>Telefone:</strong> ${c.stakeholder_phone || 'N/A'}
      </p>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">4. Equipe</h2>
      <p style="margin-top: 8px; font-size: 14px;"><strong>Gestor de Tráfego:</strong> ${c.traffic_manager_name || 'N/A'} ${c.traffic_manager_email ? `(${c.traffic_manager_email})` : ''}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Coordenador:</strong> ${c.coordenador_name || 'N/A'} ${c.coordenador_email ? `(${c.coordenador_email})` : ''}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Designer:</strong> ${c.design_name || 'N/A'} ${c.design_email ? `(${c.design_email})` : ''}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Social Media:</strong> ${c.social_media_name || 'N/A'} ${c.social_media_email ? `(${c.social_media_email})` : ''}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Tech:</strong> ${c.tech_name || 'N/A'} ${c.tech_email ? `(${c.tech_email})` : ''}</p>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">5. Links Úteis</h2>
      <ul style="list-style: none; padding-left: 0; margin-top: 10px; margin-bottom: 14px;">${linksHtml || '<li style="font-size: 14px; color: #1a1a1a !important;">Nenhum link cadastrado.</li>'}</ul>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">6. Serviços Contratados</h2>
      <ul style="margin-top: 8px;">${servicesHtml || '<li style="font-size: 14px; color: #1a1a1a !important;">Nenhum serviço contratado.</li>'}</ul>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">7. Alinhamento e Expectativa</h2>
      <div style="margin-top: 8px; font-size: 14px;"><strong>Metas e Resultados:</strong><br>${render(c.metas)}</div>
      <div style="margin-top: 8px; font-size: 14px;"><strong>Plano de ROI e Módulos:</strong><br>${render(c.resultados_esperados)}</div>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">8. Metas e KPIs do Projeto</h2>
      <p style="margin-top: 8px; font-size: 14px;"><strong>Meta do Cliente:</strong> ${c.meta_tipo || 'N/A'} — ${c.meta_valor != null ? c.meta_valor : 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Objetivo SMART:</strong> ${c.objetivo_smart_tipo || c.objetivo_smart || 'N/A'} — ${c.objetivo_smart_valor != null ? c.objetivo_smart_valor : 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>KPI 1:</strong> ${c.kpi_1_tipo || c.kpi_1 || 'N/A'} — ${c.kpi_1_valor != null ? c.kpi_1_valor : 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>KPI 2:</strong> ${c.kpi_2_tipo || c.kpi_2 || 'N/A'} — ${c.kpi_2_valor != null ? c.kpi_2_valor : 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>KPI 3:</strong> ${c.kpi_3_tipo || c.kpi_3 || 'N/A'} — ${c.kpi_3_valor != null ? c.kpi_3_valor : 'N/A'}</p>
      ${c.metas_cliente ? `<div style="margin-top: 6px; font-size: 14px;"><strong>Metas do Cliente (texto):</strong><br>${render(c.metas_cliente)}</div>` : ''}

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">9. Produto e Serviço</h2>
      <div style="margin-top: 8px; font-size: 14px;"><strong>O que vende:</strong><br>${render(c.vende)}</div>
      <div style="margin-top: 8px; font-size: 14px;"><strong>Diferenciais:</strong><br>${render(c.diferenciais)}</div>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">10. Público-Alvo</h2>
      <div style="margin-top: 8px; font-size: 14px;"><strong>ICP:</strong><br>${render(c.icp)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Persona:</strong><br>${render(c.persona)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Dores:</strong><br>${render(c.dores)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Desejos:</strong><br>${render(c.desejos)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Descrição do Público:</strong><br>${render(c.publico_alvo)}</div>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">11. Cenário e Concorrência (SWOT)</h2>
      <div style="margin-top: 8px; font-size: 14px;"><strong>Forças:</strong><br>${render(c.forcas)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Fraquezas:</strong><br>${render(c.fraquezas)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Oportunidades:</strong><br>${render(c.oportunidades)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Ameaças:</strong><br>${render(c.ameacas)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Principais Concorrentes:</strong><br>${render(c.principais_concorrentes)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Resumo do Cenário:</strong><br>${render(c.swot_cenario)}</div>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">12. Plano de Mídia</h2>
      <div style="margin-top: 8px; font-size: 14px;"><strong>Verba de Mídia:</strong><br>${render(c.verba_midia)}</div>
      <p style="margin-top: 6px; font-size: 14px;"><strong>Investimento Google Ads:</strong> ${formatCurrency(c.investimento_google_ads)}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Investimento Meta Ads:</strong> ${formatCurrency(c.investimento_meta_ads)}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>ID Google Ads:</strong> ${c.id_google_ads || 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>CA Meta Ads:</strong> ${c.ca_meta_ads || 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Ekyte Workspace:</strong> ${c.ekyte_workspace_id || 'N/A'} ${c.ekyte_workspace_number ? `(#${c.ekyte_workspace_number})` : ''}</p>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Boas Práticas de Tráfego:</strong><br>${render(c.boas_praticas_trafego)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Manual de Boas Práticas:</strong><br>${render(c.manual_boas_praticas)}</div>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">13. Identidade Visual</h2>
      <p style="margin-top: 8px; font-size: 14px;">
        <strong>Logo (Drive):</strong> ${c.logo_drive_url ? `<a href="${c.logo_drive_url}" style="color:#E50914 !important;">${c.logo_drive_url}</a>` : 'N/A'}
      </p>
      <p style="margin-top: 4px; font-size: 14px;">
        <strong>Cor Principal:</strong> ${c.cor_principal || 'N/A'} ${c.cor_principal ? `<span style="display:inline-block; width:16px; height:16px; background:${c.cor_principal?.startsWith('#') ? c.cor_principal : 'rgb(' + c.cor_principal + ')'}; border:1px solid #ccc; vertical-align:middle; margin-left:4px;"></span>` : ''} | 
        <strong>Cor Secundária:</strong> ${c.cor_secundaria || 'N/A'} ${c.cor_secundaria ? `<span style="display:inline-block; width:16px; height:16px; background:${c.cor_secundaria?.startsWith('#') ? c.cor_secundaria : 'rgb(' + c.cor_secundaria + ')'}; border:1px solid #ccc; vertical-align:middle; margin-left:4px;"></span>` : ''} | 
        <strong>Cor de Apoio:</strong> ${c.cor_apoio || 'N/A'} ${c.cor_apoio ? `<span style="display:inline-block; width:16px; height:16px; background:${c.cor_apoio?.startsWith('#') ? c.cor_apoio : 'rgb(' + c.cor_apoio + ')'}; border:1px solid #ccc; vertical-align:middle; margin-left:4px;"></span>` : ''}
      </p>
      <p style="margin-top: 4px; font-size: 14px;">
        <strong>Tipografia Principal:</strong> ${c.tipografia_principal || 'N/A'} | 
        <strong>Tipografia Secundária:</strong> ${c.tipografia_secundaria || 'N/A'}
      </p>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Tom de Voz:</strong><br>${render(c.tom_de_voz)}</div>
      <p style="margin-top: 4px; font-size: 14px;">
        <strong>Estilos:</strong> ${(c.estilos || []).join(', ') || 'N/A'}
      </p>
      <div style="margin-top: 6px; font-size: 14px;"><strong>Boas Práticas:</strong><br>${render(c.boas_praticas_identidade)}</div>
      <div style="margin-top: 6px; font-size: 14px;"><strong>O que Evitar:</strong><br>${render(c.o_que_evitar)}</div>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">14. Saúde do Cliente</h2>
      <p style="margin-top: 8px; font-size: 14px;"><strong>Flag de Saúde:</strong> ${c.flag_saude || 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Pilar Relacionamento:</strong> ${c.pilar_relacionamento ?? 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Pilar Vendas:</strong> ${c.pilar_vendas ?? 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Pilar Entregas (Prazo):</strong> ${c.pilar_entregas_prazo ?? 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Pilar Entregas (Qualidade):</strong> ${c.pilar_entregas_qualidade ?? 'N/A'}</p>
      <p style="margin-top: 4px; font-size: 14px;"><strong>Nota Final:</strong> ${c.nota_final ?? 'N/A'}</p>

      <h2 style="color: #E50914 !important; margin-top: 18px; border-bottom: 1px solid #999; padding-bottom: 6px; font-size: 18px; font-weight: bold;">15. Informações Gerais</h2>
      <div style="margin-top: 8px; font-size: 14px;">${render(c.info_gerais)}</div>
    </div>
  `;
};

