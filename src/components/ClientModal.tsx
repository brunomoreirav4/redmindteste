import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Plus, Trash2, Save, Loader2, FileText, Copy, Calendar, MessageSquare, Download, Clipboard } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Client, UpdateClientData } from "@/types/client";
import type { ServiceType } from "@/types/sale";
import { useUpdateClient, useCreateClientLink, useDeleteClientLink, useGetTranscriptions, useCreateTranscription } from "@/hooks/useClients";
import { useUsers } from "@/hooks/useUsers";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

import { ClientAccessManager } from "./ClientAccessManager";
import { ClientNodeTree } from "./ClientNodeTree";
import { useClientNodes } from "@/hooks/useClientNodes";

import { RichTextEditor } from "./RichTextEditor";
import { useClientFee } from "@/hooks/useClientFee";
import jsPDF from 'jspdf';

interface ClientModalProps {
  client: Client | null;
  isOpen: boolean;
  onClose: () => void;
}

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

export const ClientModal = ({ client, isOpen, onClose }: ClientModalProps) => {
  const [formData, setFormData] = useState<UpdateClientData>({});
  const [links, setLinks] = useState<LinkField[]>([]);
  const [contractedServices, setContractedServices] = useState<ServiceType[]>([]);
  
  
  const [selectedTranscription, setSelectedTranscription] = useState<string | null>(null);
  const [isAddTranscriptionOpen, setIsAddTranscriptionOpen] = useState(false);
  const [transcriptionForm, setTranscriptionForm] = useState({
    title: "",
    meeting_date: "",
    transcript_text: ""
  });
  
  const updateClientMutation = useUpdateClient();
  const { data: users = [] } = useUsers();
  const createLinkMutation = useCreateClientLink();
  const deleteLinkMutation = useDeleteClientLink();
  
  const { data: transcriptions = [], isLoading: loadingTranscriptions } = useGetTranscriptions(client?.id || '');
  const createTranscription = useCreateTranscription();
  const { data: clientNodes = [], isLoading: loadingNodes } = useClientNodes(client?.id || '');
  const { calculatedFee } = useClientFee(client?.id);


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
        manual_boas_praticas: client.manual_boas_praticas || '',
        fee_value: client.fee_value || 0,
        escopo_value: client.escopo_value || 0,
        ca_meta_ads: client.ca_meta_ads || 0,
        investimento_google_ads: client.investimento_google_ads || 0,
        investimento_meta_ads: client.investimento_meta_ads || 0,
        id_google_ads: client.id_google_ads || '',
        traffic_manager_id: client.traffic_manager_id || '',
        traffic_manager_name: client.traffic_manager_name || '',
        traffic_manager_email: client.traffic_manager_email || '',
        client_start_date: client.client_start_date || '',
        client_end_date: client.client_end_date || '',
      });
      
      setLinks(client.links?.map(link => ({
        id: link.id,
        name: link.name,
        url: link.url
      })) || []);
      
      // Initialize contracted services from database
      setContractedServices((client.modulos_contratados || []) as ServiceType[]);
    }
  }, [client]);

  const handleInputChange = (field: keyof UpdateClientData, value: string) => {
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
    setLinks(prev => [...prev, { name: '', url: '', isNew: true }]);
  };

  const updateLink = (index: number, field: 'name' | 'url', value: string) => {
    setLinks(prev => prev.map((link, i) => 
      i === index ? { ...link, [field]: value } : link
    ));
  };

  const removeLink = async (index: number) => {
    const link = links[index];
    if (link.id && !link.isNew) {
      try {
        await deleteLinkMutation.mutateAsync(link.id);
        toast.success("Link removido com sucesso");
      } catch (error) {
        toast.error("Erro ao remover link");
        return;
      }
    }
    setLinks(prev => prev.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!client) return;
    
    try {
      // Sanitizar dados para enviar somente colunas válidas
      const allowedKeys = [
        'name','type','status','manager','logo_url','metas','vende','diferenciais','info_gerais',
        'resultados_esperados','swot_cenario','publico_alvo','verba_midia',
        'ca_meta_ads','investimento_google_ads','investimento_meta_ads','id_google_ads',
        'traffic_manager_id','traffic_manager_name','traffic_manager_email',
        'manual_boas_praticas','modulos_contratados','fee_value','escopo_value','observacoes_precificacao',
        'client_start_date','client_end_date','stakeholder_name','stakeholder_phone','icp','dores',
        'desejos','persona','forcas','fraquezas','oportunidades','ameacas','principais_concorrentes',
        'login_email','cnpj','company_address'
      ] as const;

      const { boas_praticas_trafego, ...restForm }: any = formData || {};
      const sanitized: any = {};
      for (const k of allowedKeys) {
        let v = restForm?.[k];
        if (v === '') v = null;
        if (k === 'fee_value' || k === 'escopo_value' || k === 'ca_meta_ads' || k === 'investimento_google_ads' || k === 'investimento_meta_ads') {
          if (v === '' || v === undefined || v === null) v = null;
          else {
            const num = Number(v);
            v = isNaN(num) ? null : num;
          }
        }
        sanitized[k] = v;
      }

      const dataToSave = {
        ...sanitized,
        client_start_date: sanitized.client_start_date || null,
        client_end_date: sanitized.client_end_date || null,
        modulos_contratados: contractedServices
      } as UpdateClientData;

      console.log("Salvando cliente com dados:", dataToSave);

      // Atualiza os dados do cliente incluindo módulos contratados
      await updateClientMutation.mutateAsync({
        id: client.id,
        data: dataToSave
      });

      // Processa apenas os links novos
      const newLinks = links.filter(link => link.isNew && link.name.trim() && link.url.trim());
      
      for (const link of newLinks) {
        await createLinkMutation.mutateAsync({
          client_id: client.id,
          name: link.name.trim(),
          url: link.url.trim()
        });
      }

      toast.success("Cliente atualizado com sucesso!");
      onClose();
    } catch (error) {
      console.error("Erro detalhado ao salvar:", error);
      toast.error("Erro ao salvar cliente");
    }
  };

  const isLoading = updateClientMutation.isPending || 
                   createLinkMutation.isPending || 
                   deleteLinkMutation.isPending;


  const handleCreateTranscription = async () => {
    if (!client || !transcriptionForm.title || !transcriptionForm.meeting_date || !transcriptionForm.transcript_text) {
      toast.error("Preencha todos os campos");
      return;
    }

    try {
      await createTranscription.mutateAsync({
        client_id: client.id,
        title: transcriptionForm.title,
        meeting_date: transcriptionForm.meeting_date,
        transcript_text: transcriptionForm.transcript_text
      });
      
      toast.success("Transcrição adicionada com sucesso!");
      setIsAddTranscriptionOpen(false);
      setTranscriptionForm({ title: "", meeting_date: "", transcript_text: "" });
    } catch (error) {
      toast.error("Erro ao adicionar transcrição");
      console.error(error);
    }
  };

  const handleCopyTranscription = (transcriptionId: string) => {
    const transcription = transcriptions.find(t => t.id === transcriptionId);
    if (!transcription) return;

    navigator.clipboard.writeText(transcription.transcript_text);
    toast.success("Transcrição copiada para a área de transferência!");
  };

  const handleExportTranscriptionPDF = (transcriptionId: string) => {
    const transcription = transcriptions.find(t => t.id === transcriptionId);
    if (!transcription) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - (margin * 2);
    
    // Título
    doc.setFontSize(16);
    doc.text(transcription.title, margin, margin);
    
    // Data
    doc.setFontSize(10);
    const formattedDate = new Date(transcription.meeting_date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
    doc.text(`Reunião realizada em: ${formattedDate}`, margin, margin + 10);
    
    // Linha separadora
    doc.line(margin, margin + 15, pageWidth - margin, margin + 15);
    
    // Texto da transcrição
    doc.setFontSize(11);
    const lines = doc.splitTextToSize(transcription.transcript_text, maxWidth);
    let yPosition = margin + 25;
    
    lines.forEach((line: string) => {
      if (yPosition > pageHeight - margin) {
        doc.addPage();
        yPosition = margin;
      }
      doc.text(line, margin, yPosition);
      yPosition += 7;
    });
    
    doc.save(`transcricao-${transcription.title.replace(/[^a-zA-Z0-9]/g, '-')}.pdf`);
    toast.success("PDF exportado com sucesso!");
  };

  const handleCopyAllTranscriptions = () => {
    if (transcriptions.length === 0) {
      toast.error("Não há transcrições para copiar");
      return;
    }

    const combinedText = transcriptions.map(t => {
      const formattedDate = new Date(t.meeting_date).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
      return `========================================\n${t.title}\nData: ${formattedDate}\n========================================\n\n${t.transcript_text}\n\n`;
    }).join('\n');

    navigator.clipboard.writeText(combinedText);
    toast.success(`${transcriptions.length} transcrição(ões) copiada(s) para a área de transferência!`);
  };

  const handleExportAllTranscriptionsPDF = () => {
    if (transcriptions.length === 0) {
      toast.error("Não há transcrições para exportar");
      return;
    }

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    const maxWidth = pageWidth - (margin * 2);
    let yPosition = margin;
    
    transcriptions.forEach((transcription, index) => {
      // Se não é a primeira transcrição, adiciona nova página
      if (index > 0) {
        doc.addPage();
        yPosition = margin;
      }
      
      // Título
      doc.setFontSize(16);
      doc.text(transcription.title, margin, yPosition);
      yPosition += 10;
      
      // Data
      doc.setFontSize(10);
      const formattedDate = new Date(transcription.meeting_date).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'long',
        year: 'numeric'
      });
      doc.text(`Reunião realizada em: ${formattedDate}`, margin, yPosition);
      yPosition += 5;
      
      // Linha separadora
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 10;
      
      // Texto da transcrição
      doc.setFontSize(11);
      const lines = doc.splitTextToSize(transcription.transcript_text, maxWidth);
      
      lines.forEach((line: string) => {
        if (yPosition > pageHeight - margin) {
          doc.addPage();
          yPosition = margin;
        }
        doc.text(line, margin, yPosition);
        yPosition += 7;
      });
    });
    
    doc.save(`transcricoes-${client?.name.replace(/[^a-zA-Z0-9]/g, '-')}.pdf`);
    toast.success(`${transcriptions.length} transcrição(ões) exportada(s) em PDF!`);
  };

  if (!client) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-primary">
            Detalhes: {client.name} ({client.type})
          </DialogTitle>
          <DialogDescription>
            Gerencie as informações e configurações do cliente
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Informações Gerais e Status do Cliente */}
          <Accordion type="single" collapsible className="w-full" defaultValue="info-status">
            <AccordionItem value="info-status">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Informações Gerais e Status do Cliente
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent className="space-y-4">
                    {/* Status e Tipo */}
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

                    <Separator className="my-4" />

                    {/* Logo e Gestor */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="logo-url">URL da Logo</Label>
                        <Input
                          id="logo-url"
                          value={formData.logo_url}
                          onChange={(e) => handleInputChange('logo_url', e.target.value)}
                          placeholder="https://exemplo.com/logo.png"
                        />
                      </div>
                      <div>
                        <Label htmlFor="manager">Gestor de Projeto</Label>
                        <Select
                          value={formData.manager || "no-manager"}
                          onValueChange={(value) => 
                            handleInputChange('manager', value === "no-manager" ? "" : value)
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Selecionar gestor" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="no-manager">Sem gestor</SelectItem>
                            {users
                              .filter(user => user.roles && !user.roles.some(r => r.role === 'cliente'))
                              .map((user) => (
                                <SelectItem key={user.user_id} value={user.name}>
                                  {user.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <Separator className="my-4" />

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


                    {/* CA Meta Ads */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                    <Separator className="my-4" />

                    {/* Gestor de Tráfego */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-semibold text-primary">Gestor de Tráfego Responsável</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="traffic-manager-name">Nome</Label>
                          <Input
                            id="traffic-manager-name"
                            value={formData.traffic_manager_name || ''}
                            onChange={(e) => handleInputChange('traffic_manager_name', e.target.value)}
                            placeholder="Nome do gestor de tráfego"
                          />
                        </div>
                        <div>
                          <Label htmlFor="traffic-manager-email">E-mail</Label>
                          <Input
                            id="traffic-manager-email"
                            type="email"
                            value={formData.traffic_manager_email || ''}
                            onChange={(e) => handleInputChange('traffic_manager_email', e.target.value)}
                            placeholder="email@exemplo.com"
                          />
                        </div>
                      </div>
                    </div>

                    <Separator className="my-4" />

                    {/* Datas do Contrato */}
                    <div className="space-y-4">
                      <h3 className="text-sm font-semibold text-primary">Datas do Contrato</h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="client-start-date">Data de Início do Cliente</Label>
                          <Input
                            id="client-start-date"
                            type="date"
                            value={formData.client_start_date || ''}
                            onChange={(e) => handleInputChange('client_start_date', e.target.value)}
                          />
                        </div>
                        <div>
                          <Label htmlFor="client-end-date">Data de Fim do Cliente</Label>
                          <Input
                            id="client-end-date"
                            type="date"
                            value={formData.client_end_date || ''}
                            onChange={(e) => handleInputChange('client_end_date', e.target.value)}
                          />
                        </div>
                      </div>
                      
                      {formData.client_start_date && (
                        <div className="p-3 bg-primary/5 rounded-md border border-primary/20">
                          <Label className="text-sm font-medium">LT (Lifetime) do Cliente</Label>
                          <p className="text-2xl font-bold text-primary mt-1">
                            {(() => {
                              const startDate = new Date(formData.client_start_date);
                              const endDate = formData.client_end_date 
                                ? new Date(formData.client_end_date) 
                                : new Date();
                              const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
                              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                              const months = Math.round(diffDays / 30.44);
                              return `${months} ${months === 1 ? 'mês' : 'meses'}`;
                            })()}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formData.client_end_date 
                              ? 'Calculado até a data de fim' 
                              : 'Calculado até hoje (cliente ativo)'}
                          </p>
                        </div>
                      )}
                    </div>

                    <Separator className="my-4" />

                    {/* Valores */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="fee-value">Valor do Fee (Manual)</Label>
                        <Input
                          id="fee-value"
                          type="text"
                          value={formData.fee_value ? new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL'
                          }).format(Number(formData.fee_value)) : ''}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^\d,]/g, '').replace(',', '.');
                            handleInputChange('fee_value', value);
                          }}
                          placeholder="R$ 0,00"
                        />
                      </div>
                      <div>
                        <Label>Fee Calculado</Label>
                        <div className="flex items-center h-10 px-3 border rounded-md bg-muted/50 text-muted-foreground">
                          {new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL'
                          }).format(calculatedFee)}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Venda + Monetizações recorrentes - Downsells
                        </p>
                      </div>
                      <div>
                        <Label htmlFor="escopo-value">Valor do Escopo Fechado</Label>
                        <Input
                          id="escopo-value"
                          type="text"
                          value={formData.escopo_value ? new Intl.NumberFormat('pt-BR', {
                            style: 'currency',
                            currency: 'BRL'
                          }).format(Number(formData.escopo_value)) : ''}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^\d,]/g, '').replace(',', '.');
                            handleInputChange('escopo_value', value);
                          }}
                          placeholder="R$ 0,00"
                        />
                      </div>
                    </div>

                    <Separator className="my-4" />

                    {/* Informações Gerais Texto Rico */}
                    <div>
                      <Label htmlFor="info-gerais">Informações Gerais</Label>
                      <RichTextEditor
                        content={formData.info_gerais}
                        onChange={(content) => handleInputChange('info_gerais', content)}
                        placeholder="Segmento, CNPJ, etc."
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
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* Respostas do Formulário de Kickoff */}
          {/* Gerenciamento de Acesso do Cliente */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="access">
              <ClientAccessManager 
                clientId={client.id}
                clientName={client.name}
                currentLoginEmail={client.login_email}
              />
            </AccordionItem>
          </Accordion>


          {/* Links Úteis */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="links">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Links Úteis
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent className="space-y-3">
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
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* Histórico de Transcrições */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="transcricoes">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between w-full">
                    <AccordionTrigger className="hover:no-underline flex-1">
                      <CardTitle className="text-primary border-b border-primary pb-2">
                        Histórico de Transcrições de Reunião
                      </CardTitle>
                    </AccordionTrigger>
                    <div className="flex gap-2 ml-4">
                      {transcriptions.length > 0 && (
                        <>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCopyAllTranscriptions();
                            }}
                            className="gap-2"
                            title="Copiar todas as transcrições"
                          >
                            <Clipboard className="h-4 w-4" />
                            Copiar Todas
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleExportAllTranscriptionsPDF();
                            }}
                            className="gap-2"
                            title="Exportar todas em PDF"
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
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsAddTranscriptionOpen(true);
                        }}
                        className="gap-2"
                      >
                        <Plus className="h-4 w-4" />
                        Adicionar
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <AccordionContent>
                  <CardContent>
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
                            className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                          >
                            <div 
                              className="flex-1 cursor-pointer"
                              onClick={() => setSelectedTranscription(transcription.id)}
                            >
                              <h4 className="text-sm font-medium">{transcription.title}</h4>
                              <div className="flex items-center gap-2 mt-1">
                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">
                                  {new Date(transcription.meeting_date).toLocaleDateString('pt-BR', {
                                    day: '2-digit',
                                    month: '2-digit',
                                    year: 'numeric'
                                  })}
                                </span>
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
                                onClick={() => setSelectedTranscription(transcription.id)}
                                title="Ver detalhes"
                              >
                                <FileText className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* Dialog para visualizar transcrição completa */}
          <Dialog open={!!selectedTranscription} onOpenChange={(open) => !open && setSelectedTranscription(null)}>
            <DialogContent className="max-w-3xl max-h-[80vh]">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5" />
                  {transcriptions.find(t => t.id === selectedTranscription)?.title}
                </DialogTitle>
                <DialogDescription>
                  Reunião realizada em {transcriptions.find(t => t.id === selectedTranscription)?.meeting_date && 
                    new Date(transcriptions.find(t => t.id === selectedTranscription)!.meeting_date).toLocaleDateString('pt-BR', {
                      day: '2-digit',
                      month: 'long',
                      year: 'numeric'
                    })
                  }
                </DialogDescription>
              </DialogHeader>
              <ScrollArea className="max-h-[60vh] pr-4">
                <div className="whitespace-pre-wrap text-sm leading-relaxed">
                  {transcriptions.find(t => t.id === selectedTranscription)?.transcript_text}
                </div>
              </ScrollArea>
            </DialogContent>
          </Dialog>

          {/* Dialog para Adicionar Nova Transcrição */}
          <Dialog open={isAddTranscriptionOpen} onOpenChange={setIsAddTranscriptionOpen}>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Adicionar Nova Transcrição</DialogTitle>
                <DialogDescription>
                  Adicione uma nova transcrição de reunião para este cliente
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
                  <Label htmlFor="transcript_text">Texto da Transcrição</Label>
                  <Textarea
                    id="transcript_text"
                    value={transcriptionForm.transcript_text}
                    onChange={(e) => setTranscriptionForm(prev => ({ ...prev, transcript_text: e.target.value }))}
                    placeholder="Cole aqui o texto completo da transcrição da reunião..."
                    className="min-h-[300px] resize-none"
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


          {/* Alinhamento e Expectativa */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="alinhamento">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Alinhamento e Expectativa
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent className="space-y-4 pt-4">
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
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* Produto e Serviço */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="produto">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Produto e Serviço
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent className="space-y-4 pt-4">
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
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* Público Alvo */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="publico">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Público Alvo
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent className="pt-4">
                    <div>
                      <Label htmlFor="publico">ICP, Dores, Desejos, Persona</Label>
                      <RichTextEditor
                        content={formData.publico_alvo}
                        onChange={(content) => handleInputChange('publico_alvo', content)}
                        placeholder="Persona, dores, desejos, objeções..."
                      />
                    </div>
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* SWOT */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="swot">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Cenário e Concorrência (SWOT)
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent className="pt-4">
                    <div>
                      <Label htmlFor="swot">Forças, Fraquezas, Oportunidades, Ameaças</Label>
                      <RichTextEditor
                        content={formData.swot_cenario}
                        onChange={(content) => handleInputChange('swot_cenario', content)}
                        placeholder="Análise SWOT e cenário competitivo"
                      />
                    </div>
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>

          {/* Mídia e Histórico */}
          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="midia">
              <Card>
                <CardHeader>
                  <AccordionTrigger className="hover:no-underline">
                    <CardTitle className="text-primary border-b border-primary pb-2">
                      Mídia e Histórico
                    </CardTitle>
                  </AccordionTrigger>
                </CardHeader>
                <AccordionContent>
                  <CardContent>
                    <div>
                      <Label htmlFor="verba">Verba Atual e Histórico</Label>
                      <RichTextEditor
                        content={formData.verba_midia}
                        onChange={(content) => handleInputChange('verba_midia', content)}
                        placeholder="Verba atual, histórico de investimento, estratégias validadas"
                      />
                    </div>
                  </CardContent>
                </AccordionContent>
              </Card>
            </AccordionItem>
          </Accordion>
        </div>

        <Separator />

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            <Save className="h-4 w-4 mr-2" />
            Salvar Alterações
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};