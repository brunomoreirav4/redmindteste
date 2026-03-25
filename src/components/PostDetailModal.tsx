import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Check, X, Share2, Trash2, Edit } from "lucide-react";
import { cn } from "@/lib/utils";
import { SocialMediaPost } from "@/hooks/useSocialMediaPosts";
import { useAuth } from "@/hooks/useAuth";

interface PostDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  post: SocialMediaPost | null;
  onSave: (postData: any) => void;
  onApprove: (postId: string, clientComments?: string) => void;
  onReject: (postId: string, reason?: string) => void;
  onDelete: (postId: string) => void;
  clients: any[];
  isClientView?: boolean;
  readOnly?: boolean;
}

export function PostDetailModal({ 
  isOpen, 
  onClose, 
  post, 
  onSave, 
  onApprove, 
  onReject, 
  onDelete,
  clients,
  isClientView = false,
  readOnly = false
}: PostDetailModalProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [clientComments, setClientComments] = useState('');
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const { isAdmin } = useAuth();
  
  const [formData, setFormData] = useState({
    title: '',
    copy: '',
    info: '',
    campaign: '',
    editorial_theme: '',
    creative_link: '',
    scheduled_date: new Date(),
    scheduled_time: '',
    platform: '',
    post_type: 'post',
    client_id: '',
    status: 'draft'
  });

  useEffect(() => {
    if (post) {
      setFormData({
        title: post.title,
        copy: post.copy || '',
        info: post.info || '',
        campaign: post.campaign || '',
        editorial_theme: post.editorial_theme || '',
        creative_link: post.creative_link || '',
        scheduled_date: new Date(post.scheduled_date),
        scheduled_time: post.scheduled_time || '',
        platform: post.platform,
        post_type: post.post_type,
        client_id: post.client_id || '',
        status: post.status
      });
      // Reset approval/rejection forms when post changes
      setShowApprovalForm(false);
      setShowRejectForm(false);
      setClientComments('');
      setRejectReason('');
      setIsEditing(false);
    }
  }, [post]);

  const platforms = [
    { value: 'instagram', label: 'Instagram' },
    { value: 'facebook', label: 'Facebook' },
    { value: 'linkedin', label: 'LinkedIn' },
    { value: 'twitter', label: 'Twitter/X' },
    { value: 'tiktok', label: 'TikTok' },
    { value: 'youtube', label: 'YouTube' }
  ];

  const postTypes = [
    { value: 'post', label: 'Post' },
    { value: 'story', label: 'Story' },
    { value: 'reel', label: 'Reel' },
    { value: 'video', label: 'Vídeo' },
    { value: 'carousel', label: 'Carrossel' }
  ];

  const statusOptions = [
    { value: 'draft', label: 'Rascunho' },
    { value: 'pending', label: 'Aguardando Aprovação' },
    { value: 'approved_scheduled', label: 'Aprovado e Agendado' },
    { value: 'posted', label: 'Publicado' },
    { value: 'late', label: 'Atrasado' },
    { value: 'cancelled', label: 'Cancelado' },
    { value: 'rejected', label: 'Rejeitado' }
  ];

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'draft': return 'secondary';
      case 'pending': return 'default';
      case 'approved_scheduled': return 'default';
      case 'posted': return 'default';
      case 'late': return 'destructive';
      case 'rejected': return 'destructive';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'pending': return 'Aguardando Aprovação';
      case 'approved_scheduled': return 'Aprovado e Agendado';
      case 'posted': return 'Publicado';
      case 'late': return 'Atrasado';
      case 'rejected': return 'Rejeitado';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      scheduled_date: format(formData.scheduled_date, 'yyyy-MM-dd')
    });
    setIsEditing(false);
  };

  const handleApprove = () => {
    if (post) {
      onApprove(post.id, isClientView ? clientComments : undefined);
      if (isClientView) {
        setShowApprovalForm(false);
        setClientComments('');
      }
    }
  };

  const handleReject = () => {
    if (post) {
      onReject(post.id, rejectReason);
      setShowRejectForm(false);
      setRejectReason('');
    }
  };

  const handleDelete = () => {
    if (post && window.confirm('Tem certeza que deseja excluir este post?')) {
      onDelete(post.id);
      onClose();
    }
  };

  const generateShareLink = () => {
    if (post) {
      const shareUrl = `${window.location.origin}/share/post/${post.share_token}`;
      navigator.clipboard.writeText(shareUrl);
      // Aqui você pode adicionar um toast de sucesso
    }
  };

  if (!post) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              {post.title}
              <Badge variant={getStatusBadgeVariant(post.status)}>
                {getStatusLabel(post.status)}
              </Badge>
            </DialogTitle>
            <div className="flex items-center gap-2">
              {!isEditing && !readOnly && (
                <>
                  <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={generateShareLink}>
                    <Share2 className="h-4 w-4" />
                  </Button>
                  {isAdmin && (
                    <Button variant="outline" size="sm" onClick={handleDelete}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        </DialogHeader>

        {isEditing ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="client">Cliente</Label>
                <Select 
                  value={formData.client_id} 
                  onValueChange={(value) => setFormData({...formData, client_id: value})}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map((client) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="platform">Plataforma</Label>
                <Select 
                  value={formData.platform} 
                  onValueChange={(value) => setFormData({...formData, platform: value})}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar plataforma" />
                  </SelectTrigger>
                  <SelectContent>
                    {platforms.map((platform) => (
                      <SelectItem key={platform.value} value={platform.value}>
                        {platform.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Título</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                placeholder="Título do post"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="copy">Copy</Label>
              <Textarea
                id="copy"
                value={formData.copy}
                onChange={(e) => setFormData({...formData, copy: e.target.value})}
                placeholder="Texto do post"
                rows={4}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="info">Informações Adicionais</Label>
              <Textarea
                id="info"
                value={formData.info}
                onChange={(e) => setFormData({...formData, info: e.target.value})}
                placeholder="Hashtags, menções, instruções, etc."
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="creative_link">Link do Criativo</Label>
              <Input
                id="creative_link"
                type="url"
                value={formData.creative_link}
                onChange={(e) => setFormData({...formData, creative_link: e.target.value})}
                placeholder="https://..."
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Data de Publicação</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !formData.scheduled_date && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {formData.scheduled_date ? (
                        format(formData.scheduled_date, "PPP", { locale: ptBR })
                      ) : (
                        <span>Selecionar data</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={formData.scheduled_date}
                      onSelect={(date) => date && setFormData({...formData, scheduled_date: date})}
                      initialFocus
                      className={cn("p-3 pointer-events-auto")}
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="space-y-2">
                <Label htmlFor="time">Horário</Label>
                <Input
                  id="time"
                  type="time"
                  value={formData.scheduled_time}
                  onChange={(e) => setFormData({...formData, scheduled_time: e.target.value})}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="type">Tipo</Label>
                <Select 
                  value={formData.post_type} 
                  onValueChange={(value) => setFormData({...formData, post_type: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {postTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(value) => setFormData({...formData, status: value})}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                Cancelar
              </Button>
              <Button type="submit">
                Salvar Alterações
              </Button>
            </div>
          </form>
        ) : (
          <div className="space-y-6">
            {/* Informações do Post */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium">Cliente</Label>
                <p className="text-sm text-muted-foreground">{post.client?.name || 'N/A'}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Plataforma</Label>
                <p className="text-sm text-muted-foreground">{post.platform}</p>
              </div>
              <div>
                <Label className="text-sm font-medium">Data de Publicação</Label>
                <p className="text-sm text-muted-foreground">
                  {format(new Date(post.scheduled_date), "PPP", { locale: ptBR })}
                  {post.scheduled_time && ` às ${post.scheduled_time}`}
                </p>
              </div>
              <div>
                <Label className="text-sm font-medium">Tipo</Label>
                <p className="text-sm text-muted-foreground">{post.post_type}</p>
              </div>
            </div>

            {/* Link do Criativo */}
            {post.creative_link && (
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <Label className="text-sm font-medium">Link do Criativo</Label>
                  <a 
                    href={post.creative_link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="text-sm text-primary hover:underline break-all"
                  >
                    {post.creative_link}
                  </a>
                </div>
              </div>
            )}

            <Separator />

            {/* Copy */}
            {post.copy && (
              <div>
                <Label className="text-sm font-medium">Copy</Label>
                <div className="mt-2 p-4 bg-muted rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{post.copy}</p>
                </div>
              </div>
            )}

            {/* Informações Adicionais */}
            {post.info && (
              <div>
                <Label className="text-sm font-medium">Informações Adicionais</Label>
                <div className="mt-2 p-4 bg-muted rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{post.info}</p>
                </div>
              </div>
            )}

            {/* Ações de Aprovação - Admin */}
            {!readOnly && !isClientView && isAdmin && post.status === 'pending' && (
              <div className="flex items-center gap-2 pt-4">
                <Button onClick={handleApprove} className="flex-1">
                  <Check className="h-4 w-4 mr-2" />
                  Aprovar e Agendar
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => setShowRejectForm(true)}
                  className="flex-1"
                >
                  <X className="h-4 w-4 mr-2" />
                  Rejeitar
                </Button>
              </div>
            )}

            {/* Ações de Aprovação - Cliente */}
            {!readOnly && isClientView && (post.status === 'pending' || post.status === 'draft') && (
              <div className="space-y-4 pt-4 border-t">
                <div className="text-center">
                  <h3 className="text-lg font-semibold mb-2">Aprovação do Cliente</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    {post.status === 'draft' 
                      ? 'Este post está em rascunho. Você pode revisar e aprovar ou solicitar alterações.'
                      : 'Por favor, revise o conteúdo e aprove ou solicite alterações.'
                    }
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button onClick={() => setShowApprovalForm(true)} className="flex-1">
                    <Check className="h-4 w-4 mr-2" />
                    Aprovar
                  </Button>
                  <Button 
                    variant="destructive" 
                    onClick={() => setShowRejectForm(true)}
                    className="flex-1"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Solicitar Alterações
                  </Button>
                </div>
              </div>
            )}

            {/* Formulário de Aprovação com Comentários */}
            {showApprovalForm && (
              <div className="space-y-4 p-4 border rounded-lg bg-green-50 border-green-200">
                <Label htmlFor="client-comments">Comentários (opcional)</Label>
                <Textarea
                  id="client-comments"
                  value={clientComments}
                  onChange={(e) => setClientComments(e.target.value)}
                  placeholder="Adicione comentários sobre o post..."
                  rows={3}
                />
                <div className="flex gap-2">
                  <Button onClick={handleApprove}>
                    Confirmar Aprovação
                  </Button>
                  <Button variant="outline" onClick={() => setShowApprovalForm(false)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            {/* Formulário de Rejeição */}
            {showRejectForm && (
              <div className="space-y-4 p-4 border rounded-lg bg-red-50 border-red-200">
                <Label htmlFor="reject-reason">
                  {isClientView ? "Comentários sobre as alterações necessárias" : "Motivo da Rejeição"}
                </Label>
                <Textarea
                  id="reject-reason"
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder={
                    isClientView 
                      ? "Descreva as alterações que gostaria de ver no post..."
                      : "Descreva o motivo da rejeição..."
                  }
                  rows={3}
                />
                <div className="flex gap-2">
                  <Button onClick={handleReject}>
                    {isClientView ? "Solicitar Alterações" : "Confirmar Rejeição"}
                  </Button>
                  <Button variant="outline" onClick={() => setShowRejectForm(false)}>
                    Cancelar
                  </Button>
                </div>
              </div>
            )}

            {/* Comentários do Cliente */}
            {(post as any).client_comments && (
              <div>
                <Label className="text-sm font-medium">Comentários do Cliente</Label>
                <div className="mt-2 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-sm">{(post as any).client_comments}</p>
                  {(post as any).client_feedback_at && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Feedback recebido em: {format(new Date((post as any).client_feedback_at), "PPP 'às' HH:mm", { locale: ptBR })}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Motivo de Rejeição (se rejeitado) */}
            {post.status === 'rejected' && post.rejection_reason && (
              <div>
                <Label className="text-sm font-medium text-destructive">Motivo da Rejeição</Label>
                <div className="mt-2 p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                  <p className="text-sm">{post.rejection_reason}</p>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}