import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Loader2, Edit, X, ExternalLink, FileText, Image, CalendarIcon, Plus, Link as LinkIcon } from "lucide-react";
import { UpdateIdeaData, IdeaWithProfile, IdeaLink } from "@/types/idea";
import { IDEA_STATUS, IDEA_PRIORITY } from "@/types/idea";
import { useUpdateIdea } from "@/hooks/useIdeas";
import { useUsers } from "@/hooks/useUsers";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface EditIdeaModalProps {
  idea: IdeaWithProfile;
  isOpen: boolean;
  onClose: () => void;
}

export const EditIdeaModal = ({ idea, isOpen, onClose }: EditIdeaModalProps) => {
  const [formData, setFormData] = useState<UpdateIdeaData>({
    title: idea.title,
    description: idea.description || '',
    status: idea.status,
    priority: idea.priority,
    assigned_to: idea.assigned_to || undefined,
    client_id: idea.client_id,
    squad_id: idea.squad_id,
    expected_completion_date: idea.expected_completion_date,
    links: idea.links || [],
  });
  const [file, setFile] = useState<File | null>(null);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const updateIdeaMutation = useUpdateIdea();
  const { data: users = [] } = useUsers();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  useEffect(() => {
    if (idea) {
      setFormData({
        title: idea.title,
        description: idea.description || '',
        status: idea.status,
        priority: idea.priority,
        assigned_to: idea.assigned_to || undefined,
        client_id: idea.client_id,
        squad_id: idea.squad_id,
        expected_completion_date: idea.expected_completion_date,
        links: idea.links || [],
      });
      setFile(null);
      setNewLinkName('');
      setNewLinkUrl('');
    }
  }, [idea]);

  const handleInputChange = (field: keyof UpdateIdeaData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
      if (!allowedTypes.includes(selectedFile.type)) {
        toast.error("Tipo de arquivo não suportado.");
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast.error("Arquivo muito grande. Máximo 10MB.");
        return;
      }
      setFile(selectedFile);
    }
  };

  const handleAddLink = () => {
    if (!newLinkUrl.trim()) return;
    const links = [...(formData.links || []), { name: newLinkName.trim() || newLinkUrl.trim(), url: newLinkUrl.trim() }];
    handleInputChange('links', links);
    setNewLinkName('');
    setNewLinkUrl('');
  };

  const handleRemoveLink = (index: number) => {
    const links = [...(formData.links || [])];
    links.splice(index, 1);
    handleInputChange('links', links);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateIdeaMutation.mutateAsync({ id: idea.id, data: formData, file: file || undefined });
      onClose();
    } catch (error) {
      console.error('Erro ao atualizar ideia:', error);
    }
  };

  const getAttachmentIcon = (url: string) => {
    if (url.match(/\.(jpg|jpeg|png|gif|webp)$/i)) return Image;
    return FileText;
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-primary flex items-center">
            <Edit className="h-5 w-5 mr-2" />
            Editar Ideia
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label>Título</Label>
            <Input value={formData.title || ''} onChange={(e) => handleInputChange('title', e.target.value)} placeholder="Título da ideia" />
          </div>

          <div>
            <Label>Descrição</Label>
            <Textarea value={formData.description || ''} onChange={(e) => handleInputChange('description', e.target.value)} placeholder="Descreva a ideia..." rows={3} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Status</Label>
              <Select value={formData.status} onValueChange={(value) => handleInputChange('status', value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(IDEA_STATUS).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Prioridade</Label>
              <Select value={formData.priority} onValueChange={(value) => handleInputChange('priority', value)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(IDEA_PRIORITY).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Cliente</Label>
              <Select value={formData.client_id || "none"} onValueChange={(value) => handleInputChange('client_id', value === "none" ? null : value)}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem cliente vinculado</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>{client.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Squad</Label>
              <Select value={formData.squad_id || "none"} onValueChange={(value) => handleInputChange('squad_id', value === "none" ? null : value)}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem squad vinculado</SelectItem>
                  {squads.map((squad) => (
                    <SelectItem key={squad.id} value={squad.id}>{squad.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Atribuir para</Label>
              <Select value={formData.assigned_to || "unassigned"} onValueChange={(value) => handleInputChange('assigned_to', value === "unassigned" ? undefined : value)}>
                <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Não atribuído</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.user_id} value={user.user_id}>{user.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Data prevista de conclusão</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !formData.expected_completion_date && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.expected_completion_date
                      ? format(new Date(formData.expected_completion_date + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR })
                      : "Selecionar data"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={formData.expected_completion_date ? new Date(formData.expected_completion_date + 'T12:00:00') : undefined}
                    onSelect={(date) => handleInputChange('expected_completion_date', date ? format(date, 'yyyy-MM-dd') : null)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Links */}
          <div>
            <Label className="flex items-center gap-1">
              <LinkIcon className="h-3 w-3" />
              Links
            </Label>
            {(formData.links || []).map((link: IdeaLink, index: number) => (
              <div key={index} className="flex items-center gap-2 mt-1">
                <span className="text-sm truncate flex-1">{link.name}</span>
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline truncate max-w-[150px]">{link.url}</a>
                <Button type="button" variant="ghost" size="sm" onClick={() => handleRemoveLink(index)}>
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ))}
            <div className="flex items-end gap-2 mt-2">
              <div className="flex-1">
                <Input placeholder="Nome do link" value={newLinkName} onChange={(e) => setNewLinkName(e.target.value)} className="text-sm" />
              </div>
              <div className="flex-1">
                <Input placeholder="URL" value={newLinkUrl} onChange={(e) => setNewLinkUrl(e.target.value)} className="text-sm" />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleAddLink} disabled={!newLinkUrl.trim()}>
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Anexo Existente */}
          {idea.attachment_url && (
            <div>
              <Label>Anexo Atual</Label>
              <div className="flex items-center gap-2 p-2 border rounded-lg bg-muted/50">
                {(() => {
                  const AttachmentIcon = getAttachmentIcon(idea.attachment_url);
                  return <AttachmentIcon className="h-4 w-4 text-muted-foreground" />;
                })()}
                <span className="text-sm flex-1 truncate">{idea.attachment_url.split('/').pop()}</span>
                <Button type="button" variant="ghost" size="sm" onClick={() => window.open(idea.attachment_url!, '_blank')}>
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          <div>
            <Label>{idea.attachment_url ? 'Substituir Anexo' : 'Adicionar Anexo'} (Imagem ou PDF)</Label>
            <div className="flex items-center gap-2">
              <Input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="flex-1" />
              {file && <Button type="button" variant="ghost" size="sm" onClick={() => setFile(null)}><X className="h-4 w-4" /></Button>}
            </div>
            {file && <p className="text-sm text-muted-foreground mt-1">{file.name} ({(file.size / 1024).toFixed(2)} KB)</p>}
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" type="button" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={updateIdeaMutation.isPending}>
              {updateIdeaMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Salvar Alterações
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
