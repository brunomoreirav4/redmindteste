import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Save, Loader2, FileText, Copy, Calendar, MessageSquare, Download, Clipboard, ArrowLeft, Upload, X, UserCheck, Settings, Target, BarChart3, Package, Users, Compass, Megaphone, Palette, Image, Key, Link2, Video } from "lucide-react";
import { useClientLead } from "@/hooks/useClientLead";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { UpdateClientData } from "@/types/client";
import type { ServiceType } from "@/types/sale";
import { useUpdateClient, useDeleteClient, useCreateClientLink, useDeleteClientLink, useGetTranscriptions, useCreateTranscription, useUpdateTranscription, useDeleteTranscription } from "@/hooks/useClients";
import { useUsers } from "@/hooks/useUsers";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { ClientAccessManager } from "@/components/ClientAccessManager";
import { ClientNodeTree } from "@/components/ClientNodeTree";
import { useClientNodes } from "@/hooks/useClientNodes";

import { RichTextEditor } from "@/components/RichTextEditor";
import { exportClientToPDF } from "@/utils/pdfExport";
import { ClientAIChat } from "@/components/ClientAIChat";
import { useProcessTranscription } from "@/hooks/useProcessTranscription";
import { ClientCreativesSection } from "@/components/ClientCreativesSection";
import { ClientSectionCard } from "@/components/ClientSectionCard";
import jsPDF from 'jspdf';

interface LinkField {
  id?: string;
  name: string;
  url: string;
  isNew?: boolean;
}

const serviceTypes: ServiceType[] = [
  'Estruturação Estratégica',
  'Estruturação Comercial', 
  'Meta ads',
  'Google ads',
  'CRM',
  'Social Media',
  'Criativos',
  'Assessoria de Growth',
  'Landing Page',
  'Ecommerce',
  'Site Institucional'
];

type SectionKey = 'status' | 'alinhamento' | 'metas-kpis' | 'produto' | 'publico' | 'cenario' | 'midia' | 'identidade-visual' | 'criativos-vencedores' | 'access' | 'links' | 'transcricoes';

