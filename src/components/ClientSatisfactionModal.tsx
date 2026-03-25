import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClients } from "@/hooks/useClients";
import { ClientSatisfaction, MhsType } from "@/types/satisfaction";

interface ClientSatisfactionModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  satisfaction?: ClientSatisfaction;
  onSave: (data: Omit<ClientSatisfaction, "id" | "created_at" | "updated_at">) => void;
}

const mhsOptions: { value: MhsType; label: string }[] = [
  { value: "muito_desapontado", label: "Muito Desapontado" },
  { value: "pouco_desapontado", label: "Pouco Desapontado" },
  { value: "nada_desapontado", label: "Nada Desapontado" },
  { value: "indiferente", label: "Indiferente" },
];

export function ClientSatisfactionModal({ open, onOpenChange, satisfaction, onSave }: ClientSatisfactionModalProps) {
  const { data: clients = [] } = useClients();
  const [formData, setFormData] = useState<{
    client_id: string;
    survey_date: string;
    nps: number | null;
    mhs: MhsType | null;
    csat_atendimento: number | null;
    csat_campanhas: number | null;
    csat_copys: number | null;
    csat_designs: number | null;
    csat_prazos: number | null;
    csat_resultados: number | null;
  }>({
    client_id: "",
    survey_date: "",
    nps: null,
    mhs: null,
    csat_atendimento: null,
    csat_campanhas: null,
    csat_copys: null,
    csat_designs: null,
    csat_prazos: null,
    csat_resultados: null,
  });

  useEffect(() => {
    if (satisfaction) {
      setFormData({
        client_id: satisfaction.client_id,
        survey_date: satisfaction.survey_date,
        nps: satisfaction.nps,
        mhs: satisfaction.mhs,
        csat_atendimento: satisfaction.csat_atendimento,
        csat_campanhas: satisfaction.csat_campanhas,
        csat_copys: satisfaction.csat_copys,
        csat_designs: satisfaction.csat_designs,
        csat_prazos: satisfaction.csat_prazos,
        csat_resultados: satisfaction.csat_resultados,
      });
    } else {
      setFormData({
        client_id: "",
        survey_date: new Date().toISOString().split("T")[0],
        nps: null,
        mhs: null,
        csat_atendimento: null,
        csat_campanhas: null,
        csat_copys: null,
        csat_designs: null,
        csat_prazos: null,
        csat_resultados: null,
      });
    }
  }, [satisfaction, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{satisfaction ? "Editar" : "Adicionar"} Pesquisa de Satisfação</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Cliente *</Label>
              <Select value={formData.client_id} onValueChange={(value) => setFormData({ ...formData, client_id: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o cliente" />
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
              <Label>Data *</Label>
              <Input
                type="date"
                value={formData.survey_date}
                onChange={(e) => setFormData({ ...formData, survey_date: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>NPS (0-10)</Label>
              <Input
                type="number"
                min="0"
                max="10"
                value={formData.nps ?? ""}
                onChange={(e) => setFormData({ ...formData, nps: e.target.value ? parseInt(e.target.value) : null })}
                placeholder="Opcional"
              />
            </div>

            <div className="space-y-2">
              <Label>MHS</Label>
              <Select value={formData.mhs ?? ""} onValueChange={(value: MhsType) => setFormData({ ...formData, mhs: value as MhsType })}>
                <SelectTrigger>
                  <SelectValue placeholder="Opcional" />
                </SelectTrigger>
                <SelectContent>
                  {mhsOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>CSAT (0-5)</Label>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Atendimento</Label>
                <Input
                  type="number"
                  min="0"
                  max="5"
                  value={formData.csat_atendimento ?? ""}
                  onChange={(e) => setFormData({ ...formData, csat_atendimento: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Campanhas</Label>
                <Input
                  type="number"
                  min="0"
                  max="5"
                  value={formData.csat_campanhas ?? ""}
                  onChange={(e) => setFormData({ ...formData, csat_campanhas: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Copys</Label>
                <Input
                  type="number"
                  min="0"
                  max="5"
                  value={formData.csat_copys ?? ""}
                  onChange={(e) => setFormData({ ...formData, csat_copys: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Designs</Label>
                <Input
                  type="number"
                  min="0"
                  max="5"
                  value={formData.csat_designs ?? ""}
                  onChange={(e) => setFormData({ ...formData, csat_designs: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Prazos</Label>
                <Input
                  type="number"
                  min="0"
                  max="5"
                  value={formData.csat_prazos ?? ""}
                  onChange={(e) => setFormData({ ...formData, csat_prazos: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Opcional"
                />
              </div>
              <div className="space-y-2">
                <Label className="text-sm text-muted-foreground">Resultados</Label>
                <Input
                  type="number"
                  min="0"
                  max="5"
                  value={formData.csat_resultados ?? ""}
                  onChange={(e) => setFormData({ ...formData, csat_resultados: e.target.value ? parseInt(e.target.value) : null })}
                  placeholder="Opcional"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit">Salvar</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
