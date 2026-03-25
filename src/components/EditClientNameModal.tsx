import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUpdateClient } from "@/hooks/useClients";
import { Client } from "@/types/client";
import { toast } from "sonner";

interface EditClientNameModalProps {
  client: Client | null;
  isOpen: boolean;
  onClose: () => void;
}

export function EditClientNameModal({ client, isOpen, onClose }: EditClientNameModalProps) {
  const [name, setName] = useState("");
  const updateClient = useUpdateClient();

  // Update local state when client changes
  useEffect(() => {
    if (client) {
      setName(client.name);
    }
  }, [client]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!client || !name.trim()) {
      toast.error("Nome não pode estar vazio");
      return;
    }

    if (name.trim() === client.name) {
      toast.info("Nome não foi alterado");
      onClose();
      return;
    }

    try {
      await updateClient.mutateAsync({
        id: client.id,
        data: { name: name.trim() }
      });
      toast.success("Nome do cliente atualizado com sucesso!");
      onClose();
    } catch (error) {
      console.error("Erro ao atualizar cliente:", error);
      toast.error("Erro ao atualizar nome do cliente");
    }
  };

  const handleClose = () => {
    if (client) {
      setName(client.name);
    }
    onClose();
  };

  if (!client) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Editar Nome do Cliente</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="client-name">Nome do Cliente</Label>
            <Input
              id="client-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Digite o nome do cliente"
              maxLength={100}
              required
            />
          </div>
          
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={handleClose}>
              Cancelar
            </Button>
            <Button 
              type="submit" 
              disabled={updateClient.isPending || !name.trim()}
            >
              {updateClient.isPending ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}