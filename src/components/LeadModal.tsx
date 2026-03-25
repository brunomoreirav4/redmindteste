import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox, type ComboboxOption } from "@/components/ui/combobox";
import { useToast } from "@/hooks/use-toast";
import { useLeads } from "@/hooks/useLeads";
import { useUsers } from "@/hooks/useUsers";
import { formatDateForInput } from "@/lib/utils";
import type { Lead } from "@/hooks/useLeads";

interface LeadModalProps {
  open: boolean;
  onClose: () => void;
  lead?: Lead | null;
  onLeadWon?: (leadId: string) => void;
  onSuccess?: () => void;
}

export function LeadModal({ open, onClose, lead, onLeadWon, onSuccess }: LeadModalProps) {
  const { toast } = useToast();
  const { createLead, updateLead, leads: allLeads } = useLeads();
  const { data: users = [] } = useUsers();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<any>({
    origin: "Broker",
    empresa: "",
    nome: "",
    telefone: "",
    status: "Comprado/ Cadastrado",
    produto: undefined,
    origem_especifica: undefined,
    faz_anuncio: undefined,
    socio: undefined,
    urgencia: undefined,
    modelo_vendas: undefined,
    faturamento: undefined,
    responsavel_compra: undefined,
    sdr: undefined,
    bdr: undefined,
    closer: undefined,
  });

  useEffect(() => {
    if (lead) {
      setFormData({
        origin: lead.origin || "Broker",
        empresa: lead.empresa || "",
        nome: lead.nome || "",
        telefone: (lead as any).telefone || "",
        status: lead.status || "Comprado/ Cadastrado",
        data_compra: formatDateForInput(lead.data_compra),
        hora_compra: lead.hora_compra || "",
        valor_lead: lead.valor_lead || "",
        cidade: lead.cidade || "",
        estado: lead.estado || "",
        produto: lead.produto || undefined,
        origem_especifica: lead.origem_especifica || undefined,
        faz_anuncio: lead.faz_anuncio || undefined,
        socio: lead.socio ? getSocioLabel(lead.socio) : undefined,
        urgencia: lead.urgencia || undefined,
        modelo_vendas: lead.modelo_vendas || undefined,
        segmento: lead.segmento || "",
        faturamento: lead.faturamento || undefined,
        responsavel_compra: lead.responsavel_compra || undefined,
        sdr: lead.sdr || undefined,
        bdr: lead.bdr || undefined,
        data_agendamento: formatDateForInput(lead.data_agendamento),
        closer: lead.closer || undefined,
        data_reuniao: formatDateForInput(lead.data_reuniao),
        recomendacoes: lead.recomendacoes || 0,
        canal_origem_recomendacao: lead.canal_origem_recomendacao || "",
        indicador: lead.indicador || "",
        origem_evento: lead.origem_evento || "",
      });
    } else {
      setFormData({
        origin: "Broker",
        empresa: "",
        nome: "",
        telefone: "",
        status: "Comprado/ Cadastrado",
        produto: undefined,
        origem_especifica: undefined,
        faz_anuncio: undefined,
        socio: undefined,
        urgencia: undefined,
        modelo_vendas: undefined,
        faturamento: undefined,
        responsavel_compra: undefined,
        sdr: undefined,
        bdr: undefined,
        closer: undefined,
      });
    }
  }, [lead, open]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  // Helper to convert empty strings to undefined for Select components
  const selectValue = (value: any) => value === "" ? undefined : value;

  // Sócio options with mapping to enum
  const socioOptions: ComboboxOption[] = [
    { value: "Sócio / Proprietário", label: "Sócio / Proprietário" },
    { value: "Sobrenome do Sócio", label: "Sobrenome do Sócio" },
    { value: "CEO / Diretor Executivo", label: "CEO / Diretor Executivo" },
    { value: "Diretor", label: "Diretor" },
    { value: "Gerente", label: "Gerente" },
    { value: "Coordenador", label: "Coordenador" },
    { value: "Secretário", label: "Secretário" },
  ];

  // Map socio label to enum value
  const getSocioEnumValue = (label: string): string => {
    const mapping: Record<string, string> = {
      "Sócio / Proprietário": "c_level",
      "Sobrenome do Sócio": "c_level",
      "CEO / Diretor Executivo": "c_level",
      "Diretor": "diretor",
      "Gerente": "gerente",
      "Coordenador": "coordenador",
      "Secretário": "analista",
    };
    return mapping[label] || label;
  };

  // Map enum value to socio label (returns first matching label)
  const getSocioLabel = (enumValue: string): string => {
    const reverseMapping: Record<string, string> = {
      "c_level": "Sócio / Proprietário",
      "diretor": "Diretor",
      "gerente": "Gerente",
      "coordenador": "Coordenador",
      "analista": "Secretário",
    };
    return reverseMapping[enumValue] || enumValue;
  };

  // Segmento options
  const segmentoOptions: ComboboxOption[] = [
    { value: "Academia", label: "Academia" },
    { value: "Advocacia", label: "Advocacia" },
    { value: "Agro", label: "Agro" },
    { value: "Audiovisual", label: "Audiovisual" },
    { value: "Automobilismo", label: "Automobilismo" },
    { value: "Beleza e Estética", label: "Beleza e Estética" },
    { value: "Contabilidade", label: "Contabilidade" },
    { value: "Construção", label: "Construção" },
    { value: "Consultoria", label: "Consultoria" },
    { value: "Educação", label: "Educação" },
    { value: "Energia Solar", label: "Energia Solar" },
    { value: "Engenharia", label: "Engenharia" },
    { value: "Esporte", label: "Esporte" },
    { value: "Eventos", label: "Eventos" },
    { value: "Farmacêutico", label: "Farmacêutico" },
    { value: "Finanças", label: "Finanças" },
    { value: "Food", label: "Food" },
    { value: "Franquias", label: "Franquias" },
    { value: "Fúnebre", label: "Fúnebre" },
    { value: "Gráfico", label: "Gráfico" },
    { value: "Hotelaria", label: "Hotelaria" },
    { value: "Imobiliário", label: "Imobiliário" },
    { value: "Indústria/Fábrica", label: "Indústria/Fábrica" },
    { value: "Informática", label: "Informática" },
    { value: "Joalheria", label: "Joalheria" },
    { value: "Limpeza", label: "Limpeza" },
    { value: "Locação", label: "Locação" },
    { value: "Manutenção", label: "Manutenção" },
    { value: "Marcenaria", label: "Marcenaria" },
    { value: "Mobiliário", label: "Mobiliário" },
    { value: "Moda e Vestuário", label: "Moda e Vestuário" },
    { value: "Odontologia", label: "Odontologia" },
    { value: "Ótica", label: "Ótica" },
    { value: "Papeleiro", label: "Papeleiro" },
    { value: "Posto de Combustível", label: "Posto de Combustível" },
    { value: "Saúde", label: "Saúde" },
    { value: "Seguradora", label: "Seguradora" },
    { value: "Serviços", label: "Serviços" },
    { value: "Tech", label: "Tech" },
    { value: "Telecom", label: "Telecom" },
    { value: "Transporte", label: "Transporte" },
    { value: "Turismo", label: "Turismo" },
    { value: "Varejo", label: "Varejo" },
    { value: "Veterinário", label: "Veterinário" },
  ];

  // User options for comboboxes
  const userOptions: ComboboxOption[] = users
    .filter(user => user.name)
    .map(user => ({
      value: user.name,
      label: user.name,
    }));

  // Empresa options from existing leads (distinct companies)
  const empresaOptions: ComboboxOption[] = Array.from(
    new Set(allLeads.map(l => l.empresa).filter(Boolean))
  )
    .sort()
    .map(empresa => ({
      value: empresa,
      label: empresa,
    }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const missingFields: string[] = [];
      
      if (!formData.empresa?.trim()) missingFields.push("Empresa");
      if (!formData.nome?.trim()) missingFields.push("Nome");
      if (!formData.origin) missingFields.push("Origem");
      if (!formData.status) missingFields.push("Status");
      
      if (missingFields.length > 0) {
        toast({
          title: "Campos obrigatórios",
          description: `Preencha os campos: ${missingFields.join(", ")}`,
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      // Map socio label to enum value and clean up empty values before saving
      const cleanedData = { ...formData };
      
      // Convert empty strings to null for proper database handling
      Object.keys(cleanedData).forEach(key => {
        if (cleanedData[key] === "" || cleanedData[key] === undefined) {
          cleanedData[key] = null;
        }
      });
      
      const dataToSave = {
        ...cleanedData,
        socio: formData.socio ? getSocioEnumValue(formData.socio) : null,
      };

      let savedLeadId = lead?.id;
      const wasStatusChanged = lead && lead.status !== dataToSave.status;
      
      if (lead) {
        await updateLead(lead.id, dataToSave);
        toast({
          title: "Lead atualizado",
          description: "O lead foi atualizado com sucesso.",
        });
      } else {
        const newLead = await createLead(dataToSave);
        savedLeadId = newLead?.id;
        toast({
          title: "Lead criado",
          description: "O lead foi criado com sucesso.",
        });
      }
      
      // Atualizar lista no componente pai
      onSuccess?.();
      
      onClose();
      
      // Se o status foi alterado para "Ganho" (não já estava "Ganho"), abrir modal de venda
      if (dataToSave.status === "Ganho" && savedLeadId && onLeadWon && (!lead || wasStatusChanged)) {
        onLeadWon(savedLeadId);
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Não foi possível salvar o lead.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const showFieldBroker = formData.origin === "Broker" || formData.origin === "Deal broker" || formData.origin === "Portal";
  const showFieldSDR = ["Atribuição", "Broker", "Colab", "Recomendação", "Indicação", "Eventos", "Deal broker", "Portal", "Recuperação Matriz"].includes(formData.origin);
  const showFieldBDR = ["Outbound", "Eventos"].includes(formData.origin);
  const showFieldRecomendacao = formData.origin === "Recomendação";
  const showFieldIndicacao = formData.origin === "Indicação" || formData.origin === "Recuperação Matriz";
  const showFieldEvento = formData.origin === "Eventos";
  const showFieldAtribuicaoColab = ["Atribuição", "Colab"].includes(formData.origin);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{lead ? "Editar Lead" : "Novo Lead"}</DialogTitle>
          <DialogDescription>
            {lead ? "Atualize as informações do lead" : "Preencha os dados do novo lead"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Origem */}
            <div>
              <Label htmlFor="origin">Origem *</Label>
              <Select value={formData.origin} onValueChange={(value) => handleChange('origin', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Atribuição">Atribuição</SelectItem>
                  <SelectItem value="Broker">Broker</SelectItem>
                  <SelectItem value="Colab">Colab</SelectItem>
                  <SelectItem value="Deal broker">Deal Broker</SelectItem>
                  <SelectItem value="Recomendação">Recomendação</SelectItem>
                  <SelectItem value="Indicação">Indicação</SelectItem>
                  <SelectItem value="Outbound">Outbound</SelectItem>
                  <SelectItem value="Eventos">Eventos</SelectItem>
                  <SelectItem value="Portal">Portal</SelectItem>
                  <SelectItem value="Recuperação Matriz">Recuperação Matriz</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Empresa */}
            <div>
              <Label htmlFor="empresa">Empresa *</Label>
              <Input
                id="empresa"
                value={formData.empresa}
                onChange={(e) => handleChange('empresa', e.target.value)}
                placeholder="Nome da empresa"
              />
            </div>

            {/* Nome */}
            <div>
              <Label htmlFor="nome">Nome *</Label>
              <Input
                id="nome"
                value={formData.nome}
                onChange={(e) => handleChange('nome', e.target.value)}
                placeholder="Nome do contato"
              />
            </div>

            {/* Telefone */}
            <div>
              <Label htmlFor="telefone">Telefone</Label>
              <Input
                id="telefone"
                value={formData.telefone}
                onChange={(e) => handleChange('telefone', e.target.value)}
                placeholder="(11) 99999-9999"
              />
            </div>

            {/* Status */}
            <div>
              <Label htmlFor="status">Status *</Label>
              <Select value={formData.status} onValueChange={(value) => handleChange('status', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Comprado/ Cadastrado">Comprado/ Cadastrado</SelectItem>
                  <SelectItem value="Tentativa de Contato">Tentativa de Contato</SelectItem>
                  <SelectItem value="Conexão">Conexão</SelectItem>
                  <SelectItem value="Lead Perdido - SDR">Lead Perdido - SDR</SelectItem>
                  <SelectItem value="Lead Perdido - SDR - Sem Contato">Lead Perdido - SDR - Sem Contato</SelectItem>
                  <SelectItem value="Reunião Agendada">Reunião Agendada</SelectItem>
                  <SelectItem value="NoShow">NoShow</SelectItem>
                  <SelectItem value="Reunião Realizada">Reunião Realizada</SelectItem>
                  <SelectItem value="Proposta Enviada">Proposta Enviada</SelectItem>
                  <SelectItem value="Lead Perdido">Lead Perdido</SelectItem>
                  <SelectItem value="Ganho">Ganho</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Data da Compra/Cadastro */}
            <div>
              <Label htmlFor="data_compra">Data da Compra/Cadastro</Label>
              <Input
                id="data_compra"
                type="date"
                value={formData.data_compra}
                onChange={(e) => handleChange('data_compra', e.target.value)}
              />
            </div>

            {/* Hora da Compra - Somente Broker */}
            {showFieldBroker && (
              <div>
                <Label htmlFor="hora_compra">Hora da Compra</Label>
                <Input
                  id="hora_compra"
                  type="time"
                  value={formData.hora_compra}
                  onChange={(e) => handleChange('hora_compra', e.target.value)}
                />
              </div>
            )}

            {/* Valor do Lead - Somente Broker */}
            {showFieldBroker && (
              <div>
                <Label htmlFor="valor_lead">Valor do Lead (R$)</Label>
                <Input
                  id="valor_lead"
                  type="number"
                  step="0.01"
                  value={formData.valor_lead}
                  onChange={(e) => handleChange('valor_lead', parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                />
              </div>
            )}

            {/* Cidade */}
            <div>
              <Label htmlFor="cidade">Cidade</Label>
              <Input
                id="cidade"
                value={formData.cidade}
                onChange={(e) => handleChange('cidade', e.target.value)}
                placeholder="Cidade"
              />
            </div>

            {/* Estado */}
            <div>
              <Label htmlFor="estado">Estado</Label>
              <Select value={formData.estado || ""} onValueChange={(value) => handleChange('estado', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione o estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="AC">AC</SelectItem>
                  <SelectItem value="AL">AL</SelectItem>
                  <SelectItem value="AP">AP</SelectItem>
                  <SelectItem value="AM">AM</SelectItem>
                  <SelectItem value="BA">BA</SelectItem>
                  <SelectItem value="CE">CE</SelectItem>
                  <SelectItem value="DF">DF</SelectItem>
                  <SelectItem value="ES">ES</SelectItem>
                  <SelectItem value="GO">GO</SelectItem>
                  <SelectItem value="MA">MA</SelectItem>
                  <SelectItem value="MT">MT</SelectItem>
                  <SelectItem value="MS">MS</SelectItem>
                  <SelectItem value="MG">MG</SelectItem>
                  <SelectItem value="PA">PA</SelectItem>
                  <SelectItem value="PB">PB</SelectItem>
                  <SelectItem value="PR">PR</SelectItem>
                  <SelectItem value="PE">PE</SelectItem>
                  <SelectItem value="PI">PI</SelectItem>
                  <SelectItem value="RJ">RJ</SelectItem>
                  <SelectItem value="RN">RN</SelectItem>
                  <SelectItem value="RS">RS</SelectItem>
                  <SelectItem value="RO">RO</SelectItem>
                  <SelectItem value="RR">RR</SelectItem>
                  <SelectItem value="SC">SC</SelectItem>
                  <SelectItem value="SP">SP</SelectItem>
                  <SelectItem value="SE">SE</SelectItem>
                  <SelectItem value="TO">TO</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Produto - Somente Broker */}
            {showFieldBroker && (
              <div>
                <Label htmlFor="produto">Produto</Label>
                <Select value={selectValue(formData.produto)} onValueChange={(value) => handleChange('produto', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Alavancagem Comercial">Alavancagem Comercial</SelectItem>
                    <SelectItem value="Soluções Comerciais">Soluções Comerciais</SelectItem>
                    <SelectItem value="Estruturação Estratégica">Estruturação Estratégica</SelectItem>
                    <SelectItem value="Assessoria">Assessoria</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Fonte - Somente Broker */}
            {showFieldBroker && (
              <div>
                <Label htmlFor="origem_especifica">Fonte</Label>
                <Select value={selectValue(formData.origem_especifica)} onValueChange={(value) => handleChange('origem_especifica', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Facebook">Facebook</SelectItem>
                    <SelectItem value="Institucional">Institucional</SelectItem>
                    <SelectItem value="TikTok">TikTok</SelectItem>
                    <SelectItem value="Google">Google</SelectItem>
                    <SelectItem value="Independente">Independente</SelectItem>
                    <SelectItem value="Linkedin">Linkedin</SelectItem>
                    <SelectItem value="Orgânico">Orgânico</SelectItem>
                    <SelectItem value="Bing">Bing</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Faz Anúncio */}
            <div>
              <Label htmlFor="faz_anuncio">Faz Anúncio</Label>
              <Select value={selectValue(formData.faz_anuncio)} onValueChange={(value) => handleChange('faz_anuncio', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Não">Não</SelectItem>
                  <SelectItem value="Google Ads">Google Ads</SelectItem>
                  <SelectItem value="Meta Ads">Meta Ads</SelectItem>
                  <SelectItem value="Google e Meta Ads">Google e Meta Ads</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Sócio */}
            <div>
              <Label htmlFor="socio">Sócio</Label>
              <Combobox
                options={socioOptions}
                value={formData.socio || ""}
                onValueChange={(value) => handleChange("socio", value)}
                placeholder="Selecione ou digite"
                searchPlaceholder="Pesquisar..."
                emptyText="Nenhum resultado encontrado."
                allowCustom={false}
              />
            </div>

            {/* Urgência - Somente Broker */}
            {showFieldBroker && (
              <div>
                <Label htmlFor="urgencia">Urgência</Label>
                <Select value={selectValue(formData.urgencia)} onValueChange={(value) => handleChange('urgencia', value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Imediatamente">Imediatamente</SelectItem>
                    <SelectItem value="Em até três meses">Em até três meses</SelectItem>
                    <SelectItem value="Em até seis meses">Em até seis meses</SelectItem>
                    <SelectItem value="Ainda não sei">Ainda não sei</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Modelo de Vendas */}
            <div>
              <Label htmlFor="modelo_vendas">Modelo de Vendas</Label>
              <Select value={selectValue(formData.modelo_vendas)} onValueChange={(value) => handleChange('modelo_vendas', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PDV">PDV</SelectItem>
                  <SelectItem value="Inside Sales">Inside Sales</SelectItem>
                  <SelectItem value="PDV + Inside">PDV + Inside</SelectItem>
                  <SelectItem value="Ecommerce + PDV">Ecommerce + PDV</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Segmento */}
            <div>
              <Label htmlFor="segmento">Segmento</Label>
              <Combobox
                options={segmentoOptions}
                value={formData.segmento || ""}
                onValueChange={(value) => handleChange('segmento', value)}
                placeholder="Selecione ou digite"
                searchPlaceholder="Pesquisar segmento..."
                emptyText="Nenhum segmento encontrado."
                allowCustom={true}
              />
            </div>

            {/* Faturamento */}
            <div>
              <Label htmlFor="faturamento">Faturamento</Label>
              <Select value={selectValue(formData.faturamento)} onValueChange={(value) => handleChange('faturamento', value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Até 50 mil">Até 50 mil</SelectItem>
                  <SelectItem value="De 51 mil à 70 mil">De 51 mil à 70 mil</SelectItem>
                  <SelectItem value="De 71 mil à 100 mil">De 71 mil à 100 mil</SelectItem>
                  <SelectItem value="De 101 mil à 200 mil">De 101 mil à 200 mil</SelectItem>
                  <SelectItem value="De 101 mil à 400 mil">De 101 mil à 400 mil</SelectItem>
                  <SelectItem value="De 201 mil à 400 mil">De 201 mil à 400 mil</SelectItem>
                  <SelectItem value="De 401 mil à 1 milhão">De 401 mil à 1 milhão</SelectItem>
                  <SelectItem value="De 1 à 4 milhões">De 1 à 4 milhões</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Responsável pela Compra - Somente Broker */}
            {showFieldBroker && (
              <div>
                <Label htmlFor="responsavel_compra">Responsável pela Compra</Label>
                <Combobox
                  options={userOptions}
                  value={formData.responsavel_compra || ""}
                  onValueChange={(value) => handleChange('responsavel_compra', value)}
                  placeholder="Selecione ou digite"
                  searchPlaceholder="Pesquisar usuário..."
                  emptyText="Nenhum usuário encontrado."
                  allowCustom={true}
                />
              </div>
            )}

            {/* SDR - Broker, Recomendação, Indicação, Evento */}
            {showFieldSDR && (
              <div>
                <Label htmlFor="sdr">SDR</Label>
                <Combobox
                  options={userOptions}
                  value={formData.sdr || ""}
                  onValueChange={(value) => handleChange('sdr', value)}
                  placeholder="Selecione ou digite"
                  searchPlaceholder="Pesquisar usuário..."
                  emptyText="Nenhum usuário encontrado."
                  allowCustom={true}
                />
              </div>
            )}

            {/* BDR - Outbound, Evento */}
            {showFieldBDR && (
              <div>
                <Label htmlFor="bdr">BDR</Label>
                <Combobox
                  options={userOptions}
                  value={formData.bdr || ""}
                  onValueChange={(value) => handleChange('bdr', value)}
                  placeholder="Selecione ou digite"
                  searchPlaceholder="Pesquisar usuário..."
                  emptyText="Nenhum usuário encontrado."
                  allowCustom={true}
                />
              </div>
            )}

            {/* Data do Agendamento */}
            <div>
              <Label htmlFor="data_agendamento">Data do Agendamento</Label>
              <Input
                id="data_agendamento"
                type="date"
                value={formData.data_agendamento}
                onChange={(e) => handleChange('data_agendamento', e.target.value)}
              />
            </div>

            {/* Closer */}
            <div>
              <Label htmlFor="closer">Closer</Label>
              <Combobox
                options={userOptions}
                value={formData.closer || ""}
                onValueChange={(value) => handleChange('closer', value)}
                placeholder="Selecione ou digite"
                searchPlaceholder="Pesquisar usuário..."
                emptyText="Nenhum usuário encontrado."
                allowCustom={true}
              />
            </div>

            {/* Data da Reunião */}
            <div>
              <Label htmlFor="data_reuniao">Data da Reunião</Label>
              <Input
                id="data_reuniao"
                type="date"
                value={formData.data_reuniao}
                onChange={(e) => handleChange('data_reuniao', e.target.value)}
              />
            </div>

            {/* Recomendações */}
            <div>
              <Label htmlFor="recomendacoes">Recomendações</Label>
              <Input
                id="recomendacoes"
                type="number"
                value={formData.recomendacoes}
                onChange={(e) => handleChange('recomendacoes', parseInt(e.target.value) || 0)}
                placeholder="0"
              />
            </div>

            {/* Origem da Recomendação - Somente Recomendação */}
            {showFieldRecomendacao && (
              <div>
                <Label htmlFor="canal_origem_recomendacao">Origem da Recomendação</Label>
                <Combobox
                  options={empresaOptions}
                  value={formData.canal_origem_recomendacao || ""}
                  onValueChange={(value) => handleChange('canal_origem_recomendacao', value)}
                  placeholder="Selecione ou digite a empresa"
                  searchPlaceholder="Pesquisar empresa..."
                  emptyText="Nenhuma empresa encontrada."
                  allowCustom={true}
                />
              </div>
            )}

            {/* Origem da Indicação - Somente Indicação */}
            {showFieldIndicacao && (
              <div>
                <Label htmlFor="indicador">Origem da Indicação</Label>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Combobox
                      options={empresaOptions}
                      value={formData.indicador || ""}
                      onValueChange={(value) => handleChange('indicador', value)}
                      placeholder="Selecione ou digite a empresa"
                      searchPlaceholder="Pesquisar empresa..."
                      emptyText="Nenhuma empresa encontrada."
                      allowCustom={true}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      const novaEmpresa = prompt("Digite o nome da nova empresa:");
                      if (novaEmpresa && novaEmpresa.trim()) {
                        handleChange('indicador', novaEmpresa.trim());
                      }
                    }}
                    title="Criar nova empresa"
                  >
                    +
                  </Button>
                </div>
              </div>
            )}

            {/* Origem do Evento - Somente Eventos */}
            {showFieldEvento && (
              <div>
                <Label htmlFor="origem_evento">Origem do Evento</Label>
                <Input
                  id="origem_evento"
                  value={formData.origem_evento}
                  onChange={(e) => handleChange('origem_evento', e.target.value)}
                  placeholder="Nome do evento"
                />
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Salvando..." : lead ? "Atualizar" : "Criar Lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
