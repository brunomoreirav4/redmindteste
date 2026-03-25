import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Rocket, TrendingUp, Bug, ArrowRight, Upload, X, MessageSquare, Send } from "lucide-react";
import { Features } from "@/hooks/useFeatures";
import { useUsers } from "@/hooks/useUsers";
import { useToast } from "@/hooks/use-toast";
import { useFeatureComments, useCreateFeatureComment } from "@/hooks/useFeatureComments";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface FeatureModalProps {
  feature: Features | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, updates: Partial<Features>, file?: File) => Promise<Features | null>;
  onConvertToFeature?: (id: string) => Promise<void>;
}

export function FeatureModal({ feature, isOpen, onClose, onUpdate, onConvertToFeature }: FeatureModalProps) {
  const { data: users = [] } = useUsers();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentPreview, setAttachmentPreview] = useState<string | null>(null);
  const [newComment, setNewComment] = useState("");
  
  const { data: comments = [], isLoading: loadingComments } = useFeatureComments(feature?.id || '');
  const createComment = useCreateFeatureComment();
  
  const [formData, setFormData] = useState({
    titulo: '',
    descricao: '',
    tipo: 'feature',
    prioridade: 'media',
    responsavel_execucao_id: '',
    versao: '',
    impacto: 'medio',
    status: 'em_analise',
    motivo_rejeicao: ''
  });

  const solicitanteUser = users.find(u => u.user_id === feature?.solicitante_id);
  const responsavelUser = users.find(u => u.user_id === feature?.responsavel_execucao_id);

  useEffect(() => {
    if (feature) {
      setFormData({
        titulo: feature.titulo || '',
        descricao: feature.descricao || '',
        tipo: feature.tipo || 'feature',
        prioridade: feature.prioridade || 'media',
        responsavel_execucao_id: feature.responsavel_execucao_id || '',
        versao: feature.versao || '',
        impacto: feature.impacto || 'medio',
        status: feature.status || 'em_analise',
        motivo_rejeicao: feature.motivo_rejeicao || ''
      });
      
      if (feature.anexo_url) {
        setAttachmentPreview(feature.anexo_url);
      }
    }
  }, [feature]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type.startsWith('image/')) {
        setAttachmentFile(file);
        const reader = new FileReader();
        reader.onloadend = () => {
          setAttachmentPreview(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        toast({
          title: "Formato inválido",
          description: "Por favor, selecione apenas imagens (PNG, JPEG)",
          variant: "destructive",
        });
      }
    }
  };

  const clearAttachment = () => {
    setAttachmentFile(null);
    setAttachmentPreview(null);
  };

  const handleSave = async () => {
    if (!feature) return;
    
    try {
      await onUpdate(feature.id, formData, attachmentFile || undefined);
      setIsEditing(false);
      setAttachmentFile(null);
      toast({
        title: "Feature atualizada",
        description: "As alterações foram salvas com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao atualizar feature. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const handleAddComment = async () => {
    if (!feature || !newComment.trim()) return;

    try {
      await createComment.mutateAsync({
        feature_id: feature.id,
        comment_text: newComment.trim()
      });
      setNewComment("");
      toast({
        title: "Comentário adicionado",
        description: "Seu comentário foi adicionado com sucesso!",
      });
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao adicionar comentário. Tente novamente.",
        variant: "destructive",
      });
    }
  };

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'feature': return <Rocket className="h-5 w-5" />;
      case 'melhoria': return <TrendingUp className="h-5 w-5" />;
      case 'bugfix': return <Bug className="h-5 w-5" />;
      default: return <Rocket className="h-5 w-5" />;
    }
  };

  const getPrioridadeVariant = (prioridade: string) => {
    switch (prioridade) {
      case 'critica': return 'destructive' as const;
      case 'alta': return 'default' as const;
      case 'media': return 'secondary' as const;
      case 'baixa': return 'outline' as const;
      default: return 'secondary' as const;
    }
  };

  if (!feature) return null;

  const isRejeitadaOrNegada = formData.status === 'rejeitada' || formData.status === 'negada';

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getTipoIcon(feature.tipo)}
            {isEditing ? "Editar" : "Detalhes da"} {feature.tipo === 'feature' ? 'Feature' : feature.tipo === 'melhoria' ? 'Melhoria' : 'Correção'}
          </DialogTitle>
          <DialogDescription>
            {isEditing ? "Edite as informações da funcionalidade" : "Visualize os detalhes da funcionalidade"}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {!isEditing ? (
            // View Mode
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg">{feature.titulo}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant={getPrioridadeVariant(feature.prioridade)}>
                    {feature.prioridade}
                  </Badge>
                  <Badge variant="outline">{feature.status.replace('_', ' ')}</Badge>
                  {feature.versao && <Badge variant="secondary">v{feature.versao}</Badge>}
                </div>
              </div>

              {feature.descricao && (
                <div>
                  <Label className="text-sm font-medium">Descrição</Label>
                  <p className="text-sm text-muted-foreground mt-1">{feature.descricao}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium">Solicitante</Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    {solicitanteUser?.name || 'Não definido'}
                  </p>
                </div>
                
                {responsavelUser && (
                  <div>
                    <Label className="text-sm font-medium">Responsável pela Execução</Label>
                    <p className="text-sm text-muted-foreground mt-1">{responsavelUser.name}</p>
                  </div>
                )}
                
                <div>
                  <Label className="text-sm font-medium">Impacto</Label>
                  <p className="text-sm text-muted-foreground mt-1">{feature.impacto}</p>
                </div>
              </div>

              {feature.motivo_rejeicao && (
                <div>
                  <Label className="text-sm font-medium text-destructive">Motivo da Rejeição</Label>
                  <p className="text-sm text-muted-foreground mt-1">{feature.motivo_rejeicao}</p>
                </div>
              )}

              {feature.anexo_url && (
                <div>
                  <Label className="text-sm font-medium">Anexo</Label>
                  <img 
                    src={feature.anexo_url} 
                    alt="Anexo da feature" 
                    className="mt-2 max-w-full h-auto rounded-lg border"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <Button onClick={() => setIsEditing(true)}>
                  Editar
                </Button>
                {feature.tipo === 'bugfix' && onConvertToFeature && (
                  <Button variant="outline" onClick={() => onConvertToFeature(feature.id)}>
                    <ArrowRight className="h-4 w-4 mr-2" />
                    Converter para Feature
                  </Button>
                )}
                <Button variant="outline" onClick={onClose}>
                  Fechar
                </Button>
              </div>
            </div>
          ) : (
            // Edit Mode
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="titulo">Título</Label>
                  <Input
                    id="titulo"
                    value={formData.titulo}
                    onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                    placeholder="Nome da feature"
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
                  <Label htmlFor="solicitante">Solicitante</Label>
                  <Input
                    id="solicitante"
                    value={solicitanteUser?.name || 'Não definido'}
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
                      <SelectValue placeholder="Selecione um usuário" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum responsável</SelectItem>
                      {users.map((user) => (
                        <SelectItem key={user.id} value={user.user_id}>
                          {user.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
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
                  <Label htmlFor="status">Status</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({...formData, status: value})}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="em_analise">Em Análise</SelectItem>
                      <SelectItem value="em_desenvolvimento">Em Desenvolvimento</SelectItem>
                      <SelectItem value="testando">Testando</SelectItem>
                      <SelectItem value="lancado">Lançado</SelectItem>
                      <SelectItem value="rejeitada">Rejeitada</SelectItem>
                      <SelectItem value="negada">Negada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {isRejeitadaOrNegada && (
                <div className="space-y-2">
                  <Label htmlFor="motivo_rejeicao" className="text-destructive">
                    Motivo da Rejeição *
                  </Label>
                  <Textarea
                    id="motivo_rejeicao"
                    value={formData.motivo_rejeicao}
                    onChange={(e) => setFormData({...formData, motivo_rejeicao: e.target.value})}
                    placeholder="Explique o motivo da rejeição"
                    rows={3}
                    className="border-destructive"
                  />
                </div>
              )}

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

              <div className="space-y-2">
                <Label htmlFor="anexo">Anexo (Imagem)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="anexo"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="flex-1"
                  />
                  {attachmentPreview && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={clearAttachment}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
                {attachmentPreview && (
                  <img 
                    src={attachmentPreview} 
                    alt="Preview do anexo" 
                    className="mt-2 max-w-xs h-auto rounded-lg border"
                  />
                )}
              </div>

              <div className="flex gap-2 pt-4">
                <Button onClick={handleSave} disabled={isRejeitadaOrNegada && !formData.motivo_rejeicao.trim()}>
                  Salvar
                </Button>
                <Button variant="outline" onClick={() => setIsEditing(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          )}

          {/* Seção de Comentários */}
          <Separator />
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquare className="h-5 w-5" />
                Comentários e Histórico
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Formulário para adicionar comentário */}
              <div className="flex gap-2">
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Adicione um comentário..."
                  rows={2}
                  className="flex-1"
                />
                <Button 
                  onClick={handleAddComment}
                  disabled={!newComment.trim() || createComment.isPending}
                  size="sm"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>

              {/* Lista de comentários */}
              <ScrollArea className="h-[200px]">
                {loadingComments ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Carregando comentários...</p>
                ) : comments.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum comentário ainda.</p>
                ) : (
                  <div className="space-y-3">
                    {comments.map((comment) => (
                      <div key={comment.id} className="border-l-2 border-primary/20 pl-3 py-2">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium">{comment.user_name}</span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(comment.created_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">{comment.comment_text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}