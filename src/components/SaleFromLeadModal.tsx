import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { useToast } from "@/hooks/use-toast";
import { useLeads } from "@/hooks/useLeads";
import { useClients } from "@/hooks/useClients";
import { Search } from "lucide-react";

interface SaleFromLeadModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (saleData: any) => Promise<void>;
  preselectedLeadId?: string | null;
}

export function SaleFromLeadModal({ open, onClose, onSuccess, preselectedLeadId }: SaleFromLeadModalProps) {
  const { toast } = useToast();
  const { leads, updateLead } = useLeads();
  const { data: clients = [] } = useClients();
  const [loading, setLoading] = useState(false);
  const [searchClientTerm, setSearchClientTerm] = useState('');
  const [showClientSearch, setShowClientSearch] = useState(false);

  const [formData, setFormData] = useState<any>({
    lead_id: undefined,
    client_id: undefined,
    client_name: "",
    cnpj: "",
    stakeholder_name: "",
    stakeholder_phone: "",
    escopo_value: "",
    fee_value: "",
    produtos: [], // Array de produtos
    forma_pagamento: undefined,
    data_venda: new Date().toISOString().split('T')[0], // Data atual por padrão
  });

  const [isInitialized, setIsInitialized] = useState(false);

  // Pré-selecionar lead quando preselectedLeadId é fornecido
  useEffect(() => {
    if (preselectedLeadId && open && !isInitialized) {
      const selectedLead = leads.find(l => l.id === preselectedLeadId);
      // Apenas inicializar uma vez quando o modal abre
      setFormData({
        lead_id: preselectedLeadId,
        client_id: undefined,
        client_name: selectedLead?.empresa || "",
        cnpj: "",
        stakeholder_name: selectedLead?.nome || "",
        stakeholder_phone: "",
        escopo_value: "",
        fee_value: "",
        produtos: [],
        forma_pagamento: undefined,
        data_venda: new Date().toISOString().split('T')[0],
        valor_lead: selectedLead?.valor_lead || 0,
        sdr: selectedLead?.sdr || "",
        bdr: selectedLead?.bdr || "",
      });
      setIsInitialized(true);
    } else if (!open) {
      // Resetar form quando modal fechar
      setFormData({
        lead_id: undefined,
        client_id: undefined,
        client_name: "",
        cnpj: "",
        stakeholder_name: "",
        stakeholder_phone: "",
        escopo_value: "",
        fee_value: "",
        produtos: [],
        forma_pagamento: undefined,
        data_venda: new Date().toISOString().split('T')[0],
        valor_lead: 0,
        sdr: "",
        bdr: "",
      });
      setIsInitialized(false);
    }
  }, [preselectedLeadId, open, leads, isInitialized]);

  // Mostrar todos os leads (incluindo Ganho para casos onde a venda não foi salva)
  const availableLeads = leads;

  const leadOptions: ComboboxOption[] = availableLeads.map(lead => ({
    value: lead.id,
    label: `${lead.empresa} - ${lead.nome}${lead.status === 'Ganho' ? ' (Ganho)' : ''}`,
  }));

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchClientTerm.toLowerCase())
  );

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleProdutoToggle = (produto: string) => {
    setFormData((prev: any) => {
      const produtos = prev.produtos || [];
      if (produtos.includes(produto)) {
        return { ...prev, produtos: produtos.filter((p: string) => p !== produto) };
      } else {
        return { ...prev, produtos: [...produtos, produto] };
      }
    });
  };

  const handleLeadSelect = (leadId: string) => {
    const selectedLead = leads.find(l => l.id === leadId);
    if (selectedLead) {
      setFormData((prev: any) => ({
        ...prev,
        lead_id: leadId,
        client_name: selectedLead.empresa,
        cnpj: prev.cnpj || "",
        valor_lead: selectedLead.valor_lead || 0,
        sdr: selectedLead.sdr || "",
        bdr: selectedLead.bdr || "",
      }));
    }
  };

  const handleSelectClient = (clientId: string) => {
    const selectedClient = clients.find(c => c.id === clientId);
    console.log('Cliente selecionado:', selectedClient);
    if (selectedClient) {
      const hasClientData = selectedClient.cnpj || selectedClient.stakeholder_name || selectedClient.stakeholder_phone;
      
      setFormData((prev: any) => ({
        ...prev,
        client_id: clientId,
        client_name: selectedClient.name,
        cnpj: selectedClient.cnpj ?? prev.cnpj ?? "",
        stakeholder_name: selectedClient.stakeholder_name ?? prev.stakeholder_name ?? "",
        stakeholder_phone: selectedClient.stakeholder_phone ?? prev.stakeholder_phone ?? "",
      }));
      setShowClientSearch(false);
      setSearchClientTerm('');
      
      if (hasClientData) {
        toast({
          title: "Dados preenchidos",
          description: "Informações do cliente foram carregadas automaticamente.",
        });
      } else {
        toast({
          title: "Cliente selecionado",
          description: "Este cliente não possui CNPJ, stakeholder ou telefone cadastrados.",
        });
      }
    }
  };

  const handleCreateNewClient = () => {
    if (searchClientTerm.trim()) {
      setFormData((prev: any) => ({
        ...prev,
        client_id: undefined,
        client_name: searchClientTerm.trim(),
      }));
      setShowClientSearch(false);
      setSearchClientTerm('');
      toast({
        title: "Novo cliente",
        description: "Um novo cliente será criado com este nome.",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      console.log('Form data:', formData);
      
      if (!formData.lead_id) {
        toast({
          title: "Lead obrigatório",
          description: "Selecione um lead para registrar a venda.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      const escopoMissing = formData.escopo_value === '' || formData.escopo_value === undefined || formData.escopo_value === null;
      const feeMissing = formData.fee_value === '' || formData.fee_value === undefined || formData.fee_value === null;
      const produtosMissing = !formData.produtos || formData.produtos.length === 0;
      const pagamentoMissing = !formData.forma_pagamento;
      const dataMissing = !formData.data_venda;
      
      console.log('Validation:', { escopoMissing, feeMissing, produtosMissing, pagamentoMissing, dataMissing });
      
      if (escopoMissing || feeMissing || produtosMissing || pagamentoMissing || dataMissing) {
        const missing = [];
        if (escopoMissing) missing.push('Valor Escopo');
        if (feeMissing) missing.push('Valor Fee');
        if (produtosMissing) missing.push('Produtos');
        if (pagamentoMissing) missing.push('Forma de Pagamento');
        if (dataMissing) missing.push('Data da Venda');
        
        toast({
          title: "Campos obrigatórios",
          description: `Preencha: ${missing.join(', ')}`,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Preparar dados da venda
      const saleData = {
        lead_id: formData.lead_id,
        client_id: formData.client_id || null,
        client_name: formData.client_name,
        cnpj: formData.cnpj || '',
        stakeholder_name: formData.stakeholder_name || '',
        stakeholder_phone: formData.stakeholder_phone || '',
        escopo_value: parseFloat(formData.escopo_value) || 0,
        fee_value: parseFloat(formData.fee_value) || 0,
        produto: formData.produtos,
        forma_pagamento: formData.forma_pagamento,
        sale_date: formData.data_venda,
        sale_type: formData.step || 'Executar',
        valor_lead: parseFloat(formData.valor_lead) || 0,
        sdr: formData.sdr || null,
        bdr: formData.bdr || null,
        duracao_contrato: formData.duracao_contrato || null,
      };

      // Criar a venda
      await onSuccess(saleData);

      // Atualizar status do lead para "Ganho" preservando todos os campos obrigatórios
      const selectedLead = leads.find(l => l.id === formData.lead_id);
      if (selectedLead) {
        await updateLead(formData.lead_id, { 
          status: 'Ganho',
          origin: selectedLead.origin,
          empresa: selectedLead.empresa,
          nome: selectedLead.nome,
        });
      }

      toast({
        title: "Venda registrada!",
        description: "A venda foi registrada e o lead foi marcado como Ganho.",
      });

      // Resetar formulário
      setFormData({
        lead_id: undefined,
        client_id: undefined,
        client_name: "",
        cnpj: "",
        stakeholder_name: "",
        stakeholder_phone: "",
        escopo_value: "",
        fee_value: "",
        produtos: [],
        forma_pagamento: undefined,
        data_venda: new Date().toISOString().split('T')[0],
      });
      setSearchClientTerm('');
      setShowClientSearch(false);
      onClose();
    } catch (error) {
      console.error('Erro ao registrar venda:', error);
      toast({
        title: "Erro ao registrar venda",
        description: "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar Venda a partir de Lead</DialogTitle>
          <DialogDescription>
            Selecione um lead e preencha os dados da venda
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Selecionar Lead */}
          <div>
            <Label htmlFor="lead_id">Lead *</Label>
            <Combobox
              options={leadOptions}
              value={formData.lead_id || ""}
              onValueChange={handleLeadSelect}
              placeholder="Selecione o lead"
              searchPlaceholder="Pesquisar lead..."
              emptyText="Nenhum lead disponível."
              allowCustom={false}
            />
            <p className="text-sm text-muted-foreground mt-1">
              {formData.lead_id ? "Lead selecionado" : `${availableLeads.length} leads disponíveis`}
            </p>
          </div>

          {/* Vincular a Cliente ou Criar Novo */}
          <div className="space-y-2">
            <Label>Cliente</Label>
            <div className="flex gap-2">
              <div className="flex-1">
                <Input
                  value={formData.client_name}
                  disabled
                  placeholder="Cliente será preenchido automaticamente"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowClientSearch(!showClientSearch)}
              >
                {showClientSearch ? "Fechar" : "Alterar Cliente"}
              </Button>
            </div>

            {/* Campo CNPJ */}
            <div>
              <Label htmlFor="cnpj">CNPJ (opcional)</Label>
              <Input
                id="cnpj"
                value={formData.cnpj}
                onChange={(e) => handleChange('cnpj', e.target.value)}
                placeholder="00.000.000/0000-00"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Se não preenchido, será buscado do cadastro do cliente
              </p>
            </div>

            {/* Nome do Stakeholder */}
            <div>
              <Label htmlFor="stakeholder_name">Nome do Stakeholder</Label>
              <Input
                id="stakeholder_name"
                value={formData.stakeholder_name}
                onChange={(e) => handleChange('stakeholder_name', e.target.value)}
                placeholder="Nome do principal responsável"
              />
            </div>

            {/* Telefone do Stakeholder */}
            <div>
              <Label htmlFor="stakeholder_phone">Telefone do Stakeholder</Label>
              <Input
                id="stakeholder_phone"
                value={formData.stakeholder_phone}
                onChange={(e) => handleChange('stakeholder_phone', e.target.value)}
                placeholder="(00) 00000-0000"
              />
            </div>

            {showClientSearch && (
              <div className="space-y-2 border rounded-lg p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar cliente existente ou criar novo..."
                    value={searchClientTerm}
                    onChange={(e) => setSearchClientTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
                
                {searchClientTerm && (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    <Button
                      type="button"
                      variant="outline"
                      className="w-full justify-start text-left"
                      onClick={handleCreateNewClient}
                    >
                      <span className="font-semibold mr-2">+ Criar novo cliente:</span>
                      {searchClientTerm}
                    </Button>
                    
                    {filteredClients.slice(0, 5).map(client => (
                      <Button
                        key={client.id}
                        type="button"
                        variant="ghost"
                        className="w-full justify-start text-left"
                        onClick={() => handleSelectClient(client.id)}
                      >
                        {client.name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Data da Venda */}
          <div>
            <Label htmlFor="data_venda">Data da Venda *</Label>
            <Input
              id="data_venda"
              type="date"
              value={formData.data_venda}
              onChange={(e) => handleChange('data_venda', e.target.value)}
              required
            />
          </div>

          {/* Valores - Escopo e Fee */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="escopo_value">Valor Escopo (R$) *</Label>
              <Input
                id="escopo_value"
                type="number"
                step="0.01"
                value={formData.escopo_value}
                onChange={(e) => handleChange('escopo_value', e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <Label htmlFor="fee_value">Valor Fee (R$) *</Label>
              <Input
                id="fee_value"
                type="number"
                step="0.01"
                value={formData.fee_value}
                onChange={(e) => handleChange('fee_value', e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
          </div>

          {/* Produtos - Checklist */}
          <div className="space-y-3">
            <Label>Produtos Vendidos *</Label>
            <div className="space-y-2 border rounded-lg p-4">
              {[
                "Assessoria de Growth",
                "Criativos",
                "CRM",
                "Google ads",
                "Landing Page",
                "Meta ads",
                "Social Media",
                "Estruturação Estratégica",
                "Estruturação Comercial"
              ].map((produto) => (
                <div key={produto} className="flex items-center space-x-2">
                  <Checkbox
                    id={`produto-${produto}`}
                    checked={formData.produtos.includes(produto)}
                    onCheckedChange={() => handleProdutoToggle(produto)}
                  />
                  <label
                    htmlFor={`produto-${produto}`}
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    {produto}
                  </label>
                </div>
              ))}
            </div>
            {formData.produtos.length > 0 && (
              <p className="text-xs text-muted-foreground">
                {formData.produtos.length} produto{formData.produtos.length > 1 ? 's' : ''} selecionado{formData.produtos.length > 1 ? 's' : ''}
              </p>
            )}
          </div>

          {/* Step (sale_type já existe na tabela) */}
          <div>
            <Label htmlFor="step">Step</Label>
            <Select 
              value={formData.step} 
              onValueChange={(value) => {
                handleChange('step', value);
                if (value !== 'Executar') {
                  handleChange('duracao_contrato', undefined);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o step" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Saber">Saber</SelectItem>
                <SelectItem value="Ter">Ter</SelectItem>
                <SelectItem value="Executar">Executar</SelectItem>
                <SelectItem value="Potencializar">Potencializar</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Duração do Contrato - só aparece quando step é Executar */}
          {formData.step === 'Executar' && (
            <div>
              <Label htmlFor="duracao_contrato">Duração do Contrato *</Label>
              <Select 
                value={formData.duracao_contrato} 
                onValueChange={(value) => handleChange('duracao_contrato', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a duração" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mensal">Mensal</SelectItem>
                  <SelectItem value="semestral">Semestral (6 meses)</SelectItem>
                  <SelectItem value="anual">Anual (12 meses)</SelectItem>
                </SelectContent>
              </Select>
              {formData.duracao_contrato && formData.fee_value && (
                <p className="text-xs text-muted-foreground mt-1">
                  Valor total do contrato: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
                    parseFloat(formData.fee_value) * (formData.duracao_contrato === 'semestral' ? 6 : formData.duracao_contrato === 'anual' ? 12 : 1)
                    + (parseFloat(formData.escopo_value) || 0)
                  )}
                </p>
              )}
            </div>
          )}

          {/* Forma de Pagamento */}
          <div>
            <Label htmlFor="forma_pagamento">Forma de Pagamento *</Label>
            <Select 
              value={formData.forma_pagamento} 
              onValueChange={(value) => handleChange('forma_pagamento', value)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a forma de pagamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="A vista">A vista</SelectItem>
                <SelectItem value="Parcelado">Parcelado</SelectItem>
                <SelectItem value="Entrada + Parcela">Entrada + Parcela</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Registrando..." : "Registrar Venda"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
