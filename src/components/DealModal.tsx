import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useUsers } from "@/hooks/useUsers";
import { useClients } from "@/hooks/useClients";

interface MonetizacaoDeal {
  id?: string;
  nome: string | null;
  client_id?: string | null;
  data_account_planning?: string | null;
  data_mao_levantada?: string | null;
  data_proposta_enviada?: string | null;
  data_deadline?: string | null;
  data_ganho?: string | null;
  data_finalizacao_ot?: string | null;
  observacoes?: string | null;
  produtos?: string[] | null;
  fee_value?: number | null;
  ot_value?: number | null;
  variavel_percent?: number | null;
  tipo_pagamento?: "Recorrente" | "OT" | null;
  tipo_monetizacao?: "Variável" | "Stack Digital" | "Recorrente" | "One Time" | null;
  closer_id?: string | null;
  responsavel_id?: string | null;
  motivo_perda?: string | null;
  step?: "Saber" | "Ter" | "Executar" | "Potencializar" | null;
  status?: string | null;
}

interface MonetizacaoColumn {
  id: string;
  title: string;
  order_index: number;
}

interface DealModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (deal: Partial<MonetizacaoDeal>, columnId?: string) => void;
  deal?: MonetizacaoDeal | null;
  columns: MonetizacaoColumn[];
  selectedColumnId?: string;
}

const PRODUTOS = [
  "EE",
  "EC",
  "LP",
  "Site",
  "Ecommerce",
  "Blog",
  "Meta Ads",
  "Google Ads",
  "Growth",
  "Criativos",
  "Social Media",
  "ISAAS",
  "SDR IA",
  "LinkedIn Ads",
  "CRM",
  "Stack",
];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const isValidUuid = (value?: string | null): value is string => Boolean(value && UUID_PATTERN.test(value));

const normalizeUuid = (value?: string | null) => (isValidUuid(value) ? value : undefined);

const sanitizeDealFormData = (data?: Partial<MonetizacaoDeal> | null): Partial<MonetizacaoDeal> => {
  const { client: _client, responsavel: _responsavel, ...rest } = ((data ?? {}) as Partial<MonetizacaoDeal> & {
    client?: unknown;
    responsavel?: unknown;
  });

  return {
    ...rest,
    client_id: normalizeUuid(rest.client_id),
    closer_id: normalizeUuid(rest.closer_id),
    responsavel_id: normalizeUuid(rest.responsavel_id),
  };
};

