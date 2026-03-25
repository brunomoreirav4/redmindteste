import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Target, Users, TrendingUp, Megaphone, UserPlus, Globe, RotateCcw } from "lucide-react";
import type { LeadOrigin } from "@/types/lead";

interface LeadOriginSelectorProps {
  open: boolean;
  onClose: () => void;
  onSelectOrigin: (origin: LeadOrigin) => void;
}

export const LeadOriginSelector = ({ open, onClose, onSelectOrigin }: LeadOriginSelectorProps) => {
  const origins = [
    {
      id: 'organico' as LeadOrigin,
      title: 'Lead Orgânico',
      description: 'Leads vindos do Facebook, Google, site ou outras fontes orgânicas',
      icon: Target,
      color: 'bg-blue-500',
      fields: ['empresa', 'nome', 'origem (Facebook/Google)', 'valor do lead', 'localização']
    },
    {
      id: 'broker' as LeadOrigin,
      title: 'Lead Broker',
      description: 'Recomendações de parceiros e brokers',
      icon: Users,
      color: 'bg-green-500',
      fields: ['empresa', 'nome', 'indicador', 'canal de origem', 'segmento']
    },
    {
      id: 'indicacao' as LeadOrigin,
      title: 'Indicação',
      description: 'Indicações diretas de clientes ou contatos',
      icon: TrendingUp,
      color: 'bg-purple-500',
      fields: ['empresa', 'nome', 'quem indicou', 'segmento', 'modelo de vendas']
    },
    {
      id: 'anuncio' as LeadOrigin,
      title: 'Anúncio',
      description: 'Leads vindos de campanhas pagas e anúncios direcionados',
      icon: Megaphone,
      color: 'bg-orange-500',
      fields: ['empresa', 'nome', 'fonte do anúncio', 'segmento', 'modelo de vendas']
    },
    {
      id: 'Atribuição' as LeadOrigin,
      title: 'Atribuição',
      description: 'Leads atribuídos manualmente pela equipe',
      icon: UserPlus,
      color: 'bg-cyan-500',
      fields: ['empresa', 'nome', 'responsável', 'segmento', 'modelo de vendas']
    },
    {
      id: 'Colab' as LeadOrigin,
      title: 'Colab',
      description: 'Leads vindos de colaborações e parcerias',
      icon: Users,
      color: 'bg-pink-500',
      fields: ['empresa', 'nome', 'parceiro', 'segmento', 'modelo de vendas']
    },
    {
      id: 'Deal broker' as LeadOrigin,
      title: 'Deal Broker',
      description: 'Leads vindos de deal brokers e intermediários de negócios',
      icon: TrendingUp,
      color: 'bg-amber-500',
      fields: ['empresa', 'nome', 'deal broker', 'segmento', 'modelo de vendas']
    },
    {
      id: 'Portal' as LeadOrigin,
      title: 'Portal',
      description: 'Leads recebidos via portal ou integração externa',
      icon: Globe,
      color: 'bg-indigo-500',
      fields: ['empresa', 'nome', 'telefone', 'segmento', 'modelo de vendas']
    },
    {
      id: 'Recuperação Matriz' as LeadOrigin,
      title: 'Recuperação Matriz',
      description: 'Leads de recuperação vindos da matriz',
      icon: RotateCcw,
      color: 'bg-rose-500',
      fields: ['empresa', 'nome', 'quem indicou', 'segmento', 'modelo de vendas']
    }
  ];

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Selecionar Origem do Lead</DialogTitle>
          <DialogDescription>
            Escolha o tipo de origem do lead para usar o formulário apropriado
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          {origins.map((origin) => (
            <Card key={origin.id} className="hover:shadow-card-v4 transition-all duration-300 cursor-pointer group">
              <CardHeader>
                <div className="flex items-center space-x-3">
                  <div className={`p-2 rounded-md ${origin.color} group-hover:scale-110 transition-transform`}>
                    <origin.icon className="h-5 w-5 text-white" />
                  </div>
                  <div className="flex-1">
                    <CardTitle className="text-lg">{origin.title}</CardTitle>
                    <CardDescription className="text-sm">
                      {origin.description}
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 mb-4">
                  <p className="text-sm font-medium text-muted-foreground">Campos principais:</p>
                  <div className="flex flex-wrap gap-1">
                    {origin.fields.slice(0, 3).map((field, index) => (
                      <span key={index} className="text-xs bg-muted px-2 py-1 rounded">
                        {field}
                      </span>
                    ))}
                    {origin.fields.length > 3 && (
                      <span className="text-xs text-muted-foreground">
                        +{origin.fields.length - 3} mais
                      </span>
                    )}
                  </div>
                </div>
                <Button 
                  onClick={() => onSelectOrigin(origin.id)}
                  className="w-full"
                  variant="outline"
                >
                  Selecionar {origin.title}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex justify-end mt-6">
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};