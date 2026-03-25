import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useClients } from "@/hooks/useClients";
import { useCreateInsight, useUpdateInsight, useUpdateInsightMetrics, SocialMediaInsight } from "@/hooks/useSocialMediaInsights";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

const SOCIAL_NETWORKS = [
  { value: 'Instagram', label: 'Instagram' },
  { value: 'TikTok', label: 'TikTok' },
  { value: 'LinkedIn', label: 'LinkedIn' },
  { value: 'YouTube', label: 'YouTube' },
];

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editInsight?: SocialMediaInsight | null;
  mode?: 'create' | 'edit' | 'metrics';
}

export function InsightFormModal({ isOpen, onClose, editInsight, mode = 'create' }: Props) {
  const { user } = useAuth();
  const { data: clients = [] } = useClients();
  const createInsight = useCreateInsight();
  const updateInsight = useUpdateInsight();
  const updateMetrics = useUpdateInsightMetrics();

  const [postLink, setPostLink] = useState("");
  const [clientId, setClientId] = useState("");
  const [postDate, setPostDate] = useState<Date | undefined>(new Date());
  const [postTime, setPostTime] = useState("12:00");
  const [objective, setObjective] = useState("");
  const [contentType, setContentType] = useState("");
  const [postFormat, setPostFormat] = useState("");
  const [centralTheme, setCentralTheme] = useState("");
  const [socialNetwork, setSocialNetwork] = useState("Instagram");
  const [youtubeType, setYoutubeType] = useState("Shorts");
  const [clientSearch, setClientSearch] = useState("");
  const [clientPopoverOpen, setClientPopoverOpen] = useState(false);

  // Metrics
  const [followersCount, setFollowersCount] = useState("");
  const [commentsCount, setCommentsCount] = useState("");
  const [savesCount, setSavesCount] = useState("");
  const [sharesCount, setSharesCount] = useState("");

  useEffect(() => {
    if (editInsight && (mode === 'edit' || mode === 'metrics')) {
      setPostLink(editInsight.post_link || "");
      setClientId(editInsight.client_id || "");
      setPostDate(editInsight.post_date ? parseISO(editInsight.post_date) : new Date());
      setPostTime(editInsight.post_time?.slice(0, 5) || "12:00");
      setObjective(editInsight.objective || "");
      setContentType(editInsight.content_type || "");
      setPostFormat(editInsight.format || "");
      setCentralTheme(editInsight.central_theme || "");
      setSocialNetwork(editInsight.social_network || "Instagram");
      setYoutubeType(editInsight.youtube_type || "Shorts");
      setFollowersCount(editInsight.followers_count?.toString() || "");
      setCommentsCount(editInsight.comments_count?.toString() || "");
      setSavesCount(editInsight.saves_count?.toString() || "");
      setSharesCount(editInsight.shares_count?.toString() || "");
    }
  }, [editInsight, mode]);

  useEffect(() => {
    if (!isOpen) {
      setPostLink("");
      setClientId("");
      setPostDate(new Date());
      setPostTime("12:00");
      setObjective("");
      setContentType("");
      setPostFormat("");
      setCentralTheme("");
      setSocialNetwork("Instagram");
      setYoutubeType("Shorts");
      setFollowersCount("");
      setCommentsCount("");
      setSavesCount("");
      setSharesCount("");
    }
  }, [isOpen]);

  const filteredClients = clients
    .filter(c => c.status === 'Ativo')
    .filter(c => c.name.toLowerCase().includes(clientSearch.toLowerCase()));

  const handleSubmitCreate = async () => {
    if (!postLink || !clientId || !postDate || !objective || !contentType || !postFormat || !centralTheme || !user?.id) return;

    await createInsight.mutateAsync({
      post_link: postLink,
      responsible_user_id: user.id,
      client_id: clientId,
      post_date: format(postDate, 'yyyy-MM-dd'),
      post_time: postTime + ':00',
      objective,
      content_type: contentType,
      format: postFormat,
      central_theme: centralTheme,
      social_network: socialNetwork,
      youtube_type: socialNetwork === 'YouTube' ? youtubeType : null,
    });
    onClose();
  };

  const handleSubmitEdit = async () => {
    if (!editInsight || !postLink || !clientId || !postDate || !objective || !contentType || !postFormat || !centralTheme) return;

    await updateInsight.mutateAsync({
      id: editInsight.id,
      data: {
        post_link: postLink,
        client_id: clientId,
        post_date: format(postDate, 'yyyy-MM-dd'),
        post_time: postTime + ':00',
        objective,
        content_type: contentType,
        format: postFormat,
        central_theme: centralTheme,
        social_network: socialNetwork,
        youtube_type: socialNetwork === 'YouTube' ? youtubeType : null,
      },
    });
    onClose();
  };

  const handleSubmitMetrics = async () => {
    if (!editInsight) return;

    await updateMetrics.mutateAsync({
      id: editInsight.id,
      data: {
        followers_count: followersCount ? parseInt(followersCount) : null,
        comments_count: commentsCount ? parseInt(commentsCount) : null,
        saves_count: savesCount ? parseInt(savesCount) : null,
        shares_count: sharesCount ? parseInt(sharesCount) : null,
      },
    });
    onClose();
  };

  const usefulEngagement = (parseInt(commentsCount || "0") || 0) + (parseInt(savesCount || "0") || 0) + (parseInt(sharesCount || "0") || 0);

  const selectedClientName = clients.find(c => c.id === clientId)?.name;

  if (mode === 'metrics' && editInsight) {
    return (
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Métricas</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Post: {editInsight.client?.name} - {editInsight.central_theme}
            </p>

            <div className="space-y-2">
              <Label>Seguidores pelo post</Label>
              <Input type="number" value={followersCount} onChange={e => setFollowersCount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Comentários</Label>
              <Input type="number" value={commentsCount} onChange={e => setCommentsCount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Salvamentos</Label>
              <Input type="number" value={savesCount} onChange={e => setSavesCount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Compartilhamentos</Label>
              <Input type="number" value={sharesCount} onChange={e => setSharesCount(e.target.value)} placeholder="0" />
            </div>
            <div className="space-y-2">
              <Label>Engajamento Útil (automático)</Label>
              <Input type="number" value={usefulEngagement} disabled className="bg-muted" />
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={onClose}>Cancelar</Button>
              <Button onClick={handleSubmitMetrics} disabled={updateMetrics.isPending}>
                {updateMetrics.isPending ? "Salvando..." : "Salvar Métricas"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  const isEdit = mode === 'edit';
  const isPending = isEdit ? updateInsight.isPending : createInsight.isPending;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar Post" : "Registrar Post"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Link do Post *</Label>
            <Input value={postLink} onChange={e => setPostLink(e.target.value)} placeholder="https://instagram.com/p/..." />
          </div>

          <div className="space-y-2">
            <Label>Responsável</Label>
            <Input value={user?.email || ""} disabled className="bg-muted" />
          </div>

          <div className="space-y-2">
            <Label>Rede Social *</Label>
            <Select value={socialNetwork} onValueChange={setSocialNetwork}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                {SOCIAL_NETWORKS.map(n => (
                  <SelectItem key={n.value} value={n.value}>{n.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>


          <div className="space-y-2">
            <Label>Cliente *</Label>
            <Popover open={clientPopoverOpen} onOpenChange={setClientPopoverOpen}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start font-normal">
                  {selectedClientName || "Selecione um cliente..."}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0" align="start">
                <Command>
                  <CommandInput placeholder="Pesquisar cliente..." value={clientSearch} onValueChange={setClientSearch} />
                  <CommandList>
                    <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                    <CommandGroup>
                      {filteredClients.map(client => (
                        <CommandItem
                          key={client.id}
                          value={client.name}
                          onSelect={() => {
                            setClientId(client.id);
                            setClientPopoverOpen(false);
                          }}
                        >
                          {client.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Data do Post *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !postDate && "text-muted-foreground")}>
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {postDate ? format(postDate, "dd/MM/yyyy") : "Selecionar"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar mode="single" selected={postDate} onSelect={setPostDate} locale={ptBR} className="p-3 pointer-events-auto" />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>Horário *</Label>
              <Input type="time" value={postTime} onChange={e => setPostTime(e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label>Objetivo do Post *</Label>
            <Select value={objective} onValueChange={setObjective}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Seguidores">Seguidores</SelectItem>
                <SelectItem value="Engajamento">Engajamento</SelectItem>
                <SelectItem value="Alcance">Alcance</SelectItem>
                <SelectItem value="Venda">Venda</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Tipo de Conteúdo *</Label>
            <Select value={contentType} onValueChange={setContentType}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Topo">Topo</SelectItem>
                <SelectItem value="Meio">Meio</SelectItem>
                <SelectItem value="Fundo">Fundo</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Formato *</Label>
            <Select value={postFormat} onValueChange={setPostFormat}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Carrossel">Carrossel</SelectItem>
                <SelectItem value="Estático">Estático</SelectItem>
                <SelectItem value="Vídeo">Vídeo</SelectItem>
                <SelectItem value="Shorts">Shorts</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Tema Central *</Label>
            <Input value={centralTheme} onChange={e => setCentralTheme(e.target.value)} placeholder="Ex: Lançamento de produto" />
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button
              onClick={isEdit ? handleSubmitEdit : handleSubmitCreate}
              disabled={isPending || !postLink || !clientId || !postDate || !objective || !contentType || !postFormat || !centralTheme}
            >
              {isPending ? "Salvando..." : isEdit ? "Salvar Alterações" : "Registrar Post"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