export const DealModal = ({ open, onClose, onSave, deal, columns, selectedColumnId }: DealModalProps) => {
  const { data: users = [] } = useUsers();
  const { data: clients = [] } = useClients();

  const systemUsers = users.filter((user) => !user.isClient);

  const [selectedColumn, setSelectedColumn] = useState<string>(selectedColumnId || "");
  const [formData, setFormData] = useState<Partial<MonetizacaoDeal>>({
    nome: "",
    client_id: undefined,
    data_account_planning: undefined,
    data_mao_levantada: undefined,
    data_proposta_enviada: undefined,
    data_deadline: undefined,
    data_ganho: undefined,
    data_finalizacao_ot: undefined,
    observacoes: "",
    produtos: [],
    fee_value: 0,
    ot_value: 0,
    variavel_percent: 0,
    tipo_pagamento: undefined,
    tipo_monetizacao: undefined,
    closer_id: undefined,
    responsavel_id: undefined,
    motivo_perda: "",
    step: undefined,
  });

  useEffect(() => {
    const fallbackColumnId =
      (isValidUuid(selectedColumnId) ? selectedColumnId : undefined) ||
      (deal?.status ? columns.find((column) => column.title === deal.status)?.id : undefined) ||
      columns[0]?.id ||
      "";

    if (deal) {
      setFormData(sanitizeDealFormData(deal));
      setSelectedColumn(fallbackColumnId);
      return;
    }

    setFormData({
      nome: "",
      client_id: undefined,
      produtos: [],
      fee_value: 0,
      ot_value: 0,
      variavel_percent: 0,
      observacoes: "",
      motivo_perda: "",
      tipo_pagamento: undefined,
      tipo_monetizacao: undefined,
      closer_id: undefined,
      responsavel_id: undefined,
      step: undefined,
      data_account_planning: undefined,
      data_mao_levantada: undefined,
      data_proposta_enviada: undefined,
      data_deadline: undefined,
      data_ganho: undefined,
      data_finalizacao_ot: undefined,
    });
    setSelectedColumn(fallbackColumnId);
  }, [deal, open, selectedColumnId, columns]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(sanitizeDealFormData(formData), normalizeUuid(selectedColumn));
  };

  const toggleProduto = (produto: string) => {
    const currentProdutos = formData.produtos || [];
    if (currentProdutos.includes(produto)) {
      setFormData({
        ...formData,
        produtos: currentProdutos.filter((p) => p !== produto),
      });
    } else {
      setFormData({
        ...formData,
        produtos: [...currentProdutos, produto],
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{deal ? "Editar Deal" : "Novo Deal"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="nome">Nome *</Label>
            <Input
              id="nome"
              value={formData.nome || ""}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              required
            />
          </div>

          <div>
            <Label htmlFor="column">Status *</Label>
            <Select value={selectedColumn} onValueChange={setSelectedColumn} required>
              <SelectTrigger id="column">
                <SelectValue placeholder="Selecione o status" />
              </SelectTrigger>
              <SelectContent>
                {columns.map((column) => (
                  <SelectItem key={column.id} value={column.id}>
                    {column.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="client_id">Cliente</Label>
            <Select
              value={formData.client_id || "none"}
              onValueChange={(value) => {
                const clientId = value === "none" ? undefined : normalizeUuid(value);
                setFormData({ ...formData, client_id: clientId });
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o cliente" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="data_account_planning">Data Account Planning</Label>
              <Input
                id="data_account_planning"
                type="date"
                value={formData.data_account_planning || ""}
                onChange={(e) => setFormData({ ...formData, data_account_planning: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="data_mao_levantada">Data Mão Levantada</Label>
              <Input
                id="data_mao_levantada"
                type="date"
                value={formData.data_mao_levantada || ""}
                onChange={(e) => setFormData({ ...formData, data_mao_levantada: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="data_proposta_enviada">Data Proposta Enviada</Label>
              <Input
                id="data_proposta_enviada"
                type="date"
                value={formData.data_proposta_enviada || ""}
                onChange={(e) => setFormData({ ...formData, data_proposta_enviada: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="data_deadline">Data Deadline</Label>
              <Input
                id="data_deadline"
                type="date"
                value={formData.data_deadline || ""}
                onChange={(e) => setFormData({ ...formData, data_deadline: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="data_ganho">Data Ganho</Label>
              <Input
                id="data_ganho"
                type="date"
                value={formData.data_ganho || ""}
                onChange={(e) => setFormData({ ...formData, data_ganho: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="data_finalizacao_ot">Data Finalização OT</Label>
              <Input
                id="data_finalizacao_ot"
                type="date"
                value={formData.data_finalizacao_ot || ""}
                onChange={(e) => setFormData({ ...formData, data_finalizacao_ot: e.target.value })}
              />
            </div>
          </div>

          <div>
            <Label>Produtos</Label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {PRODUTOS.map((produto) => (
                <div key={produto} className="flex items-center space-x-2">
                  <Checkbox
                    id={produto}
                    checked={formData.produtos?.includes(produto)}
                    onCheckedChange={() => toggleProduto(produto)}
                  />
                  <label htmlFor={produto} className="text-sm cursor-pointer">
                    {produto}
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <Label htmlFor="fee_value">Fee (BRL)</Label>
              <Input
                id="fee_value"
                type="number"
                step="0.01"
                value={formData.fee_value || 0}
                onChange={(e) => setFormData({ ...formData, fee_value: parseFloat(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="ot_value">OT (BRL)</Label>
              <Input
                id="ot_value"
                type="number"
                step="0.01"
                value={formData.ot_value || 0}
                onChange={(e) => setFormData({ ...formData, ot_value: parseFloat(e.target.value) })}
              />
            </div>
            <div>
              <Label htmlFor="variavel_percent">Variável (%)</Label>
              <Input
                id="variavel_percent"
                type="number"
                step="0.01"
                value={formData.variavel_percent || 0}
                onChange={(e) => setFormData({ ...formData, variavel_percent: parseFloat(e.target.value) })}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="tipo_pagamento">Tipo de Pagamento</Label>
            <Select
              value={formData.tipo_pagamento || ""}
              onValueChange={(value) => setFormData({ ...formData, tipo_pagamento: value as "Recorrente" | "OT" })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Recorrente">Recorrente</SelectItem>
                <SelectItem value="OT">OT</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="step">STEP</Label>
            <Select
              value={formData.step || ""}
              onValueChange={(value) =>
                setFormData({ ...formData, step: value as "Saber" | "Ter" | "Executar" | "Potencializar" })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o STEP" />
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
            <Label htmlFor="tipo_monetizacao">Tipo de Monetização *</Label>
            <Select
              value={formData.tipo_monetizacao || ""}
              onValueChange={(value) =>
                setFormData({ ...formData, tipo_monetizacao: value as "Variável" | "Stack Digital" | "Recorrente" | "One Time" })
              }
              required
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Variável">Variável</SelectItem>
                <SelectItem value="Stack Digital">Stack Digital</SelectItem>
                <SelectItem value="Recorrente">Recorrente</SelectItem>
                <SelectItem value="One Time">One Time</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="closer_id">Closer</Label>
              <Select
                value={formData.closer_id || "none"}
                onValueChange={(value) => setFormData({ ...formData, closer_id: value === "none" ? undefined : normalizeUuid(value) })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o closer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  {systemUsers.map((user) => (
                    <SelectItem key={user.user_id} value={user.user_id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="responsavel_id">Responsável</Label>
              <Select
                value={formData.responsavel_id || "none"}
                onValueChange={(value) =>
                  setFormData({ ...formData, responsavel_id: value === "none" ? undefined : normalizeUuid(value) })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o responsável" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Nenhum</SelectItem>
                  {systemUsers.map((user) => (
                    <SelectItem key={user.user_id} value={user.user_id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label htmlFor="motivo_perda">Motivo de Perda</Label>
            <Input
              id="motivo_perda"
              value={formData.motivo_perda || ""}
              onChange={(e) => setFormData({ ...formData, motivo_perda: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="observacoes">Observações</Label>
            <Textarea
              id="observacoes"
              value={formData.observacoes || ""}
              onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex gap-2 justify-end">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">{deal ? "Salvar" : "Criar"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};