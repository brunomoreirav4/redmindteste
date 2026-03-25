import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { 
  FileText, Link as LinkIcon, Phone, Trash2, Plus, 
  ExternalLink, Play, Upload, Save, Loader2, Calendar, Eye, ArrowLeft
} from 'lucide-react';
import { useLeads, Lead } from '@/hooks/useLeads';
import { useLeadFiles, useCreateLeadFile, useDeleteLeadFile } from '@/hooks/useLeadFiles';
import { useLeadLinks, useCreateLeadLink, useDeleteLeadLink } from '@/hooks/useLeadLinks';
import { useLeadTranscriptions, useCreateLeadTranscription, useDeleteLeadTranscription } from '@/hooks/useLeadTranscriptions';
import { LeadAIChat } from '@/components/LeadAIChat';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function LeadDetails() {
  const { leadId } = useParams<{ leadId: string }>();
  const navigate = useNavigate();
  const { leads, updateLead } = useLeads();
  
  const [activeTab, setActiveTab] = useState('info');
  const [isSaving, setIsSaving] = useState(false);
  
  // Form states
  const [bant, setBant] = useState('');
  const [resumoCliente, setResumoCliente] = useState('');
  
  // New link form
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  
  // New transcription form
  const [newTranscriptionTitle, setNewTranscriptionTitle] = useState('');
  const [newTranscriptionDate, setNewTranscriptionDate] = useState('');
  const [newTranscriptionText, setNewTranscriptionText] = useState('');
  const [showNewTranscription, setShowNewTranscription] = useState(false);
  
  // File upload and transcription
  const [isUploading, setIsUploading] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  
  // Transcription detail view
  const [selectedTranscription, setSelectedTranscription] = useState<{ title: string; date: string; text: string } | null>(null);
  
  // Get lead from list
  const lead = leads.find(l => l.id === leadId);
  
  // Queries
  const { data: files = [] } = useLeadFiles(leadId || '');
  const { data: links = [] } = useLeadLinks(leadId || '');
  const { data: transcriptions = [] } = useLeadTranscriptions(leadId || '');
  
  // Mutations
  const createFile = useCreateLeadFile();
  const deleteFile = useDeleteLeadFile();
  const createLink = useCreateLeadLink();
  const deleteLink = useDeleteLeadLink();
  const createTranscription = useCreateLeadTranscription();
  const deleteTranscription = useDeleteLeadTranscription();
  
  useEffect(() => {
    if (lead) {
      setBant((lead as any).bant || '');
      setResumoCliente((lead as any).resumo_cliente || '');
    }
  }, [lead]);
  
  if (!lead) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  const handleSaveInfo = async () => {
    setIsSaving(true);
    try {
      await updateLead(lead.id, {
        bant,
        resumo_cliente: resumoCliente,
      });
      toast.success('Informações salvas!');
    } catch (error) {
      toast.error('Erro ao salvar');
    } finally {
      setIsSaving(false);
    }
  };
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${lead.id}/${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('lead-files')
        .upload(fileName, file);
      
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage
        .from('lead-files')
        .getPublicUrl(fileName);
      
      await createFile.mutateAsync({
        lead_id: lead.id,
        file_name: file.name,
        file_url: publicUrl,
        file_type: file.type.startsWith('audio') ? 'audio' : 'document',
      });

      // Se for áudio, transcrever automaticamente
      if (file.type.startsWith('audio')) {
        await transcribeAudio(publicUrl, file.name);
      }
    } catch (error: any) {
      console.error('Erro no upload:', error);
      toast.error('Erro ao fazer upload do arquivo');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const transcribeAudio = async (audioUrl: string, fileName: string) => {
    setIsTranscribing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Usuário não autenticado');
        return;
      }

      toast.info('Transcrevendo áudio e gerando BANT...', { duration: 10000 });

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/transcribe-audio`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: JSON.stringify({
            audio_url: audioUrl,
            lead_id: lead.id,
            user_id: user.id,
            file_name: fileName,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erro na transcrição');
      }

      const result = await response.json();

      // Criar transcrição automaticamente
      await createTranscription.mutateAsync({
        lead_id: lead.id,
        title: `Transcrição: ${fileName}`,
        meeting_date: new Date().toISOString().split('T')[0],
        transcript_text: result.transcription,
      });

      // Atualizar BANT na UI se foi gerado
      if (result.bant) {
        setBant(result.bant);
        toast.success(`Áudio transcrito e BANT gerado! Custo: $${result.cost_estimate.toFixed(4)}`);
      } else {
        toast.success(`Áudio transcrito! Custo: $${result.cost_estimate.toFixed(4)}`);
      }
    } catch (error: any) {
      console.error('Erro na transcrição:', error);
      toast.error(error.message || 'Erro ao transcrever áudio');
    } finally {
      setIsTranscribing(false);
    }
  };
  
  const handleAddLink = async () => {
    if (!newLinkName || !newLinkUrl) {
      toast.error('Preencha nome e URL');
      return;
    }
    
    await createLink.mutateAsync({
      lead_id: lead.id,
      name: newLinkName,
      url: newLinkUrl,
    });
    
    setNewLinkName('');
    setNewLinkUrl('');
  };
  
  const handleAddTranscription = async () => {
    if (!newTranscriptionTitle || !newTranscriptionDate || !newTranscriptionText) {
      toast.error('Preencha todos os campos');
      return;
    }
    
    await createTranscription.mutateAsync({
      lead_id: lead.id,
      title: newTranscriptionTitle,
      meeting_date: newTranscriptionDate,
      transcript_text: newTranscriptionText,
    });
    
    setNewTranscriptionTitle('');
    setNewTranscriptionDate('');
    setNewTranscriptionText('');
    setShowNewTranscription(false);
  };
  
  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      "Ganho": "bg-green-600",
      "Lead Perdido": "bg-red-600",
      "Proposta Enviada": "bg-blue-600",
      "Reunião Agendada": "bg-purple-600",
      "Tentativa de Contato": "bg-yellow-600",
    };
    return colors[status] || "bg-gray-600";
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b shrink-0">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-xl font-bold">{lead.nome}</h1>
            <p className="text-sm text-muted-foreground">{lead.empresa}</p>
          </div>
        </div>
        <Badge className={getStatusColor(lead.status || '')}>
          {lead.status}
        </Badge>
      </div>
      
      {/* Main Content - Two Column Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-0 overflow-hidden items-stretch">
        {/* Left Column - Lead Info */}
        <div className="border-r overflow-hidden flex flex-col">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="grid grid-cols-4 mx-4 mt-4 shrink-0">
              <TabsTrigger value="info" className="gap-1 text-xs">
                <FileText className="h-3 w-3" />
                Info
              </TabsTrigger>
              <TabsTrigger value="calls" className="gap-1 text-xs">
                <Phone className="h-3 w-3" />
                Áudios
              </TabsTrigger>
              <TabsTrigger value="links" className="gap-1 text-xs">
                <LinkIcon className="h-3 w-3" />
                Links
              </TabsTrigger>
              <TabsTrigger value="transcriptions" className="gap-1 text-xs">
                <FileText className="h-3 w-3" />
                Transcrições
              </TabsTrigger>
            </TabsList>
            
            <div className="flex-1 overflow-hidden">
              {/* Info Tab */}
              <TabsContent value="info" className="h-full m-0 p-4 overflow-auto">
                <div className="space-y-6">
                  {/* Lead Info Summary */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">Origem</Label>
                      <p className="font-medium">{lead.origin}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">SDR/BDR</Label>
                      <p className="font-medium">{lead.sdr || lead.bdr || 'N/A'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Closer</Label>
                      <p className="font-medium">{lead.closer || 'N/A'}</p>
                    </div>
                    <div>
                      <Label className="text-xs text-muted-foreground">Data Cadastro</Label>
                      <p className="font-medium">
                        {lead.created_at ? format(new Date(lead.created_at), 'dd/MM/yyyy', { locale: ptBR }) : 'N/A'}
                      </p>
                    </div>
                  </div>
                  
                  {/* BANT */}
                  <div className="space-y-2">
                    <Label htmlFor="bant">BANT (Budget, Authority, Need, Timeline)</Label>
                    <Textarea
                      id="bant"
                      value={bant}
                      onChange={(e) => setBant(e.target.value)}
                      placeholder="Descreva o BANT do lead..."
                      className="min-h-[300px] max-h-[500px]"
                    />
                  </div>
                  
                  {/* Resumo */}
                  <div className="space-y-2">
                    <Label htmlFor="resumo">Resumo do Cliente</Label>
                    <Textarea
                      id="resumo"
                      value={resumoCliente}
                      onChange={(e) => setResumoCliente(e.target.value)}
                      placeholder="Resumo geral sobre o cliente..."
                      className="min-h-[200px] max-h-[400px]"
                    />
                  </div>
                  
                  <Button onClick={handleSaveInfo} disabled={isSaving}>
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
                    Salvar Informações
                  </Button>
                </div>
              </TabsContent>
              
              {/* Calls Tab */}
              <TabsContent value="calls" className="h-full m-0 p-4 overflow-auto">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Arquivos de Áudio</h3>
                    <Button variant="outline" size="sm" asChild disabled={isUploading}>
                      <label className="cursor-pointer">
                        {isUploading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                        Upload Áudio
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={handleFileUpload}
                        />
                      </label>
                    </Button>
                  </div>
                  
                  {files.filter(f => f.file_type === 'audio').length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Phone className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p>Nenhum áudio de ligação</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {files.filter(f => f.file_type === 'audio').map((file) => (
                        <Card key={file.id}>
                          <CardContent className="p-3 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <Button variant="ghost" size="icon" asChild>
                                <a href={file.file_url} target="_blank" rel="noopener noreferrer">
                                  <Play className="h-4 w-4" />
                                </a>
                              </Button>
                              <div>
                                <p className="font-medium text-sm">{file.file_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {format(new Date(file.created_at), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                                </p>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteFile.mutate({ fileId: file.id, leadId: lead.id })}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
              
              {/* Links Tab */}
              <TabsContent value="links" className="h-full m-0 p-4 overflow-auto">
                <div className="space-y-4">
                  {/* Add Link Form */}
                  <Card>
                    <CardHeader className="py-3">
                      <CardTitle className="text-sm">Adicionar Link</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Nome do link"
                          value={newLinkName}
                          onChange={(e) => setNewLinkName(e.target.value)}
                        />
                        <Input
                          placeholder="URL"
                          value={newLinkUrl}
                          onChange={(e) => setNewLinkUrl(e.target.value)}
                        />
                      </div>
                      <Button size="sm" onClick={handleAddLink} disabled={createLink.isPending}>
                        <Plus className="h-4 w-4 mr-1" />
                        Adicionar
                      </Button>
                    </CardContent>
                  </Card>
                  
                  {/* Links List */}
                  {links.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <LinkIcon className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p>Nenhum link cadastrado</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Nome</TableHead>
                          <TableHead>URL</TableHead>
                          <TableHead className="w-[80px]">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {links.map((link) => (
                          <TableRow key={link.id}>
                            <TableCell className="font-medium">{link.name}</TableCell>
                            <TableCell>
                              <a 
                                href={link.url} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-1"
                              >
                                {link.url.substring(0, 40)}...
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            </TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => deleteLink.mutate({ linkId: link.id, leadId: lead.id })}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </TabsContent>
              
              {/* Transcriptions Tab */}
              <TabsContent value="transcriptions" className="h-full m-0 p-4 overflow-auto">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-medium">Transcrições de Ligações</h3>
                    <Button size="sm" onClick={() => setShowNewTranscription(!showNewTranscription)}>
                      <Plus className="h-4 w-4 mr-1" />
                      Nova Transcrição
                    </Button>
                  </div>
                  
                  {/* New Transcription Form */}
                  {showNewTranscription && (
                    <Card>
                      <CardContent className="p-4 space-y-3">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <Label>Título</Label>
                            <Input
                              placeholder="Título da transcrição"
                              value={newTranscriptionTitle}
                              onChange={(e) => setNewTranscriptionTitle(e.target.value)}
                            />
                          </div>
                          <div>
                            <Label>Data</Label>
                            <Input
                              type="date"
                              value={newTranscriptionDate}
                              onChange={(e) => setNewTranscriptionDate(e.target.value)}
                            />
                          </div>
                        </div>
                        <div>
                          <Label>Transcrição</Label>
                          <Textarea
                            placeholder="Cole a transcrição aqui..."
                            value={newTranscriptionText}
                            onChange={(e) => setNewTranscriptionText(e.target.value)}
                            className="min-h-[150px]"
                          />
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleAddTranscription} disabled={createTranscription.isPending}>
                            <Save className="h-4 w-4 mr-1" />
                            Salvar
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setShowNewTranscription(false)}>
                            Cancelar
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                  
                  {/* Transcriptions List */}
                  {transcriptions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <FileText className="h-12 w-12 mx-auto mb-2 opacity-20" />
                      <p>Nenhuma transcrição cadastrada</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {transcriptions.map((t) => (
                        <Card 
                          key={t.id} 
                          className="cursor-pointer hover:bg-accent/50 transition-colors"
                          onClick={() => setSelectedTranscription({
                            title: t.title,
                            date: format(new Date(t.meeting_date), 'dd/MM/yyyy', { locale: ptBR }),
                            text: t.transcript_text,
                          })}
                        >
                          <CardHeader className="py-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <CardTitle className="text-sm">{t.title}</CardTitle>
                                <Badge variant={t.is_vectorized ? 'default' : 'outline'} className="text-xs">
                                  {t.is_vectorized ? 'Vetorizado' : 'Pendente'}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {format(new Date(t.meeting_date), 'dd/MM/yyyy', { locale: ptBR })}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteTranscription.mutate({ transcriptionId: t.id, leadId: lead.id });
                                  }}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="py-2">
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm text-muted-foreground line-clamp-3 flex-1">
                                {t.transcript_text}
                              </p>
                              <Eye className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
        
        {/* Right Column - AI Chat */}
        <div className="h-full overflow-hidden flex flex-col bg-muted/30">
          <LeadAIChat leadId={lead.id} leadName={lead.nome} />
        </div>
      </div>
      
      {/* Transcription Detail Sheet */}
      <Sheet open={!!selectedTranscription} onOpenChange={(open) => !open && setSelectedTranscription(null)}>
        <SheetContent className="w-full sm:max-w-2xl overflow-hidden flex flex-col">
          <SheetHeader>
            <SheetTitle>{selectedTranscription?.title}</SheetTitle>
            <SheetDescription className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {selectedTranscription?.date}
            </SheetDescription>
          </SheetHeader>
          <ScrollArea className="flex-1 mt-4">
            <div className="pr-4">
              <p className="text-sm whitespace-pre-wrap leading-relaxed">
                {selectedTranscription?.text}
              </p>
            </div>
          </ScrollArea>
        </SheetContent>
      </Sheet>
    </div>
  );
}
