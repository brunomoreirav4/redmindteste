import { useState } from 'react';
import { useOptimizationConfigs } from '@/hooks/useOptimizations';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Plus, Settings, Trash2 } from 'lucide-react';
import { OptimizationConfigModal } from '@/components/OptimizationConfigModal';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

const supabaseAny = supabase as any;
import { toast } from '@/hooks/use-toast';

export default function OptimizationConfigs() {
  const { data: configs, refetch } = useOptimizationConfigs();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedConfig, setSelectedConfig] = useState<any>(null);
  const { isAdmin } = useAuth();

  const handleDelete = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta configuração?')) return;

    try {
      const { error } = await supabaseAny
        .from('optimization_form_config')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast({
        title: 'Configuração excluída',
        description: 'A configuração foi removida com sucesso.',
      });

      refetch();
    } catch (error) {
      toast({
        title: 'Erro ao excluir',
        description: 'Não foi possível excluir a configuração.',
        variant: 'destructive',
      });
    }
  };

  const handleEdit = (config: any) => {
    setSelectedConfig(config);
    setIsModalOpen(true);
  };

  const handleCreate = () => {
    setSelectedConfig(null);
    setIsModalOpen(true);
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Configurações de Formulários</h1>
          <p className="text-muted-foreground mt-2">
            Gerencie os formulários dinâmicos de otimização
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="mr-2 h-4 w-4" />
          Novo Formulário
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {configs?.map((config) => (
          <Card key={config.id} className="p-6">
            <div className="space-y-4">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-semibold">{config.title}</h3>
                    <p className="text-sm text-muted-foreground">
                      Plataforma: {config.platform}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded ${config.is_active ? 'bg-green-500/10 text-green-500' : 'bg-gray-500/10 text-gray-500'}`}>
                    {config.is_active ? 'Ativo' : 'Inativo'}
                  </span>
                </div>
              </div>

              <div className="text-sm">
                <p className="font-medium">Estrutura:</p>
                <ul className="list-disc list-inside text-muted-foreground">
                  {config.config_json?.steps?.map((step: any, idx: number) => (
                    <li key={idx}>
                      {step.title} ({step.questions?.length || 0} perguntas)
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleEdit(config)}
                  className="flex-1"
                >
                  <Settings className="mr-2 h-4 w-4" />
                  Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleDelete(config.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <OptimizationConfigModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        config={selectedConfig}
        onSuccess={() => {
          refetch();
          setIsModalOpen(false);
          setSelectedConfig(null);
        }}
      />
    </div>
  );
}
