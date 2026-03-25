import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useCreateClient } from "@/hooks/useClients";
import { useLeads } from "@/hooks/useLeads";
import type { Lead } from "@/hooks/useLeads";
import type { ClientType } from "@/types/client";

interface ConvertLeadToClientModalProps {
  open: boolean;
  onClose: () => void;
  lead: Lead | null;
}

export const ConvertLeadToClientModal = ({ open, onClose, lead }: ConvertLeadToClientModalProps) => {
  const { toast } = useToast();
  const createClientMutation = useCreateClient();
  const { updateLead, linkLeadToClient } = useLeads();
  const [loading, setLoading] = useState(false);
  const [clientData, setClientData] = useState({
    name: lead?.empresa || '',
    manager: lead?.nome || '',
    type: 'Saber' as ClientType,
    status: 'Ativo' as const,
    metas: '',
    diferenciais: '',
    publico_alvo: '',
    info_gerais: `Convertido do lead: ${lead?.empresa || ''}\nOrigem: ${lead?.origin || ''}\nSegmento: ${lead?.segmento || ''}`,
    resultados_esperados: '',
    swot_cenario: '',
    vende: '',
    verba_midia: '',
    fee_value: lead?.valor_venda || 0,
    escopo_value: 0,
    logo_url: '',
    ekyte_workspace_id: ''
  });

  const handleInputChange = (field: string, value: any) => {
    setClientData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;

    setLoading(true);

    try {
      // Criar o cliente
      const newClient = await createClientMutation.mutateAsync(clientData);
      
      if (newClient) {
        // Vincular o lead ao cliente criado
        await linkLeadToClient(lead.id, newClient.id);
        
        // Garantir que o status do lead está como "Ganho"
        await updateLead(lead.id, {
          status: 'Ganho'
        });
        
        toast({
          title: "Lead convertido com sucesso!",
          description: `${lead.empresa} foi convertido em cliente.`,
        });
        
        onClose();
      }
    } catch (error) {
      toast({
        title: "Erro ao converter lead",
        description: "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (!lead) return null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Converter Lead em Cliente</DialogTitle>
          <DialogDescription>
            Converter "{lead.empresa}" de lead para cliente
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="name">Nome da Empresa *</Label>
              <Input
                id="name"
                value={clientData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                required
              />
            </div>
            <div>
              <Label htmlFor="manager">Gestor/Responsável</Label>
              <Input
                id="manager"
                value={clientData.manager}
                onChange={(e) => handleInputChange('manager', e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="type">Tipo de Cliente</Label>
              <Select 
                value={clientData.type} 
                onValueChange={(value) => handleInputChange('type', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Saber">Saber</SelectItem>
                  <SelectItem value="Ter">Ter</SelectItem>
                  <SelectItem value="Executar">Executar</SelectItem>
                  <SelectItem value="Potencializar">Potencializar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="status">Status</Label>
              <Select 
                value={clientData.status} 
                onValueChange={(value) => handleInputChange('status', value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Ativo">Ativo</SelectItem>
                  <SelectItem value="Inativo">Inativo</SelectItem>
                  <SelectItem value="Pausado">Pausado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="fee_value">Valor Fee (do Lead)</Label>
              <Input
                id="fee_value"
                type="number"
                step="0.01"
                value={clientData.fee_value}
                onChange={(e) => handleInputChange('fee_value', parseFloat(e.target.value) || 0)}
                disabled
              />
            </div>
            <div>
              <Label htmlFor="escopo_value">Valor Escopo</Label>
              <Input
                id="escopo_value"
                type="number"
                step="0.01"
                value={clientData.escopo_value}
                onChange={(e) => handleInputChange('escopo_value', parseFloat(e.target.value) || 0)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="metas">Metas e Objetivos</Label>
            <Textarea
              id="metas"
              value={clientData.metas}
              onChange={(e) => handleInputChange('metas', e.target.value)}
              placeholder="Descreva as metas e objetivos do cliente"
            />
          </div>

          <div>
            <Label htmlFor="publico_alvo">Público Alvo</Label>
            <Textarea
              id="publico_alvo"
              value={clientData.publico_alvo}
              onChange={(e) => handleInputChange('publico_alvo', e.target.value)}
              placeholder="Descreva o público alvo do cliente"
            />
          </div>

          <div>
            <Label htmlFor="info_gerais">Informações Gerais</Label>
            <Textarea
              id="info_gerais"
              value={clientData.info_gerais}
              onChange={(e) => handleInputChange('info_gerais', e.target.value)}
              placeholder="Informações gerais sobre o cliente"
            />
          </div>

          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Convertendo..." : "Converter em Cliente"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};