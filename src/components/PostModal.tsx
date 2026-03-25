import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface PostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (postData: any) => void;
  clients: any[];
  defaultClientId?: string;
}

export function PostModal({ isOpen, onClose, onSave, clients, defaultClientId }: PostModalProps) {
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
    client_id: defaultClientId || '',
    status: 'draft'
  });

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      scheduled_date: format(formData.scheduled_date, 'yyyy-MM-dd')
    });
    setFormData({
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
      client_id: defaultClientId || '',
      status: 'draft'
    });
  };

  const handleClose = () => {
    setFormData({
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
      client_id: defaultClientId || '',
      status: 'draft'
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Novo Post</DialogTitle>
        </DialogHeader>
        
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

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="campaign">Campanha</Label>
              <Input
                id="campaign"
                value={formData.campaign}
                onChange={(e) => setFormData({...formData, campaign: e.target.value})}
                placeholder="Nome da campanha"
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

            <div className="space-y-2">
              <Label htmlFor="editorial_theme">Tema Editorial</Label>
              <Input
                id="editorial_theme"
                value={formData.editorial_theme}
                onChange={(e) => setFormData({...formData, editorial_theme: e.target.value})}
                placeholder="Tema ou categoria"
              />
            </div>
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
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button type="submit">
              Criar Post
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}