import { useState, useEffect, useMemo } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useClients } from "@/hooks/useClients";
import { ChurnRecord, ChurnProduto, ChurnTipo, ChurnStatus, ChurnMotivo } from "@/types/churnRecord";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn, formatDateForInput, prepareDateForDatabase } from "@/lib/utils";

interface ChurnRecordModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  churnRecord?: ChurnRecord;
  onSave: (data: Omit<ChurnRecord, "id" | "created_at" | "updated_at">) => void;
}

const produtoOptions: { value: ChurnProduto; label: string }[] = [
  { value: "saber", label: "Saber" },
  { value: "ter", label: "Ter" },
  { value: "executar", label: "Executar" },
  { value: "potencializar", label: "Potencializar" },
];

const tipoOptions: { value: ChurnTipo; label: string }[] = [
  { value: "churn", label: "Churn" },
  { value: "downsell", label: "Downsell" },
  { value: "churn_m0", label: "Churn M0" },
  { value: "reembolso", label: "Reembolso" },
];

const statusOptions: { value: ChurnStatus; label: string }[] = [
  { value: "realizado", label: "Realizado" },
  { value: "aviso_previo", label: "Aviso Prévio" },
  { value: "revertido", label: "Revertido" },
];

const motivoOptions: { value: ChurnMotivo; label: string }[] = [
  { value: "resultado", label: "Resultado" },
  { value: "relacionamento", label: "Relacionamento" },
  { value: "inadimplencia", label: "Inadimplência" },
];

export function ChurnRecordModal({ open, onOpenChange, churnRecord, onSave }: ChurnRecordModalProps) {
  const { data: clients = [] } = useClients();
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [formData, setFormData] = useState({
    client_id: "",
    data_solicitacao: "",
    data_ultimo_pagamento: "",
    data_finalizacao: "",
    produto: "saber" as ChurnProduto,
    tipo: "churn" as ChurnTipo,
    valor: 0,
    status: "realizado" as ChurnStatus,
    motivo: null as ChurnMotivo | null,
  });

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === formData.client_id),
    [clients, formData.client_id]
  );

  useEffect(() => {
    if (churnRecord) {
      setFormData({
        client_id: churnRecord.client_id,
        data_solicitacao: formatDateForInput(churnRecord.data_solicitacao),
        data_ultimo_pagamento: formatDateForInput(churnRecord.data_ultimo_pagamento),
        data_finalizacao: formatDateForInput(churnRecord.data_finalizacao),
        produto: churnRecord.produto,
        tipo: churnRecord.tipo,
        valor: churnRecord.valor,
        status: churnRecord.status,
        motivo: churnRecord.motivo,
      });
    } else {
      setFormData({
        client_id: "",
        data_solicitacao: new Date().toISOString().split("T")[0],
        data_ultimo_pagamento: "",
        data_finalizacao: "",
        produto: "saber",
        tipo: "churn",
        valor: 0,
        status: "realizado",
        motivo: null,
      });
    }
  }, [churnRecord, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Preparar datas para o banco, evitando problemas de timezone
    const normalizedData = {
      ...formData,
      data_solicitacao: prepareDateForDatabase(formData.data_solicitacao),
      data_ultimo_pagamento: prepareDateForDatabase(formData.data_ultimo_pagamento),
      data_finalizacao: prepareDateForDatabase(formData.data_finalizacao),
    };
    
    onSave(normalizedData as any);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{churnRecord ? "Editar" : "Adicionar"} Registro de Churn</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2 col-span-2">
              <Label>Cliente *</Label>
              <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={clientSearchOpen}
                    className="w-full justify-between"
                  >
                    {formData.client_id
                      ? selectedClient?.name
                      : "Selecione ou busque o cliente"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                  <Command>
                    <CommandInput placeholder="Buscar ou digitar cliente..." />
                    <CommandList>
                      <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                      <CommandGroup>
                        {clients.map((client) => (
                          <CommandItem
                            key={client.id}
                            value={`${client.name} ${client.id}`}
                            onSelect={() => {
                              setFormData({ ...formData, client_id: client.id });
                              setClientSearchOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                formData.client_id === client.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {client.name}
                            {clients.filter(c => c.name === client.name).length > 1 && (
                              <span className="ml-2 text-xs text-muted-foreground">
                                ({client.status})
                              </span>
                            )}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label>Data de Solicitação *</Label>
              <Input
                type="date"
                value={formData.data_solicitacao}
                onChange={(e) => setFormData({ ...formData, data_solicitacao: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Data do Último Pagamento</Label>
              <Input
                type="date"
                value={formData.data_ultimo_pagamento}
                onChange={(e) => setFormData({ ...formData, data_ultimo_pagamento: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Data da Finalização</Label>
              <Input
                type="date"
                value={formData.data_finalizacao}
                onChange={(e) => setFormData({ ...formData, data_finalizacao: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Produto *</Label>
              <Select value={formData.produto} onValueChange={(value: ChurnProduto) => setFormData({ ...formData, produto: value })} required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {produtoOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Tipo *</Label>
              <Select value={formData.tipo} onValueChange={(value: ChurnTipo) => setFormData({ ...formData, tipo: value })} required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {tipoOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Valor *</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formData.valor}
                onChange={(e) => setFormData({ ...formData, valor: parseFloat(e.target.value) || 0 })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label>Status *</Label>
              <Select value={formData.status} onValueChange={(value: ChurnStatus) => setFormData({ ...formData, status: value })} required>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Motivo</Label>
              <Select value={formData.motivo || "none"} onValueChange={(value) => setFormData({ ...formData, motivo: value === "none" ? null : value as ChurnMotivo })}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o motivo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  {motivoOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
