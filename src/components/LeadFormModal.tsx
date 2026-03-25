import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, Users, TrendingUp, Megaphone } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLeads } from "@/hooks/useLeads";
import type { LeadOrigin, LeadStatus, ProdutoTipo, ModeloVendas, FaturamentoTipo, CargoTipo, UrgenciaTipo } from "@/types/lead";

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  origin: LeadOrigin;
}

export const LeadFormModal = ({ open, onClose, origin }: LeadFormModalProps) => {
  const { toast } = useToast();
  const { createLead } = useLeads();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<any>({});

  const originConfig: Record<string, { title: string; icon: any; color: string; description: string }> = {
    organico: { 
      title: 'Lead Orgânico', 
      icon: Target, 
      color: 'bg-blue-500',
      description: 'Facebook, Google, Site'
    },
    broker: { 
      title: 'Lead Broker', 
      icon: Users, 
      color: 'bg-green-500',
      description: 'Recomendações de parceiros'
    },
    indicacao: { 
      title: 'Indicação', 
      icon: TrendingUp, 
      color: 'bg-purple-500',
      description: 'Indicações diretas'
    },
    anuncio: { 
      title: 'Anúncio', 
      icon: Megaphone, 
      color: 'bg-orange-500',
      description: 'Campanhas pagas'
    },
    Atribuição: { 
      title: 'Atribuição', 
      icon: Users, 
      color: 'bg-teal-500',
      description: 'Leads por atribuição'
    },
    Colab: { 
      title: 'Colab', 
      icon: Users, 
      color: 'bg-pink-500',
      description: 'Leads de colaborações'
    },
    'Deal broker': { 
      title: 'Deal Broker', 
      icon: TrendingUp, 
      color: 'bg-amber-500',
      description: 'Intermediários de negócios'
    },
    Portal: { 
      title: 'Portal', 
      icon: Target, 
      color: 'bg-indigo-500',
      description: 'Leads via portal ou integração externa'
    }
  };

  const config = originConfig[origin];

  const handleInputChange = (field: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Validar campos obrigatórios
      if (!formData.empresa || !formData.nome) {
        toast({
          title: "Campos obrigatórios",
          description: "Empresa e Nome do contato são obrigatórios.",
          variant: "destructive",
        });
        return;
      }

      // Criar o lead no banco
      await createLead({
        origin,
        ...formData
      });
      
      toast({
        title: "Lead registrado com sucesso!",
        description: `${config.title} para ${formData.empresa} foi registrado.`,
      });
      
      onClose();
    } catch (error) {
      toast({
        title: "Erro ao registrar lead",
        description: "Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const renderCommonFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="empresa">Empresa *</Label>
          <Input
            id="empresa"
            value={formData.empresa || ''}
            onChange={(e) => handleInputChange('empresa', e.target.value)}
            placeholder="Nome da empresa"
            required
          />
        </div>
        <div>
          <Label htmlFor="nome">Nome do Contato *</Label>
          <Input
            id="nome"
            value={formData.nome || ''}
            onChange={(e) => handleInputChange('nome', e.target.value)}
            placeholder="Nome do responsável"
            required
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="status">Status</Label>
          <Select 
            value={formData.status} 
            onValueChange={(value) => handleInputChange('status', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Tentativa de Contato">Tentativa de Contato</SelectItem>
              <SelectItem value="Reunião Agendada">Reunião Agendada</SelectItem>
              <SelectItem value="Proposta Enviada">Proposta Enviada</SelectItem>
              <SelectItem value="Ganho">Ganho</SelectItem>
              <SelectItem value="Lead Perdido">Lead Perdido</SelectItem>
              <SelectItem value="Lead Perdido - SDR">Lead Perdido - SDR</SelectItem>
              <SelectItem value="NoShow">NoShow</SelectItem>
              <SelectItem value="Conexão">Conexão</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="segmento">Segmento</Label>
          <Input
            id="segmento"
            value={formData.segmento || ''}
            onChange={(e) => handleInputChange('segmento', e.target.value)}
            placeholder="Segmento da empresa"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="modeloVendas">Modelo de Vendas</Label>
          <Select 
            value={formData.modeloVendas} 
            onValueChange={(value) => handleInputChange('modeloVendas', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar modelo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Inside Sales">Inside Sales</SelectItem>
              <SelectItem value="PDV">PDV</SelectItem>
              <SelectItem value="PDV + Inside">PDV + Inside</SelectItem>
              <SelectItem value="Ecommerce + PDV">Ecommerce + PDV</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="faturamento">Faturamento</Label>
          <Select 
            value={formData.faturamento} 
            onValueChange={(value) => handleInputChange('faturamento', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar faixa" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Até 50 mil">Até 50 mil</SelectItem>
              <SelectItem value="De 51 mil à 70 mil">De 51 mil à 70 mil</SelectItem>
              <SelectItem value="De 71 mil à 100 mil">De 71 mil à 100 mil</SelectItem>
              <SelectItem value="De 101 mil à 200 mil">De 101 mil à 200 mil</SelectItem>
              <SelectItem value="De 201 mil à 400 mil">De 201 mil à 400 mil</SelectItem>
              <SelectItem value="De 401 mil à 1 milhão">De 401 mil à 1 milhão</SelectItem>
              <SelectItem value="De 1 à 4 milhões">De 1 à 4 milhões</SelectItem>
              <SelectItem value="Acima de 4 milhões">Acima de 4 milhões</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="sdr">SDR Responsável</Label>
          <Input
            id="sdr"
            value={formData.sdr || ''}
            onChange={(e) => handleInputChange('sdr', e.target.value)}
            placeholder="Nome do SDR"
          />
        </div>
        <div>
          <Label htmlFor="closer">Closer</Label>
          <Input
            id="closer"
            value={formData.closer || ''}
            onChange={(e) => handleInputChange('closer', e.target.value)}
            placeholder="Nome do closer"
          />
        </div>
      </div>
    </>
  );

  const renderOrganicoFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="dataCompra">Data da Compra *</Label>
          <Input
            id="dataCompra"
            type="date"
            value={formData.dataCompra || ''}
            onChange={(e) => handleInputChange('dataCompra', e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="horaCompra">Hora da Compra</Label>
          <Input
            id="horaCompra"
            type="time"
            value={formData.horaCompra || ''}
            onChange={(e) => handleInputChange('horaCompra', e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="valorLead">Valor do Lead</Label>
          <Input
            id="valorLead"
            type="number"
            step="0.01"
            value={formData.valorLead || ''}
            onChange={(e) => handleInputChange('valorLead', parseFloat(e.target.value))}
            placeholder="0.00"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="cidade">Cidade</Label>
          <Input
            id="cidade"
            value={formData.cidade || ''}
            onChange={(e) => handleInputChange('cidade', e.target.value)}
            placeholder="Cidade"
          />
        </div>
        <div>
          <Label htmlFor="estado">Estado</Label>
          <Input
            id="estado"
            value={formData.estado || ''}
            onChange={(e) => handleInputChange('estado', e.target.value)}
            placeholder="Estado"
          />
        </div>
        <div>
          <Label htmlFor="origem">Origem</Label>
          <Input
            id="origem"
            value={formData.origem || ''}
            onChange={(e) => handleInputChange('origem', e.target.value)}
            placeholder="Facebook, Google, etc."
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="produto">Produto</Label>
          <Select 
            value={formData.produto} 
            onValueChange={(value) => handleInputChange('produto', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar produto" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Assessoria">Assessoria</SelectItem>
              <SelectItem value="Estruturação Estratégica">Estruturação Estratégica</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="fazAnuncio">Faz Anúncio</Label>
          <Select 
            value={formData.fazAnuncio} 
            onValueChange={(value) => handleInputChange('fazAnuncio', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Sim">Sim</SelectItem>
              <SelectItem value="Não">Não</SelectItem>
              <SelectItem value="Meta Ads">Meta Ads</SelectItem>
              <SelectItem value="Google Ads">Google Ads</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="urgencia">Urgência</Label>
          <Select 
            value={formData.urgencia} 
            onValueChange={(value) => handleInputChange('urgencia', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecionar urgência" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Imediatamente">Imediatamente</SelectItem>
              <SelectItem value="Em até três meses">Em até três meses</SelectItem>
              <SelectItem value="Ainda não sei">Ainda não sei</SelectItem>
              <SelectItem value="-">Não informado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  );

  const renderBrokerFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="dataRecomendacao">Data da Recomendação *</Label>
          <Input
            id="dataRecomendacao"
            type="date"
            value={formData.dataRecomendacao || ''}
            onChange={(e) => handleInputChange('dataRecomendacao', e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="indicador">Indicador *</Label>
          <Input
            id="indicador"
            value={formData.indicador || ''}
            onChange={(e) => handleInputChange('indicador', e.target.value)}
            placeholder="Quem recomendou"
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="canalOrigemRecomendacao">Canal de Origem da Recomendação</Label>
        <Input
          id="canalOrigemRecomendacao"
          value={formData.canalOrigemRecomendacao || ''}
          onChange={(e) => handleInputChange('canalOrigemRecomendacao', e.target.value)}
          placeholder="Lead Broker, WhatsApp, etc."
        />
      </div>
    </>
  );

  const renderIndicacaoFields = () => (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="dataIndicacao">Data da Indicação *</Label>
          <Input
            id="dataIndicacao"
            type="date"
            value={formData.dataIndicacao || ''}
            onChange={(e) => handleInputChange('dataIndicacao', e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="indicador">Quem Indicou *</Label>
          <Input
            id="indicador"
            value={formData.indicador || ''}
            onChange={(e) => handleInputChange('indicador', e.target.value)}
            placeholder="Nome de quem indicou"
            required
          />
        </div>
      </div>
    </>
  );

  const renderSpecificFields = () => {
    switch (origin) {
      case 'organico':
        return renderOrganicoFields();
      case 'broker':
        return renderBrokerFields();
      case 'indicacao':
      case 'anuncio':
      case 'Atribuição':
      case 'Colab':
      case 'Recuperação Matriz':
        return renderIndicacaoFields();
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-md ${config.color}`}>
              <config.icon className="h-5 w-5 text-white" />
            </div>
            <div>
              <DialogTitle>Registrar {config.title}</DialogTitle>
              <DialogDescription>
                {config.description}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Campos específicos da origem */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações Específicas</CardTitle>
              <CardDescription>
                Campos específicos para {config.title.toLowerCase()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {renderSpecificFields()}
            </CardContent>
          </Card>

          {/* Campos comuns */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Informações Gerais</CardTitle>
              <CardDescription>
                Dados gerais do lead e processo de vendas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {renderCommonFields()}
            </CardContent>
          </Card>

          {/* Datas e valores */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Acompanhamento</CardTitle>
              <CardDescription>
                Datas importantes e valores do processo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="dataAgendamento">Data do Agendamento</Label>
                  <Input
                    id="dataAgendamento"
                    type="date"
                    value={formData.dataAgendamento || ''}
                    onChange={(e) => handleInputChange('dataAgendamento', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="dataReuniao">Data da Reunião</Label>
                  <Input
                    id="dataReuniao"
                    type="date"
                    value={formData.dataReuniao || ''}
                    onChange={(e) => handleInputChange('dataReuniao', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="dataVenda">Data da Venda</Label>
                  <Input
                    id="dataVenda"
                    type="date"
                    value={formData.dataVenda || ''}
                    onChange={(e) => handleInputChange('dataVenda', e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div>
                  <Label htmlFor="valorVenda">Valor de Venda</Label>
                  <Input
                    id="valorVenda"
                    type="number"
                    step="0.01"
                    value={formData.valorVenda || ''}
                    onChange={(e) => handleInputChange('valorVenda', parseFloat(e.target.value))}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label htmlFor="recomendacoes">Recomendações</Label>
                  <Input
                    id="recomendacoes"
                    type="number"
                    value={formData.recomendacoes || ''}
                    onChange={(e) => handleInputChange('recomendacoes', parseInt(e.target.value))}
                    placeholder="0"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-end space-x-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Salvando..." : "Registrar Lead"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};