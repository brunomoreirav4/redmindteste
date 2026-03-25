import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { format, addDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCalendarShares } from "@/hooks/useCalendarShares";
import { useToast } from "@/hooks/use-toast";

interface ShareCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: any[];
}

export function ShareCalendarModal({ isOpen, onClose, clients }: ShareCalendarModalProps) {
  const [selectedClientId, setSelectedClientId] = useState("");
  const [expiresAt, setExpiresAt] = useState<Date | undefined>(addDays(new Date(), 30));
  const [shareLink, setShareLink] = useState("");
  const [copied, setCopied] = useState(false);
  
  const { createShare } = useCalendarShares();
  const { toast } = useToast();

  const handleCreateShare = async () => {
    if (!selectedClientId) {
      toast({
        title: "Erro",
        description: "Selecione um cliente",
        variant: "destructive",
      });
      return;
    }

    try {
      const share = await createShare(
        selectedClientId,
        expiresAt ? expiresAt.toISOString() : undefined
      );
      
      const link = `${window.location.origin}/calendar-share/${(share as any).share_token}`;
      setShareLink(link);
    } catch (error) {
      console.error('Erro ao criar compartilhamento:', error);
    }
  };

  const copyToClipboard = async () => {
    if (shareLink) {
      await navigator.clipboard.writeText(shareLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Sucesso",
        description: "Link copiado para a área de transferência",
      });
    }
  };

  const handleClose = () => {
    setSelectedClientId("");
    setExpiresAt(addDays(new Date(), 30));
    setShareLink("");
    setCopied(false);
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Compartilhar Calendário Editorial</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="client">Cliente</Label>
            <Select value={selectedClientId} onValueChange={setSelectedClientId}>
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
            <Label>Data de Expiração (opcional)</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !expiresAt && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {expiresAt ? (
                    format(expiresAt, "PPP", { locale: ptBR })
                  ) : (
                    <span>Nunca expira</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={expiresAt}
                  onSelect={setExpiresAt}
                  initialFocus
                  className={cn("p-3 pointer-events-auto")}
                  disabled={(date) => date < new Date()}
                />
              </PopoverContent>
            </Popover>
          </div>

          {shareLink ? (
            <div className="space-y-2">
              <Label>Link do Calendário</Label>
              <div className="flex gap-2">
                <Input value={shareLink} readOnly className="flex-1" />
                <Button 
                  variant="outline" 
                  size="icon"
                  onClick={copyToClipboard}
                  className="shrink-0"
                >
                  {copied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                O cliente poderá visualizar e aprovar todos os posts do calendário através deste link.
              </p>
            </div>
          ) : (
            <Button onClick={handleCreateShare} className="w-full">
              Gerar Link de Compartilhamento
            </Button>
          )}

          <div className="flex justify-end gap-2 pt-4">
            <Button variant="outline" onClick={handleClose}>
              {shareLink ? "Fechar" : "Cancelar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}