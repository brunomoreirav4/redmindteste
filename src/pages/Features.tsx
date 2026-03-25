import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useFeatures, type Features } from "@/hooks/useFeatures";
import { useUsers } from "@/hooks/useUsers";
import { useAuth } from "@/hooks/useAuth";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { FeatureFilters } from "@/components/FeatureFilters";
import { FeatureKanban } from "@/components/FeatureKanban";
import { FeatureModal } from "@/components/FeatureModal";

export default function Features() {
  const { features, loading, createFeature, updateFeature, deleteFeature } = useFeatures();
  const { data: users = [] } = useUsers();
  const { user } = useAuth();
  const { toast } = useToast();
  
  // States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<Features | null>(null);
  const [showFeatureModal, setShowFeatureModal] = useState(false);
  
  // Filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTipo, setSelectedTipo] = useState('todos');
  const [selectedPrioridade, setSelectedPrioridade] = useState('todas');
  const [selectedStatus, setSelectedStatus] = useState('todos');
  
  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    tipo: 'feature',
    prioridade: 'media',
    responsavel_execucao_id: '',
    versao: '',
    impacto: 'medio'
  });
  
  const [attachmentFile, setAttachmentFile] = useState<File | undefined>();

  // Filtered features
  const filteredFeatures = useMemo(() => {
    return features.filter(feature => {
      const matchesSearch = feature.titulo.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          feature.descricao?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          feature.responsavel?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesTipo = selectedTipo === 'todos' || feature.tipo === selectedTipo;
      const matchesPrioridade = selectedPrioridade === 'todas' || feature.prioridade === selectedPrioridade;
      const matchesStatus = selectedStatus === 'todos' || feature.status === selectedStatus;
      
      return matchesSearch && matchesTipo && matchesPrioridade && matchesStatus;
    });
  }, [features, searchTerm, selectedTipo, selectedPrioridade, selectedStatus]);

  const handleCreateFeature = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Preparar o payload corretamente, convertendo strings vazias em null para campos UUID
      const payload = {
        ...formData,
        responsavel_execucao_id: formData.responsavel_execucao_id || null,
      };
      
      await createFeature(payload, attachmentFile);
      
      setShowCreateModal(false);
      setFormData({
        titulo: '',
        descricao: '',
        tipo: 'feature',
        prioridade: 'media',
        responsavel_execucao_id: '',
        versao: '',
        impacto: 'medio'
      });
      setAttachmentFile(undefined);
      toast({
        title: "Feature criada",
        description: "Nova feature adicionada com sucesso!",
      });
    } catch (error: any) {
      console.error('Erro detalhado ao criar feature:', error);
      toast({
        title: "Erro ao criar feature",
        description: error?.message || "Tente novamente ou contate o suporte.",
        variant: "destructive",
      });
    }
  };

  const handleStatusUpdate = async (featureId: string, newStatus: string) => {
    try {
      await updateFeature(featureId, { status: newStatus });
      toast({
        title: "Status atualizado",
        description: "Status da feature atualizado com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao atualizar status. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleFeatureClick = (feature: Features) => {
    setSelectedFeature(feature);
    setShowFeatureModal(true);
  };

  const handleConvertToFeature = async (id: string) => {
    try {
      await updateFeature(id, { tipo: 'feature' });
      toast({
        title: "Convertido com sucesso",
        description: "A correção foi convertida para feature!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao converter correção. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteFeature = async (featureId: string) => {
    try {
      await deleteFeature(featureId);
      toast({
        title: "Feature excluída",
        description: "Feature excluída com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao excluir feature. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  // Check if user is admin
  const isAdmin = user && users.find(u => u.user_id === user.id)?.isAdmin;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Roadmap</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Features da <span className="text-primary">RedMind</span></h1>
          <p className="text-sm text-muted-foreground/60 font-normal">
            Acompanhe o desenvolvimento de novas funcionalidades e melhorias
          </p>
        </div>
        <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Nova Feature
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Criar Nova Feature</DialogTitle>
              <DialogDescription>
                Adicione uma nova funcionalidade, melhoria ou correção ao roadmap
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateFeature} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="titulo">Título</Label>
                  <Input
                    id="titulo"
                    value={formData.titulo}
                    onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                    placeholder="Nome da feature"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="tipo">Tipo</Label>
                  <Select value={formData.tipo} onValueChange={(value) => setFormData({...formData, tipo: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="feature">Feature</SelectItem>
                      <SelectItem value="melhoria">Melhoria</SelectItem>
                      <SelectItem value="bugfix">Correção</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="descricao">Descrição</Label>
                <Textarea
                  id="descricao"
                  value={formData.descricao}
                  onChange={(e) => setFormData({...formData, descricao: e.target.value})}
                  placeholder="Descreva a funcionalidade ou melhoria"
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="prioridade">Prioridade</Label>
                  <Select value={formData.prioridade} onValueChange={(value) => setFormData({...formData, prioridade: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixa">Baixa</SelectItem>
                      <SelectItem value="media">Média</SelectItem>
                      <SelectItem value="alta">Alta</SelectItem>
                      <SelectItem value="critica">Crítica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="impacto">Impacto</Label>
                  <Select value={formData.impacto} onValueChange={(value) => setFormData({...formData, impacto: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="baixo">Baixo</SelectItem>
                      <SelectItem value="medio">Médio</SelectItem>
                      <SelectItem value="alto">Alto</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="solicitante">Solicitante</Label>
                  <Input
                    id="solicitante"
                    value={user?.email || 'Usuário não identificado'}
                    disabled
                    className="bg-muted"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="responsavel_execucao">Responsável pela Execução</Label>
                  <Select 
                    value={formData.responsavel_execucao_id || "none"} 
                    onValueChange={(value) => setFormData({...formData, responsavel_execucao_id: value === "none" ? "" : value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um responsável" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum responsável</SelectItem>
                      {users.map((user) => (
                        <SelectItem key={user.user_id} value={user.user_id}>
                          {user.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="versao">Versão</Label>
                  <Input
                    id="versao"
                    value={formData.versao}
                    onChange={(e) => setFormData({...formData, versao: e.target.value})}
                    placeholder="ex: 2.1.0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="anexo">Anexo (Imagem)</Label>
                  <Input
                    id="anexo"
                    type="file"
                    accept="image/*"
                    onChange={(e) => setAttachmentFile(e.target.files?.[0])}
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit">
                  Criar Feature
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <FeatureFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedTipo={selectedTipo}
        onTipoChange={setSelectedTipo}
        selectedPrioridade={selectedPrioridade}
        onPrioridadeChange={setSelectedPrioridade}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
      />

      {/* Kanban Board */}
      <FeatureKanban
        features={filteredFeatures}
        onStatusUpdate={handleStatusUpdate}
        onFeatureClick={handleFeatureClick}
        onDeleteFeature={isAdmin ? handleDeleteFeature : undefined}
        canDelete={isAdmin}
      />

      {/* Feature Modal */}
      <FeatureModal
        feature={selectedFeature}
        isOpen={showFeatureModal}
        onClose={() => setShowFeatureModal(false)}
        onUpdate={updateFeature}
        onConvertToFeature={handleConvertToFeature}
      />
    </div>
  );
}