export default function ClientDetails() {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState<any>(null);
  const [formData, setFormData] = useState<UpdateClientData>({});
  const [links, setLinks] = useState<LinkField[]>([]);
  const [contractedServices, setContractedServices] = useState<ServiceType[]>([]);
  const [workspaces, setWorkspaces] = useState<{id: string, nome: string}[]>([]);
  const [selectedTranscription, setSelectedTranscription] = useState<string | null>(null);
  const [isEditingTranscription, setIsEditingTranscription] = useState(false);
  const [editTranscriptionForm, setEditTranscriptionForm] = useState({
    title: "",
    meeting_date: "",
    transcript_text: "",
    recording_url: ""
  });
  const [isAddTranscriptionOpen, setIsAddTranscriptionOpen] = useState(false);
  const [transcriptionForm, setTranscriptionForm] = useState({
    title: "",
    meeting_date: "",
    transcript_text: "",
    recording_url: ""
  });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionKey | null>(null);
  const [canDeleteClient, setCanDeleteClient] = useState(false);
  
  const updateClientMutation = useUpdateClient();
  const deleteClientMutation = useDeleteClient();
  const { data: users = [] } = useUsers();
  const createLinkMutation = useCreateClientLink();
  const deleteLinkMutation = useDeleteClientLink();
  const { data: transcriptions = [], isLoading: loadingTranscriptions } = useGetTranscriptions(clientId || '');
  const createTranscription = useCreateTranscription();
  const updateTranscription = useUpdateTranscription();
  const deleteTranscription = useDeleteTranscription();
  const processTranscription = useProcessTranscription();
  const { data: clientNodes = [], isLoading: loadingNodes } = useClientNodes(clientId || '');
  const { data: originLead } = useClientLead(clientId || '');

  const handleDeleteClient = async () => {
    if (!clientId) return;
    try {
      await deleteClientMutation.mutateAsync(clientId);
      toast.success("Cliente excluído com sucesso!");
      navigate('/clients');
    } catch (error) {
      toast.error("Erro ao excluir cliente");
    }
  };

  // Fetch client data
  const fetchClient = async () => {
    if (!clientId) return;
    
    const { data, error } = await (supabase as any)
      .from('clients')
      .select('*, links:client_links(*)')
      .eq('id', clientId)
      .maybeSingle();
    
    if (error) {
      toast.error("Erro ao carregar cliente");
      navigate('/clients');
      return;
    }
    
    setClient(data);
  };

  useEffect(() => {
    let isMounted = true;

    const checkDeletePermission = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      const userId = session?.user?.id;

      if (!isMounted || !userId) {
        setCanDeleteClient(false);
        return;
      }

      const { data, error } = await (supabase as any).rpc('has_role', {
        _user_id: userId,
        _role: 'admin',
      });

      if (!isMounted) return;

      if (error) {
        console.error('[ClientDetails] Erro ao validar permissão de exclusão:', error);
        setCanDeleteClient(false);
        return;
      }

      setCanDeleteClient(Boolean(data));
    };

    checkDeletePermission();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      checkDeletePermission();
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    fetchClient();
    window.scrollTo(0, 0);
  }, [clientId, navigate]);

  // Carrega a transcrição selecionada no formulário de edição
  useEffect(() => {
    if (!selectedTranscription) return;
    const t = transcriptions.find(t => t.id === selectedTranscription);
    if (t) {
      setEditTranscriptionForm({
        title: t.title,
        meeting_date: (t.meeting_date || '').slice(0, 10),
        transcript_text: t.transcript_text,
        recording_url: (t as any).recording_url || "",
      });
      setIsEditingTranscription(false);
    }
  }, [selectedTranscription, transcriptions]);

  useEffect(() => {
    if (client) {
      setFormData({
        name: client.name,
        type: client.type,
        status: client.status,
        manager: client.manager || '',
        logo_url: client.logo_url || '',
        metas: client.metas || '',
        vende: client.vende || '',
        diferenciais: client.diferenciais || '',
        info_gerais: client.info_gerais || '',
        resultados_esperados: client.resultados_esperados || '',
        swot_cenario: client.swot_cenario || '',
        publico_alvo: client.publico_alvo || '',
        verba_midia: client.verba_midia || '',
        boas_praticas_trafego: client.boas_praticas_trafego || '',
        manual_boas_praticas: client.manual_boas_praticas || '',
        fee_value: client.fee_value || 0,
        escopo_value: client.escopo_value || 0,
        observacoes_precificacao: client.observacoes_precificacao || '',
        client_start_date: client.client_start_date || '',
        client_end_date: client.client_end_date || '',
        ca_meta_ads: client.ca_meta_ads || 0,
        investimento_google_ads: client.investimento_google_ads || 0,
        investimento_meta_ads: client.investimento_meta_ads || 0,
        id_google_ads: client.id_google_ads || '',
        traffic_manager_id: client.traffic_manager_id || '',
        traffic_manager_name: client.traffic_manager_name || '',
        traffic_manager_email: client.traffic_manager_email || '',
        login_email: client.login_email || '',
        stakeholder_name: client.stakeholder_name || '',
        stakeholder_phone: client.stakeholder_phone || '',
        cnpj: client.cnpj || '',
        company_address: client.company_address || '',
        icp: client.icp || '',
        dores: client.dores || '',
        desejos: client.desejos || '',
        persona: client.persona || '',
        forcas: client.forcas || '',
        fraquezas: client.fraquezas || '',
        oportunidades: client.oportunidades || '',
        ameacas: client.ameacas || '',
        principais_concorrentes: client.principais_concorrentes || '',
        logo_drive_url: client.logo_drive_url || '',
        cor_principal: client.cor_principal || '',
        cor_secundaria: client.cor_secundaria || '',
        cor_apoio: client.cor_apoio || '',
        tipografia_principal: client.tipografia_principal || '',
        tipografia_secundaria: client.tipografia_secundaria || '',
        tom_de_voz: client.tom_de_voz || '',
        estilos: client.estilos || [],
        boas_praticas_identidade: client.boas_praticas_identidade || '',
        o_que_evitar: client.o_que_evitar || '',
        metas_cliente: client.metas_cliente || '',
        objetivo_smart: client.objetivo_smart || '',
        kpi_1: client.kpi_1 || '',
        kpi_2: client.kpi_2 || '',
        kpi_3: client.kpi_3 || '',
        meta_tipo: client.meta_tipo || '',
        meta_valor: client.meta_valor || '',
        objetivo_smart_tipo: client.objetivo_smart_tipo || '',
        objetivo_smart_valor: client.objetivo_smart_valor || '',
        kpi_1_tipo: client.kpi_1_tipo || '',
        kpi_1_valor: client.kpi_1_valor || '',
        kpi_2_tipo: client.kpi_2_tipo || '',
        kpi_2_valor: client.kpi_2_valor || '',
        kpi_3_tipo: client.kpi_3_tipo || '',
        kpi_3_valor: client.kpi_3_valor || '',
      });
      
      const clientLinks = client.links?.map((link: any) => ({
        id: link.id,
        name: link.name,
        url: link.url
      })) || [];
      
      const defaultLinks = [
        { name: 'Google Drive', url: '' },
        { name: 'Instagram', url: '' },
        { name: 'LP/ Site', url: '' }
      ];
      
      const existingLinkNames = clientLinks.map((l: LinkField) => l.name);
      const missingDefaultLinks = defaultLinks.filter(
        dl => !existingLinkNames.includes(dl.name)
      );
      
      const allLinks = [...clientLinks, ...missingDefaultLinks.map(dl => ({ ...dl, isNew: true }))];
      
      setLinks(allLinks);
      
      setContractedServices((client.modulos_contratados || []) as ServiceType[]);
    }
  }, [client]);

  const handleInputChange = (field: keyof UpdateClientData, value: string | number | boolean | string[] | null) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleServiceToggle = (service: ServiceType, checked: boolean) => {
    setContractedServices(prev => 
      checked 
        ? [...prev, service]
        : prev.filter(s => s !== service)
    );
  };

  const addLinkField = () => {
    setLinks([...links, { name: '', url: '', isNew: true }]);
  };

  const updateLink = (index: number, field: 'name' | 'url', value: string) => {
    const newLinks = [...links];
    newLinks[index] = { ...newLinks[index], [field]: value };
    setLinks(newLinks);
  };

  const removeLink = (index: number) => {
    const linkToRemove = links[index];
    if (linkToRemove.id) {
      deleteLinkMutation.mutate(linkToRemove.id);
    }
    setLinks(links.filter((_, i) => i !== index));
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !client) return;

    if (!file.type.startsWith('image/')) {
      toast.error("Por favor, selecione um arquivo de imagem");
      return;
    }

    setUploadingLogo(true);

    try {
      if (formData.logo_url) {
        const oldPath = formData.logo_url.split('/').pop();
        if (oldPath) {
          await supabase.storage
            .from('client-logos')
            .remove([`${client.id}/${oldPath}`]);
        }
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${client.id}/${fileName}`;

      const { error: uploadError, data } = await supabase.storage
        .from('client-logos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('client-logos')
        .getPublicUrl(filePath);

      handleInputChange('logo_url', publicUrl);

      toast.success("Logo enviada com sucesso!");
    } catch (error) {
      console.error('Erro ao fazer upload:', error);
      toast.error("Erro ao enviar logo");
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!client || !formData.logo_url) return;

    try {
      const filePath = formData.logo_url.split('/').pop();
      if (filePath) {
        await supabase.storage
          .from('client-logos')
          .remove([`${client.id}/${filePath}`]);
      }

      handleInputChange('logo_url', '');
      toast.success("Logo removida com sucesso!");
    } catch (error) {
      console.error('Erro ao remover logo:', error);
      toast.error("Erro ao remover logo");
    }
  };

  const handleSave = async () => {
    if (!client) return;

    try {
      console.log("Dados do formulário:", formData);

      const allowedKeys = [
        'name','type','status','manager','logo_url','metas','vende','diferenciais','info_gerais',
        'resultados_esperados','swot_cenario','publico_alvo','verba_midia','boas_praticas_trafego',
        'manual_boas_praticas','modulos_contratados','fee_value','escopo_value',
        'observacoes_precificacao','client_start_date','client_end_date','stakeholder_name',
        'stakeholder_phone','icp','dores','desejos','persona','forcas','fraquezas','oportunidades',
        'ameacas','principais_concorrentes','login_email','cnpj','company_address',
        'ca_meta_ads','investimento_google_ads','investimento_meta_ads','id_google_ads',
        'traffic_manager_id','traffic_manager_name','traffic_manager_email',
        'logo_drive_url','cor_principal','cor_secundaria','cor_apoio',
        'tipografia_principal','tipografia_secundaria','tom_de_voz','estilos',
        'boas_praticas_identidade','o_que_evitar',
        'metas_cliente','objetivo_smart','kpi_1','kpi_2','kpi_3',
        'meta_tipo','meta_valor','objetivo_smart_tipo','objetivo_smart_valor',
        'kpi_1_tipo','kpi_1_valor','kpi_2_tipo','kpi_2_valor','kpi_3_tipo','kpi_3_valor'
      ] as const;

      const restForm: any = formData || {};
      const sanitized: any = {};
      for (const k of allowedKeys) {
        let v = restForm?.[k];
        if (v === '') v = null;
        if (k === 'fee_value' || k === 'escopo_value' || k === 'ca_meta_ads' ||
            k === 'investimento_google_ads' || k === 'investimento_meta_ads') {
          if (v === '' || v === undefined || v === null) v = null;
          else {
            const num = Number(v);
            v = isNaN(num) ? null : num;
          }
        }
        sanitized[k] = v;
      }

      const buildUpdateData = (base: any): UpdateClientData => ({
        ...base,
        client_start_date: base.client_start_date || null,
        client_end_date: base.client_end_date || null,
        modulos_contratados: contractedServices,
      });

      let attemptSanitized: any = { ...sanitized };
      let lastMissingColumn: string | null = null;

      for (let attempt = 1; attempt <= 5; attempt++) {
        const updateData = buildUpdateData(attemptSanitized);
        console.log(`Tentativa ${attempt} - Dados para atualização:`, updateData);

        try {
          await updateClientMutation.mutateAsync({
            id: client.id,
            data: updateData,
          });
          lastMissingColumn = null;
          break;
        } catch (err: any) {
          const msg = String(err?.message || err?.error_description || '');
          const code = err?.code;

          const match = msg.match(/Could not find the '([^']+)' column/i);
          const missing = match?.[1];

          if (code === 'PGRST204' && missing) {
            lastMissingColumn = missing;
            delete attemptSanitized[missing];
            continue;
          }

          throw err;
        }
      }

      if (lastMissingColumn) {
        toast.error(`Seu banco ainda não reconhece a coluna "${lastMissingColumn}". Verifique se o SQL foi executado no banco correto e rode: NOTIFY pgrst, 'reload schema';`);
        return;
      }

      for (const link of links.filter(l => l.isNew && l.name && l.url)) {
        await createLinkMutation.mutateAsync({
          client_id: client.id,
          name: link.name.trim(),
          url: link.url.trim()
        });
      }

      await fetchClient();

      toast.success("Cliente atualizado com sucesso!");
    } catch (error) {
      console.error("Erro detalhado ao salvar:", error);
      toast.error("Erro ao salvar cliente");
    }
  };

  const isLoading = updateClientMutation.isPending || 
                   createLinkMutation.isPending || 
                   deleteLinkMutation.isPending;

  const handleSaveAndClose = async () => {
    await handleSave();
    setActiveSection(null);
  };

  const SaveModalFooter = () => (
    <div className="flex justify-end gap-2 pt-4 border-t mt-4">
      <Button variant="outline" onClick={() => setActiveSection(null)} disabled={isLoading}>
        Cancelar
      </Button>
      <Button onClick={handleSaveAndClose} disabled={isLoading} className="gap-2">
        {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Salvar
      </Button>
    </div>
  );

  const handleCreateTranscription = async () => {
    if (!client || !transcriptionForm.title || !transcriptionForm.meeting_date) {
      toast.error("Preencha título e data da reunião");
      return;
    }

    try {
      const insertData: any = {
        client_id: client.id,
        title: transcriptionForm.title,
        meeting_date: transcriptionForm.meeting_date,
        transcript_text: transcriptionForm.transcript_text || "",
      };
      if (transcriptionForm.recording_url) {
        insertData.recording_url = transcriptionForm.recording_url;
      }

      const result = await createTranscription.mutateAsync(insertData);

      setTranscriptionForm({ title: "", meeting_date: "", transcript_text: "", recording_url: "" });
      setIsAddTranscriptionOpen(false);
      toast.success("Reunião adicionada com sucesso!");

      if (transcriptionForm.transcript_text) {
        processTranscription.mutate(result.id);
      }
    } catch (error) {
      toast.error("Erro ao adicionar reunião");
    }
  };

  const handleCopyTranscription = (transcriptionId: string) => {
    const transcription = transcriptions.find(t => t.id === transcriptionId);
    if (transcription) {
      navigator.clipboard.writeText(transcription.transcript_text);
      toast.success("Transcrição copiada!");
    }
  };

  const handleExportTranscriptionPDF = (transcriptionId: string) => {
    const transcription = transcriptions.find(t => t.id === transcriptionId);
    if (!transcription) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const maxWidth = pageWidth - (margin * 2);
    
    doc.setFontSize(16);
    doc.text(transcription.title, margin, 20);
    
    doc.setFontSize(10);
    doc.text(`Data: ${new Date(transcription.meeting_date).toLocaleDateString('pt-BR')}`, margin, 30);
    
    const lines = doc.splitTextToSize(transcription.transcript_text, maxWidth);
    doc.setFontSize(12);
    doc.text(lines, margin, 40);
    
    doc.save(`transcricao-${transcription.title.replace(/\s+/g, '-')}.pdf`);
    toast.success("PDF exportado com sucesso!");
  };

  const handleUpdateTranscription = async () => {
    if (!selectedTranscription) return;
    const current = transcriptions.find(t => t.id === selectedTranscription);
    if (!current) return;
    try {
      await updateTranscription.mutateAsync({
        id: selectedTranscription,
        client_id: current.client_id,
        data: {
          title: editTranscriptionForm.title,
          meeting_date: editTranscriptionForm.meeting_date,
          transcript_text: editTranscriptionForm.transcript_text,
          recording_url: editTranscriptionForm.recording_url || null,
        } as any,
      });
      toast.success("Transcrição atualizada!");
      setIsEditingTranscription(false);
    } catch (error) {
      toast.error("Erro ao atualizar transcrição");
    }
  };

  const handleDeleteTranscription = async () => {
    if (!selectedTranscription) return;
    const current = transcriptions.find(t => t.id === selectedTranscription);
    if (!current) return;
    const confirmed = window.confirm("Tem certeza que deseja excluir esta transcrição?");
    if (!confirmed) return;
    try {
      await deleteTranscription.mutateAsync({ id: selectedTranscription, client_id: current.client_id });
      toast.success("Transcrição excluída!");
      setSelectedTranscription(null);
    } catch (error) {
      toast.error("Erro ao excluir transcrição");
    }
  };

  const handleCopyAllTranscriptions = () => {
    const allText = transcriptions
      .map(t => `${t.title}\nData: ${new Date(t.meeting_date).toLocaleDateString('pt-BR')}\n\n${t.transcript_text}`)
      .join('\n\n---\n\n');
    
    navigator.clipboard.writeText(allText);
    toast.success("Todas as transcrições copiadas!");
  };

  const handleExportAllTranscriptionsPDF = () => {
    if (!client || transcriptions.length === 0) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - (margin * 2);
    let yPosition = 20;

    doc.setFontSize(18);
    doc.text(`Transcrições - ${client.name}`, margin, yPosition);
    yPosition += 15;

    transcriptions.forEach((transcription, index) => {
      if (yPosition > pageHeight - 40) {
        doc.addPage();
        yPosition = 20;
      }

      doc.setFontSize(14);
      doc.text(transcription.title, margin, yPosition);
      yPosition += 8;

      doc.setFontSize(10);
      doc.text(`Data: ${new Date(transcription.meeting_date).toLocaleDateString('pt-BR')}`, margin, yPosition);
      yPosition += 10;

      doc.setFontSize(12);
      const lines = doc.splitTextToSize(transcription.transcript_text, maxWidth);
      
      lines.forEach((line: string) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(line, margin, yPosition);
        yPosition += 7;
      });

      if (index < transcriptions.length - 1) {
        yPosition += 10;
        doc.setLineWidth(0.5);
        doc.line(margin, yPosition, pageWidth - margin, yPosition);
        yPosition += 10;
      }
    });

    doc.save(`transcricoes-${client.name.replace(/\s+/g, '-')}.pdf`);
    toast.success("PDF com todas as transcrições exportado!");
  };

  if (!client) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const sectionCards: { key: SectionKey; icon: any; title: string; subtitle: string }[] = [
    { key: 'status', icon: Settings, title: 'Informações Gerais', subtitle: 'Status, logo, contatos e dados gerais' },
    { key: 'alinhamento', icon: Target, title: 'Alinhamento e Expectativa', subtitle: 'Metas, ROI e módulos contratados' },
    { key: 'metas-kpis', icon: BarChart3, title: 'Metas e KPIs', subtitle: 'Meta, SMART e KPIs do projeto' },
    { key: 'produto', icon: Package, title: 'Produto e Serviço', subtitle: 'O que vende e diferenciais' },
    { key: 'publico', icon: Users, title: 'Público Alvo', subtitle: 'ICP, dores, desejos e persona' },
    { key: 'cenario', icon: Compass, title: 'Cenário e SWOT', subtitle: 'Forças, fraquezas e concorrência' },
    { key: 'midia', icon: Megaphone, title: 'Plano de Mídia', subtitle: 'Verba, investimentos e boas práticas' },
    { key: 'identidade-visual', icon: Palette, title: 'Identidade Visual', subtitle: 'Logos, cores e tipografia' },
    { key: 'criativos-vencedores', icon: Image, title: 'Criativos Vencedores', subtitle: 'Melhores peças criativas' },
    { key: 'access', icon: Key, title: 'Acessos', subtitle: 'Login e portal do cliente' },
    { key: 'links', icon: Link2, title: 'Links Úteis', subtitle: 'Drive, redes sociais e sites' },
    { key: 'transcricoes', icon: FileText, title: 'Histórico de Reunião', subtitle: 'Gravações e transcrições' },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/clients')}
              className="gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Voltar
            </Button>
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-3xl font-bold text-primary">
                  {client.name} ({client.type})
                </h1>
                <p className="text-muted-foreground">
                  Gerencie as informações e configurações do cliente
                </p>
              </div>
              {originLead && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/leads/${originLead.id}`)}
                        className="gap-2 border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground"
                      >
                        <UserCheck className="h-4 w-4" />
                        Ver Lead
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Lead de origem: {originLead.empresa || originLead.nome}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
          <div className="flex gap-2 items-center">
            <ClientAIChat clientId={clientId || ''} clientName={client.name} />
            <Button
              variant="outline"
              onClick={async () => {
                if (client) {
                  const currentData = {
                    ...client,
                    status: formData.status ?? client.status,
                    type: formData.type ?? client.type,
                    manager: formData.manager ?? client.manager,
                    logo_url: formData.logo_url ?? client.logo_url,
                    metas: formData.metas ?? client.metas,
                    vende: formData.vende ?? client.vende,
                    diferenciais: formData.diferenciais ?? client.diferenciais,
                    info_gerais: formData.info_gerais ?? client.info_gerais,
                    resultados_esperados: formData.resultados_esperados ?? client.resultados_esperados,
                    swot_cenario: formData.swot_cenario ?? client.swot_cenario,
                    publico_alvo: formData.publico_alvo ?? client.publico_alvo,
                    verba_midia: formData.verba_midia ?? client.verba_midia,
                    manual_boas_praticas: formData.manual_boas_praticas ?? client.manual_boas_praticas,
                    fee_value: formData.fee_value ?? client.fee_value,
                    escopo_value: formData.escopo_value ?? client.escopo_value,
                    icp: formData.icp ?? client.icp,
                    dores: formData.dores ?? client.dores,
                    desejos: formData.desejos ?? client.desejos,
                    persona: formData.persona ?? client.persona,
                    forcas: formData.forcas ?? client.forcas,
                    fraquezas: formData.fraquezas ?? client.fraquezas,
                    oportunidades: formData.oportunidades ?? client.oportunidades,
                    ameacas: formData.ameacas ?? client.ameacas,
                    links: links.map(l => ({ name: l.name, url: l.url })),
                  } as any;

                  await exportClientToPDF(currentData);
                  toast.success("PDF exportado com sucesso!");
                }
              }}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              Baixar Informações
            </Button>
            {canDeleteClient && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="gap-2 text-destructive border-destructive/50 hover:bg-destructive/10">
                    <Trash2 className="h-4 w-4" />
                    Excluir
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir cliente</AlertDialogTitle>
                    <AlertDialogDescription>
                      Tem certeza que deseja excluir <strong>{client?.name}</strong>? Esta ação não pode ser desfeita e todos os dados relacionados serão removidos.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDeleteClient}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deleteClientMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                      Excluir
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <Button
              variant="outline"
              onClick={() => navigate('/clients')}
              disabled={isLoading}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={isLoading}
              className="gap-2"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Salvar Alterações
            </Button>
          </div>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {sectionCards.map((section) => (
            <ClientSectionCard
              key={section.key}
              icon={section.icon}
              title={section.title}
              subtitle={section.subtitle}
              onClick={() => setActiveSection(section.key)}
            />
          ))}
        </div>

        {/* ====== SECTION MODALS ====== */}

        {/* Informações Gerais e Status */}
        <Dialog open={activeSection === 'status'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Informações Gerais e Status
              </DialogTitle>
              <DialogDescription>Status, logo, contatos e dados gerais do cliente</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              {/* Tipo e Status */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="client-type">Tipo de Cliente</Label>
                  <Select
                    value={formData.type}
                    onValueChange={(value) => handleInputChange('type', value)}
                  >
                    <SelectTrigger id="client-type">
                      <SelectValue placeholder="Selecionar tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Saber">Saber</SelectItem>
                      <SelectItem value="Ter">Ter</SelectItem>
                      <SelectItem value="Executar">Executar</SelectItem>
                      <SelectItem value="Potencializar">Potencializar</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="status-toggle">Status:</Label>
                  <div className="flex items-center space-x-2">
                    <span className={formData.status === 'Ativo' ? 'text-green-500' : 'text-red-500'}>
                      {formData.status}
                    </span>
                    <Switch
                      id="status-toggle"
                      checked={formData.status === 'Ativo'}
                      onCheckedChange={(checked) =>
                        handleInputChange('status', checked ? 'Ativo' : 'Inativo')
                      }
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Logo */}
              <div>
                <Label htmlFor="logo-upload">Logo do Cliente</Label>
                <div className="space-y-3">
                  {formData.logo_url && (
                    <div className="relative inline-block">
                      <img
                        src={formData.logo_url}
                        alt="Logo do cliente"
                        className="h-24 w-auto object-contain border rounded-md p-2"
                      />
                      <Button
                        variant="destructive"
                        size="icon"
                        className="absolute -top-2 -right-2 h-6 w-6"
                        onClick={handleRemoveLogo}
                        type="button"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Input
                      id="logo-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      disabled={uploadingLogo}
                      className="cursor-pointer"
                    />
                    {uploadingLogo && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Formatos aceitos: PNG, JPG, WEBP
                  </p>
                </div>
              </div>

              <Separator />

              {/* Stakeholder */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="stakeholder-name">Nome do Stakeholder</Label>
                  <Input
                    id="stakeholder-name"
                    value={formData.stakeholder_name || ''}
                    onChange={(e) => handleInputChange('stakeholder_name', e.target.value)}
                    placeholder="Nome do principal stakeholder"
                  />
                </div>
                <div>
                  <Label htmlFor="stakeholder-phone">Telefone do Stakeholder</Label>
                  <Input
                    id="stakeholder-phone"
                    value={formData.stakeholder_phone || ''}
                    onChange={(e) => handleInputChange('stakeholder_phone', e.target.value)}
                    placeholder="(00) 00000-0000"
                  />
                </div>
              </div>

              <Separator />

              {/* CNPJ e Endereço */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cnpj">CNPJ</Label>
                  <Input
                    id="cnpj"
                    value={formData.cnpj || ''}
                    onChange={(e) => handleInputChange('cnpj', e.target.value)}
                    placeholder="00.000.000/0000-00"
                  />
                </div>
                <div>
                  <Label htmlFor="company-address">Endereço</Label>
                  <Input
                    id="company-address"
                    value={formData.company_address || ''}
                    onChange={(e) => handleInputChange('company_address', e.target.value)}
                    placeholder="Endereço completo"
                  />
                </div>
              </div>

              <Separator />

              {/* Datas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="client-start-date">Data de Início</Label>
                  <Input
                    id="client-start-date"
                    type="date"
                    value={formData.client_start_date || ''}
                    onChange={(e) => handleInputChange('client_start_date', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="client-end-date">Data de Término</Label>
                  <Input
                    id="client-end-date"
                    type="date"
                    value={formData.client_end_date || ''}
                    onChange={(e) => handleInputChange('client_end_date', e.target.value)}
                  />
                </div>
              </div>

              <Separator />

              {/* Precificação */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="fee-value">Fee Mensal (R$)</Label>
                  <Input
                    id="fee-value"
                    type="number"
                    value={formData.fee_value || ''}
                    onChange={(e) => handleInputChange('fee_value', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="escopo-value">Escopo Fechado (R$)</Label>
                  <Input
                    id="escopo-value"
                    type="number"
                    value={formData.escopo_value || ''}
                    onChange={(e) => handleInputChange('escopo_value', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="observacoes-precificacao">Observações sobre Precificação</Label>
                <Textarea
                  id="observacoes-precificacao"
                  value={formData.observacoes_precificacao || ''}
                  onChange={(e) => handleInputChange('observacoes_precificacao', e.target.value)}
                  className="min-h-[100px]"
                  placeholder="Adicione observações sobre a precificação, condições comerciais, descontos, etc..."
                />
              </div>

              <Separator />

              {/* Texto Rico */}
              <div>
                <Label htmlFor="info-gerais">Informações Gerais</Label>
                <RichTextEditor
                  content={formData.info_gerais}
                  onChange={(content) => handleInputChange('info_gerais', content)}
                  placeholder="Segmento, CNPJ, Stakeholders, etc."
                />
              </div>
              <div>
                <Label htmlFor="manual-boas-praticas">Manual de Boas Práticas</Label>
                <RichTextEditor
                  content={formData.manual_boas_praticas}
                  onChange={(content) => handleInputChange('manual_boas_praticas', content)}
                  placeholder="O que fazer e o que não fazer no projeto do cliente."
                />
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Alinhamento e Expectativa */}
        <Dialog open={activeSection === 'alinhamento'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Alinhamento e Expectativa
              </DialogTitle>
              <DialogDescription>Metas, ROI e módulos contratados</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="metas">Metas e Resultados Esperados</Label>
                <RichTextEditor
                  content={formData.metas}
                  onChange={(content) => handleInputChange('metas', content)}
                  placeholder="Principais objetivos e metas do cliente"
                />
              </div>
              <div>
                <Label htmlFor="resultados">Plano de ROI e Módulos Contratados</Label>
                <RichTextEditor
                  content={formData.resultados_esperados}
                  onChange={(content) => handleInputChange('resultados_esperados', content)}
                  placeholder="ROI esperado e módulos contratados"
                />
              </div>
              <div>
                <Label>Módulos Contratados</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
                  {serviceTypes.map(service => (
                    <div key={service} className="flex items-center space-x-2">
                      <Checkbox
                        id={service}
                        checked={contractedServices.includes(service)}
                        onCheckedChange={(checked) => handleServiceToggle(service, !!checked)}
                      />
                      <Label htmlFor={service} className="text-sm font-normal">
                        {service}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Metas e KPIs */}
        <Dialog open={activeSection === 'metas-kpis'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Metas e KPIs do Projeto
              </DialogTitle>
              <DialogDescription>Meta do cliente, objetivo SMART e KPIs</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 pt-2">
              {/* Meta do Cliente */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">Meta do Cliente</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="meta_tipo" className="text-xs text-muted-foreground">Tipo de Meta</Label>
                    <Select
                      value={formData.meta_tipo || ''}
                      onValueChange={(value) => handleInputChange('meta_tipo', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione o tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="CAC">CAC</SelectItem>
                        <SelectItem value="ROAS">ROAS</SelectItem>
                        <SelectItem value="Leads">Leads</SelectItem>
                        <SelectItem value="Faturamento">Faturamento</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="meta_valor" className="text-xs text-muted-foreground">Valor da Meta</Label>
                    <Input
                      id="meta_valor"
                      type="number"
                      value={formData.meta_valor || ''}
                      onChange={(e) => handleInputChange('meta_valor', e.target.value ? Number(e.target.value) : '')}
                      placeholder="Ex: 50000"
                    />
                  </div>
                </div>
              </div>

              {/* Objetivo SMART */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">Objetivo SMART</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="objetivo_smart_tipo" className="text-xs text-muted-foreground">Tipo</Label>
                    <Input
                      id="objetivo_smart_tipo"
                      value={formData.objetivo_smart_tipo || ''}
                      onChange={(e) => handleInputChange('objetivo_smart_tipo', e.target.value)}
                      placeholder="Ex: Faturamento mensal"
                    />
                  </div>
                  <div>
                    <Label htmlFor="objetivo_smart_valor" className="text-xs text-muted-foreground">Valor</Label>
                    <Input
                      id="objetivo_smart_valor"
                      type="number"
                      value={formData.objetivo_smart_valor || ''}
                      onChange={(e) => handleInputChange('objetivo_smart_valor', e.target.value ? Number(e.target.value) : '')}
                      placeholder="Ex: 100000"
                    />
                  </div>
                </div>
              </div>

              {/* KPIs */}
              <div>
                <Label className="text-sm font-semibold mb-2 block">KPIs do Projeto</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="kpi_1_tipo" className="text-xs text-muted-foreground">KPI 1 - Tipo</Label>
                    <Input
                      id="kpi_1_tipo"
                      value={formData.kpi_1_tipo || ''}
                      onChange={(e) => handleInputChange('kpi_1_tipo', e.target.value)}
                      placeholder="Ex: CPL"
                    />
                    <Label htmlFor="kpi_1_valor" className="text-xs text-muted-foreground">KPI 1 - Valor</Label>
                    <Input
                      id="kpi_1_valor"
                      type="number"
                      value={formData.kpi_1_valor || ''}
                      onChange={(e) => handleInputChange('kpi_1_valor', e.target.value ? Number(e.target.value) : '')}
                      placeholder="Ex: 25"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="kpi_2_tipo" className="text-xs text-muted-foreground">KPI 2 - Tipo</Label>
                    <Input
                      id="kpi_2_tipo"
                      value={formData.kpi_2_tipo || ''}
                      onChange={(e) => handleInputChange('kpi_2_tipo', e.target.value)}
                      placeholder="Ex: ROAS"
                    />
                    <Label htmlFor="kpi_2_valor" className="text-xs text-muted-foreground">KPI 2 - Valor</Label>
                    <Input
                      id="kpi_2_valor"
                      type="number"
                      value={formData.kpi_2_valor || ''}
                      onChange={(e) => handleInputChange('kpi_2_valor', e.target.value ? Number(e.target.value) : '')}
                      placeholder="Ex: 5"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="kpi_3_tipo" className="text-xs text-muted-foreground">KPI 3 - Tipo</Label>
                    <Input
                      id="kpi_3_tipo"
                      value={formData.kpi_3_tipo || ''}
                      onChange={(e) => handleInputChange('kpi_3_tipo', e.target.value)}
                      placeholder="Ex: Taxa de conversão"
                    />
                    <Label htmlFor="kpi_3_valor" className="text-xs text-muted-foreground">KPI 3 - Valor</Label>
                    <Input
                      id="kpi_3_valor"
                      type="number"
                      value={formData.kpi_3_valor || ''}
                      onChange={(e) => handleInputChange('kpi_3_valor', e.target.value ? Number(e.target.value) : '')}
                      placeholder="Ex: 3"
                    />
                  </div>
                </div>
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Produto e Serviço */}
        <Dialog open={activeSection === 'produto'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Produto e Serviço
              </DialogTitle>
              <DialogDescription>O que o cliente vende e diferenciais competitivos</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="vende">O que o cliente vende?</Label>
                <RichTextEditor
                  content={formData.vende}
                  onChange={(content) => handleInputChange('vende', content)}
                  placeholder="Descrição dos produtos/serviços"
                />
              </div>
              <div>
                <Label htmlFor="diferenciais">Diferenciais Competitivos</Label>
                <RichTextEditor
                  content={formData.diferenciais}
                  onChange={(content) => handleInputChange('diferenciais', content)}
                  placeholder="Principais diferenciais da empresa"
                />
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Público Alvo */}
        <Dialog open={activeSection === 'publico'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Público Alvo
              </DialogTitle>
              <DialogDescription>ICP, dores, desejos e persona</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="icp">ICP (Ideal Customer Profile)</Label>
                <RichTextEditor
                  content={formData.icp}
                  onChange={(content) => handleInputChange('icp', content)}
                  placeholder="Descreva o perfil do cliente ideal..."
                />
              </div>
              <div>
                <Label htmlFor="dores">Dores</Label>
                <RichTextEditor
                  content={formData.dores}
                  onChange={(content) => handleInputChange('dores', content)}
                  placeholder="Quais são as principais dores do público alvo..."
                />
              </div>
              <div>
                <Label htmlFor="desejos">Desejos</Label>
                <RichTextEditor
                  content={formData.desejos}
                  onChange={(content) => handleInputChange('desejos', content)}
                  placeholder="O que o público alvo deseja alcançar..."
                />
              </div>
              <div>
                <Label htmlFor="persona">Persona</Label>
                <RichTextEditor
                  content={formData.persona}
                  onChange={(content) => handleInputChange('persona', content)}
                  placeholder="Descrição detalhada da persona..."
                />
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Cenário e SWOT */}
        <Dialog open={activeSection === 'cenario'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Compass className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Cenário e Concorrência (SWOT)
              </DialogTitle>
              <DialogDescription>Análise de forças, fraquezas, oportunidades e ameaças</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div>
                <Label htmlFor="forcas">Forças (Strengths)</Label>
                <RichTextEditor
                  content={formData.forcas}
                  onChange={(content) => handleInputChange('forcas', content)}
                  placeholder="Pontos fortes do negócio..."
                />
              </div>
              <div>
                <Label htmlFor="fraquezas">Fraquezas (Weaknesses)</Label>
                <RichTextEditor
                  content={formData.fraquezas}
                  onChange={(content) => handleInputChange('fraquezas', content)}
                  placeholder="Pontos fracos que precisam ser melhorados..."
                />
              </div>
              <div>
                <Label htmlFor="oportunidades">Oportunidades (Opportunities)</Label>
                <RichTextEditor
                  content={formData.oportunidades}
                  onChange={(content) => handleInputChange('oportunidades', content)}
                  placeholder="Oportunidades de mercado e crescimento..."
                />
              </div>
              <div>
                <Label htmlFor="ameacas">Ameaças (Threats)</Label>
                <RichTextEditor
                  content={formData.ameacas}
                  onChange={(content) => handleInputChange('ameacas', content)}
                  placeholder="Ameaças e riscos externos..."
                />
              </div>
              <div>
                <Label htmlFor="principais_concorrentes">Principais Concorrentes</Label>
                <RichTextEditor
                  content={formData.principais_concorrentes}
                  onChange={(content) => handleInputChange('principais_concorrentes', content)}
                  placeholder="Liste os principais concorrentes e suas características..."
                />
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Plano de Mídia */}
        <Dialog open={activeSection === 'midia'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Megaphone className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Plano de Mídia
              </DialogTitle>
              <DialogDescription>Verba, investimentos e boas práticas de tráfego</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 pt-2">
              <div>
                <Label htmlFor="verba">Plano de Mídia</Label>
                <RichTextEditor
                  content={formData.verba_midia}
                  onChange={(content) => handleInputChange('verba_midia', content)}
                  placeholder="Verba atual, histórico de investimento, estratégias validadas"
                />
              </div>
              
              <Separator />
              
              <div>
                <Label htmlFor="boas-praticas">Boas Práticas do Tráfego</Label>
                <RichTextEditor
                  content={formData.boas_praticas_trafego || ''}
                  onChange={(content) => handleInputChange('boas_praticas_trafego', content)}
                  placeholder="Boas práticas de tráfego pago, diretrizes, estratégias recomendadas..."
                />
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="investimento-meta-ads">Investimento Meta Ads</Label>
                  <Input
                    id="investimento-meta-ads"
                    type="number"
                    value={formData.investimento_meta_ads || ''}
                    onChange={(e) => handleInputChange('investimento_meta_ads', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="ca-meta-ads">CA Meta Ads</Label>
                  <Input
                    id="ca-meta-ads"
                    type="number"
                    value={formData.ca_meta_ads || ''}
                    onChange={(e) => handleInputChange('ca_meta_ads', e.target.value)}
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="investimento-google-ads">Investimento Google Ads</Label>
                  <Input
                    id="investimento-google-ads"
                    type="number"
                    value={formData.investimento_google_ads || ''}
                    onChange={(e) => handleInputChange('investimento_google_ads', e.target.value)}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="id-google-ads">ID Google Ads</Label>
                  <Input
                    id="id-google-ads"
                    type="text"
                    value={formData.id_google_ads || ''}
                    onChange={(e) => handleInputChange('id_google_ads', e.target.value)}
                    placeholder="XXX-XXX-XXXX"
                  />
                </div>
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Identidade Visual */}
        <Dialog open={activeSection === 'identidade-visual'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Identidade Visual
              </DialogTitle>
              <DialogDescription>Logos, cores, tipografia e diretrizes visuais</DialogDescription>
            </DialogHeader>
            <div className="space-y-6 pt-2">
              {/* Logo / Pasta do Drive */}
              <div>
                <Label htmlFor="logo-drive-url">Logo (Pasta no Drive)</Label>
                <Input
                  id="logo-drive-url"
                  value={(formData as any).logo_drive_url || ''}
                  onChange={(e) => handleInputChange('logo_drive_url' as keyof UpdateClientData, e.target.value)}
                  placeholder="https://drive.google.com/..."
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Link para a pasta do Drive contendo os arquivos da logo
                </p>
              </div>

              <Separator />

              {/* Cores */}
              <div>
                <Label className="text-base font-semibold">Cores</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-2">
                  <div>
                    <Label htmlFor="cor-principal" className="text-sm">Cor Principal (RGB)</Label>
                    <div className="flex gap-2">
                      <Input
                        id="cor-principal"
                        value={(formData as any).cor_principal || ''}
                        onChange={(e) => handleInputChange('cor_principal' as keyof UpdateClientData, e.target.value)}
                        placeholder="Ex: #FF5733 ou 255,87,51"
                      />
                      {(formData as any).cor_principal && (
                        <div 
                          className="w-10 h-10 rounded border flex-shrink-0"
                          style={{ backgroundColor: (formData as any).cor_principal?.startsWith('#') ? (formData as any).cor_principal : `rgb(${(formData as any).cor_principal})` }}
                        />
                      )}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="cor-secundaria" className="text-sm">Cor Secundária (RGB)</Label>
                    <div className="flex gap-2">
                      <Input
                        id="cor-secundaria"
                        value={(formData as any).cor_secundaria || ''}
                        onChange={(e) => handleInputChange('cor_secundaria' as keyof UpdateClientData, e.target.value)}
                        placeholder="Ex: #33FF57 ou 51,255,87"
                      />
                      {(formData as any).cor_secundaria && (
                        <div 
                          className="w-10 h-10 rounded border flex-shrink-0"
                          style={{ backgroundColor: (formData as any).cor_secundaria?.startsWith('#') ? (formData as any).cor_secundaria : `rgb(${(formData as any).cor_secundaria})` }}
                        />
                      )}
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="cor-apoio" className="text-sm">Cor de Apoio (RGB)</Label>
                    <div className="flex gap-2">
                      <Input
                        id="cor-apoio"
                        value={(formData as any).cor_apoio || ''}
                        onChange={(e) => handleInputChange('cor_apoio' as keyof UpdateClientData, e.target.value)}
                        placeholder="Ex: #3357FF ou 51,87,255"
                      />
                      {(formData as any).cor_apoio && (
                        <div 
                          className="w-10 h-10 rounded border flex-shrink-0"
                          style={{ backgroundColor: (formData as any).cor_apoio?.startsWith('#') ? (formData as any).cor_apoio : `rgb(${(formData as any).cor_apoio})` }}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              {/* Tipografia */}
              <div>
                <Label className="text-base font-semibold">Tipografia</Label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                  <div>
                    <Label htmlFor="tipografia-principal" className="text-sm">Tipografia Principal</Label>
                    <Input
                      id="tipografia-principal"
                      value={(formData as any).tipografia_principal || ''}
                      onChange={(e) => handleInputChange('tipografia_principal' as keyof UpdateClientData, e.target.value)}
                      placeholder="Ex: Montserrat, Roboto, Open Sans..."
                    />
                  </div>
                  <div>
                    <Label htmlFor="tipografia-secundaria" className="text-sm">Tipografia Secundária</Label>
                    <Input
                      id="tipografia-secundaria"
                      value={(formData as any).tipografia_secundaria || ''}
                      onChange={(e) => handleInputChange('tipografia_secundaria' as keyof UpdateClientData, e.target.value)}
                      placeholder="Ex: Lato, Poppins, Nunito..."
                    />
                  </div>
                </div>
              </div>

              <Separator />

              {/* Tom de Voz */}
              <div>
                <Label htmlFor="tom-de-voz">Tom de Voz</Label>
                <Textarea
                  id="tom-de-voz"
                  value={(formData as any).tom_de_voz || ''}
                  onChange={(e) => handleInputChange('tom_de_voz' as keyof UpdateClientData, e.target.value)}
                  placeholder="Descreva o tom de voz da marca: formal, informal, amigável, técnico, etc."
                  className="min-h-[80px]"
                />
              </div>

              {/* Estilos */}
              <div>
                <Label className="text-base font-semibold">Estilos da Marca</Label>
                <p className="text-xs text-muted-foreground mb-2">Selecione os estilos que definem a identidade visual</p>
                <div className="flex flex-wrap gap-2">
                  {['Acolhedor', 'Moderno', 'Minimalista', 'Ousado', 'Elegante', 'Jovem', 'Clássico', 'Tecnológico', 'Natural', 'Sofisticado', 'Divertido', 'Profissional', 'Artístico', 'Sustentável'].map((estilo) => (
                    <Badge
                      key={estilo}
                      variant={((formData as any).estilos || []).includes(estilo) ? 'default' : 'outline'}
                      className="cursor-pointer hover:bg-primary/80 transition-colors"
                      onClick={() => {
                        const currentEstilos = (formData as any).estilos || [];
                        const newEstilos = currentEstilos.includes(estilo)
                          ? currentEstilos.filter((e: string) => e !== estilo)
                          : [...currentEstilos, estilo];
                        setFormData(prev => ({ ...prev, estilos: newEstilos }));
                      }}
                    >
                      {estilo}
                    </Badge>
                  ))}
                </div>
              </div>

              <Separator />

              {/* Boas Práticas de Identidade */}
              <div>
                <Label htmlFor="boas-praticas-identidade">Boas Práticas</Label>
                <RichTextEditor
                  content={(formData as any).boas_praticas_identidade}
                  onChange={(content) => handleInputChange('boas_praticas_identidade' as keyof UpdateClientData, content)}
                  placeholder="O que fazer na comunicação visual: cores permitidas, disposição de elementos, etc."
                />
              </div>

              {/* O que Evitar */}
              <div>
                <Label htmlFor="o-que-evitar">O que Evitar</Label>
                <RichTextEditor
                  content={(formData as any).o_que_evitar}
                  onChange={(content) => handleInputChange('o_que_evitar' as keyof UpdateClientData, content)}
                  placeholder="O que NÃO fazer: cores proibidas, elementos visuais que não combinam com a marca, etc."
                />
              </div>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Criativos Vencedores */}
        <Dialog open={activeSection === 'criativos-vencedores'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Image className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Criativos Vencedores
              </DialogTitle>
              <DialogDescription>Melhores peças criativas do cliente</DialogDescription>
            </DialogHeader>
            <div className="pt-2">
              <ClientCreativesSection clientId={client.id} />
            </div>
          </DialogContent>
        </Dialog>

        {/* Acessos */}
        <Dialog open={activeSection === 'access'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Key className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Gerenciamento de Acessos
              </DialogTitle>
              <DialogDescription>Login e portal do cliente</DialogDescription>
            </DialogHeader>
            <div className="pt-2">
              <ClientAccessManager 
                clientId={client.id}
                clientName={client.name}
                currentLoginEmail={client.login_email}
              />
            </div>
          </DialogContent>
        </Dialog>

        {/* Links Úteis */}
        <Dialog open={activeSection === 'links'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-3xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Links Úteis
              </DialogTitle>
              <DialogDescription>Drive, redes sociais e sites do cliente</DialogDescription>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              {links.map((link, index) => (
                <div key={index} className="flex space-x-2 items-center">
                  <Input
                    placeholder="Nome do Link"
                    value={link.name}
                    onChange={(e) => updateLink(index, 'name', e.target.value)}
                    className="w-1/3"
                  />
                  <Input
                    placeholder="URL"
                    value={link.url}
                    onChange={(e) => updateLink(index, 'url', e.target.value)}
                    className="w-2/3"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => removeLink(index)}
                    className="flex-shrink-0"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                onClick={addLinkField}
                className="w-full"
              >
                <Plus className="h-4 w-4 mr-2" />
              Adicionar Link
              </Button>
            </div>
            <SaveModalFooter />
          </DialogContent>
        </Dialog>

        {/* Transcrições */}
        <Dialog open={activeSection === 'transcricoes'} onOpenChange={(open) => !open && setActiveSection(null)}>
          <DialogContent className="max-w-4xl max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" strokeWidth={1.5} />
                Histórico de Reunião
              </DialogTitle>
              <DialogDescription>
                <div className="flex gap-2 mt-2">
                  {transcriptions.length > 0 && (
                    <>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopyAllTranscriptions}
                        className="gap-2"
                      >
                        <Clipboard className="h-4 w-4" />
                        Copiar Todas
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleExportAllTranscriptionsPDF}
                        className="gap-2"
                      >
                        <Download className="h-4 w-4" />
                        Exportar Todas
                      </Button>
                    </>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setIsAddTranscriptionOpen(true)}
                    className="gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar reunião
                  </Button>
                </div>
              </DialogDescription>
            </DialogHeader>
            <div className="pt-2">
              {loadingTranscriptions ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  <span className="ml-2 text-sm text-muted-foreground">Carregando transcrições...</span>
                </div>
              ) : transcriptions.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    Nenhuma transcrição de reunião registrada ainda.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {transcriptions.map((transcription) => (
                    <div
                      key={transcription.id}
                      className="flex items-center justify-between p-3 border border-border/30 rounded-xl hover:bg-muted/50 transition-colors"
                    >
                      <div 
                        className="flex-1 cursor-pointer"
                        onClick={() => { setActiveSection(null); setSelectedTranscription(transcription.id); }}
                      >
                        <h4 className="text-sm font-medium">{transcription.title}</h4>
                        <div className="flex items-center gap-3 mt-1">
                          <div className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-muted-foreground" />
                            <span className="text-xs text-muted-foreground">
                              {new Date(transcription.meeting_date).toLocaleDateString('pt-BR', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric'
                              })}
                            </span>
                          </div>
                          {(transcription as any).recording_url && (
                            <a
                              href={(transcription as any).recording_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <Video className="h-3 w-3" />
                              Gravação
                            </a>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button 
                          type="button"
                          variant="ghost" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyTranscription(transcription.id);
                          }}
                          title="Copiar transcrição"
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                        <Button 
                          type="button"
                          variant="ghost" 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleExportTranscriptionPDF(transcription.id);
                          }}
                          title="Exportar em PDF"
                        >
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button 
                          type="button"
                          variant="ghost" 
                          size="sm"
                          onClick={() => { setActiveSection(null); setSelectedTranscription(transcription.id); }}
                          title="Ver detalhes"
                        >
                          <FileText className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* Dialog para visualizar transcrição completa */}
        <Dialog open={!!selectedTranscription} onOpenChange={(open) => {
          if (!open) {
            setSelectedTranscription(null);
            setIsEditingTranscription(false);
          }
        }}>
          <DialogContent className="max-w-3xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                {isEditingTranscription
                  ? 'Editar Transcrição'
                  : transcriptions.find(t => t.id === selectedTranscription)?.title}
              </DialogTitle>
              {!isEditingTranscription && (
                <DialogDescription>
                  Reunião realizada em {transcriptions.find(t => t.id === selectedTranscription)?.meeting_date &&
                    new Date(transcriptions.find(t => t.id === selectedTranscription)!.meeting_date).toLocaleDateString('pt-BR', {
                      day: '2-digit', month: 'long', year: 'numeric'
                    })}
                </DialogDescription>
              )}
            </DialogHeader>

            {isEditingTranscription ? (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="edit-title">Título da Reunião</Label>
                  <Input id="edit-title" value={editTranscriptionForm.title}
                    onChange={(e) => setEditTranscriptionForm(prev => ({ ...prev, title: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="edit-meeting-date">Data da Reunião</Label>
                  <Input id="edit-meeting-date" type="date" value={editTranscriptionForm.meeting_date}
                    onChange={(e) => setEditTranscriptionForm(prev => ({ ...prev, meeting_date: e.target.value }))} />
                </div>
                <div>
                  <Label htmlFor="edit-recording-url">Link da Gravação</Label>
                  <Input id="edit-recording-url" value={editTranscriptionForm.recording_url}
                    onChange={(e) => setEditTranscriptionForm(prev => ({ ...prev, recording_url: e.target.value }))}
                    placeholder="Ex: https://meet.google.com/rec/..." />
                </div>
                <div>
                  <Label htmlFor="edit-transcript">Texto da Transcrição</Label>
                  <Textarea id="edit-transcript" className="min-h-[200px] resize-none"
                    value={editTranscriptionForm.transcript_text}
                    onChange={(e) => setEditTranscriptionForm(prev => ({ ...prev, transcript_text: e.target.value }))} />
                </div>
                <div className="flex justify-between gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsEditingTranscription(false)}>Cancelar</Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={handleDeleteTranscription} disabled={deleteTranscription.isPending}>Excluir</Button>
                    <Button type="button" onClick={handleUpdateTranscription} disabled={updateTranscription.isPending}>
                      {updateTranscription.isPending ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Salvando...</>
                      ) : 'Salvar alterações'}
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {transcriptions.find(t => t.id === selectedTranscription)?.transcript_text}
                </div>
                <div className="flex justify-between gap-2 pt-4">
                  <Button type="button" variant="outline" onClick={() => setSelectedTranscription(null)}>Fechar</Button>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" onClick={handleDeleteTranscription} disabled={deleteTranscription.isPending}>Excluir</Button>
                    <Button type="button" onClick={() => setIsEditingTranscription(true)}>Editar</Button>
                  </div>
                </div>
              </ScrollArea>
            )}
          </DialogContent>
        </Dialog>

        {/* Dialog para Adicionar Nova Reunião */}
        <Dialog open={isAddTranscriptionOpen} onOpenChange={setIsAddTranscriptionOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Adicionar Nova Reunião</DialogTitle>
              <DialogDescription>
                Adicione uma nova reunião para este cliente
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="title">Título da Reunião</Label>
                <Input
                  id="title"
                  value={transcriptionForm.title}
                  onChange={(e) => setTranscriptionForm(prev => ({ ...prev, title: e.target.value }))}
                  placeholder="Ex: Reunião de Kickoff - Q1 2024"
                />
              </div>
              <div>
                <Label htmlFor="meeting_date">Data da Reunião</Label>
                <Input
                  id="meeting_date"
                  type="date"
                  value={transcriptionForm.meeting_date}
                  onChange={(e) => setTranscriptionForm(prev => ({ ...prev, meeting_date: e.target.value }))}
                />
              </div>
              <div>
                <Label htmlFor="recording_url">Link da Gravação</Label>
                <Input
                  id="recording_url"
                  value={transcriptionForm.recording_url}
                  onChange={(e) => setTranscriptionForm(prev => ({ ...prev, recording_url: e.target.value }))}
                  placeholder="Ex: https://meet.google.com/rec/... ou link do Drive"
                />
              </div>
              <div>
                <Label htmlFor="transcript_text">Texto da Transcrição (opcional)</Label>
                <Textarea
                  id="transcript_text"
                  value={transcriptionForm.transcript_text}
                  onChange={(e) => setTranscriptionForm(prev => ({ ...prev, transcript_text: e.target.value }))}
                  placeholder="Cole aqui o texto completo da transcrição da reunião..."
                  className="min-h-[200px] resize-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsAddTranscriptionOpen(false)}>
                  Cancelar
                </Button>
                <Button 
                  type="button"
                  onClick={handleCreateTranscription}
                  disabled={createTranscription.isPending}
                >
                  {createTranscription.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Salvando...
                    </>
                  ) : (
                    "Salvar Transcrição"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

      </div>
    </div>
  );
}
