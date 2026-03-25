import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Loader2, Plus, X, CalendarIcon, Link as LinkIcon } from "lucide-react";
import { CreateIdeaData, IdeaLink } from "@/types/idea";
import { IDEA_STATUS, IDEA_PRIORITY } from "@/types/idea";
import { useCreateIdea } from "@/hooks/useIdeas";
import { useUsers } from "@/hooks/useUsers";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";

interface CreateIdeaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CreateIdeaModal = ({ isOpen, onClose }: CreateIdeaModalProps) => {
  const [formData, setFormData] = useState<CreateIdeaData>({
    title: '',
    description: '',
    status: 'ideia',
    priority: 'media',
    assigned_to: undefined,
    client_id: null,
    squad_id: null,
    expected_completion_date: null,
    links: [],
  });
  const [file, setFile] = useState<File | null>(null);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const createIdeaMutation = useCreateIdea();
  const { data: users = [] } = useUsers();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  const handleInputChange = (field: keyof CreateIdeaData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf'];
      if (!allowedTypes.includes(selectedFile.type)) {
        toast.error("Tipo de arquivo não suportado. Use imagens (JPG, PNG, GIF, WEBP) ou PDF.");
        return;
      }
      if (selectedFile.size > 10 * 1024 * 1024) {
        toast.error("Arquivo muito grande. O tamanho máximo é 10MB.");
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
      await createIdeaMutation.mutateAsync({ ideaData: formData, file: file || undefined });
      resetForm();
      onClose();
    } catch (error) {
      console.error('Erro ao criar ideia:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      status: 'ideia',
      priority: 'media',
      assigned_to: undefined,
      client_id: null,
      squad_id: null,
      expected_completion_date: null,
      links: [],
    });
    setFile(null);
    setNewLinkName('');
    setNewLinkUrl('');
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-primary flex items-center">
            <Plus className="h-5 w-5 mr-2" />
            Nova Ideia
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="title">Título</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => handleInputChange('title', e.target.value)}
              placeholder="Título da ideia"
            />
          </div>

          <div>
            <Label htmlFor="description">Descrição</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleInputChange('description', e.target.value)}
              placeholder="Descreva a ideia..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleInputChange('status', value)}
              >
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
              <Select
                value={formData.priority}
                onValueChange={(value) => handleInputChange('priority', value)}
              >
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
              <Select
                value={formData.client_id || "none"}
                onValueChange={(value) => handleInputChange('client_id', value === "none" ? null : value)}
              >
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
              <Select
                value={formData.squad_id || "none"}
                onValueChange={(value) => handleInputChange('squad_id', value === "none" ? null : value)}
              >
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
              <Select
                value={formData.assigned_to || "unassigned"}
                onValueChange={(value) => handleInputChange('assigned_to', value === "unassigned" ? undefined : value)}
              >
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
                  <Button
                    variant="outline"
                    className={cn("w-full justify-start text-left font-normal", !formData.expected_completion_date && "text-muted-foreground")}
                  >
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
            {(formData.links || []).map((link, index) => (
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
                <Input
                  placeholder="Nome do link"
                  value={newLinkName}
                  onChange={(e) => setNewLinkName(e.target.value)}
                  className="text-sm"
                />
              </div>
              <div className="flex-1">
                <Input
                  placeholder="URL"
                  value={newLinkUrl}
                  onChange={(e) => setNewLinkUrl(e.target.value)}
                  className="text-sm"
                />
              </div>
              <Button type="button" variant="outline" size="sm" onClick={handleAddLink} disabled={!newLinkUrl.trim()}>
                <Plus className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Anexo */}
          <div>
            <Label>Anexo (Imagem ou PDF)</Label>
            <div className="flex items-center gap-2">
              <Input type="file" accept="image/*,.pdf" onChange={handleFileChange} className="flex-1" />
              {file && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setFile(null)}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
            {file && <p className="text-sm text-muted-foreground mt-1">{file.name} ({(file.size / 1024).toFixed(2)} KB)</p>}
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" type="button" onClick={handleClose}>Cancelar</Button>
            <Button type="submit" disabled={createIdeaMutation.isPending}>
              {createIdeaMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Criar Ideia
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
