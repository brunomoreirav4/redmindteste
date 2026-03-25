import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { OptimizationWizard } from '@/components/OptimizationWizard';
import { OptimizationBatchForm } from '@/components/OptimizationBatchForm';
import { useCreateOptimizationSubmission, useOptimizationConfigs } from '@/hooks/useOptimizations';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import { Plus, BarChart3, Facebook, Chrome } from 'lucide-react';
import { toast } from 'sonner';

export default function Optimizations() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const createSubmission = useCreateOptimizationSubmission();
  const { data: configs } = useOptimizationConfigs();
  
  const [showPlatformSelector, setShowPlatformSelector] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<'Meta' | 'Google' | null>(null);
  const [selectedConfigId, setSelectedConfigId] = useState<string | null>(null);
  const [useBatchForm, setUseBatchForm] = useState(false);

  const handlePlatformSelect = (platform: 'Meta' | 'Google') => {
    const platformConfigs = configs?.filter(c => c.platform === platform) || [];
    
    if (platformConfigs.length === 0) {
      toast.error(`Nenhum formulário ativo encontrado para ${platform}`);
      setShowPlatformSelector(false);
      return;
    }
    
    if (platformConfigs.length === 1) {
      // Se só tem um formulário, seleciona automaticamente
      setSelectedPlatform(platform);
      setSelectedConfigId(platformConfigs[0].id);
      setShowPlatformSelector(false);
    } else {
      // Se tem múltiplos formulários, mostra seletor
      setSelectedPlatform(platform);
      setShowPlatformSelector(false);
    }
  };

  const handleSubmit = async (data: { 
    client_id: string; 
    platform: 'Meta' | 'Google'; 
    optimization_data: Record<string, any>;
    approver_id?: string;
  }) => {
    if (!user?.id) {
      toast.error('Erro: usuário não autenticado. Por favor, faça login novamente.');
      console.error('User ID not found:', user);
      return;
    }

    if (!data.client_id) {
      toast.error('Erro: cliente não identificado');
      return;
    }

    console.log('Submitting optimization with user ID:', user.id);
    console.log('Approver ID:', data.approver_id);
    console.log('Submission data:', { ...data, responsible_user_id: user.id });

    try {
      await createSubmission.mutateAsync({
        client_id: data.client_id,
        platform: data.platform,
        optimization_data: data.optimization_data,
        responsible_user_id: user.id,
        approver_id: data.approver_id && data.approver_id.trim() !== '' ? data.approver_id : undefined,
      });
      toast.success('Otimização registrada com sucesso!');
      setSelectedPlatform(null);
      setSelectedConfigId(null);
    } catch (error) {
      toast.error('Erro ao registrar otimização');
      console.error('Submission error:', error);
    }
  };

  const handleBatchSubmit = async (data: {
    client_id: string;
    platform: 'Meta' | 'Google';
    approver_id?: string;
    optimizations: Array<{
      id: string;
      campaign_name: string;
      adset_name: string;
      ad_name: string;
      optimization_type: string;
      description: string;
    }>;
  }) => {
    if (!user?.id) {
      toast.error('Erro: usuário não autenticado');
      return;
    }

    try {
      // Submit each optimization as a separate record
      const promises = data.optimizations.map(opt =>
        createSubmission.mutateAsync({
          client_id: data.client_id,
          platform: data.platform,
          optimization_data: {
            campaign_name: opt.campaign_name,
            adset_name: opt.adset_name || '',
            ad_name: opt.ad_name || '',
            optimization_type: opt.optimization_type,
            description: opt.description,
          },
          responsible_user_id: user.id,
          approver_id: data.approver_id,
        })
      );

      await Promise.all(promises);
      toast.success(`${data.optimizations.length} otimização(ões) registrada(s) com sucesso!`);
      setUseBatchForm(false);
      setSelectedPlatform(null);
    } catch (error) {
      toast.error('Erro ao registrar otimizações');
      console.error('Batch submission error:', error);
    }
  };

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Gerenciador de Otimizações</h1>
        <p className="text-muted-foreground">
          Registre e acompanhe otimizações de campanhas Meta Ads e Google Ads
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => setShowPlatformSelector(true)}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plus className="w-5 h-5" />
              Adicionar Nova Otimização
            </CardTitle>
            <CardDescription>
              Registre uma nova otimização para Meta Ads ou Google Ads
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button className="w-full" size="lg">
              Criar Otimização
            </Button>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer" onClick={() => navigate('/optimization-history')}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5" />
              Ver Todas as Otimizações
            </CardTitle>
            <CardDescription>
              Acesse o histórico completo de otimizações com filtros avançados
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" className="w-full" size="lg">
              Ver Histórico
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Platform Selector Dialog */}
      <Dialog open={showPlatformSelector} onOpenChange={setShowPlatformSelector}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Selecione a Plataforma</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-4">
            <Button
              variant="outline"
              className="h-32 flex flex-col gap-3"
              onClick={() => {
                setSelectedPlatform('Meta');
                setUseBatchForm(true);
                setShowPlatformSelector(false);
              }}
            >
              <Facebook className="w-12 h-12 text-blue-600" />
              <span className="text-lg font-semibold">Meta Ads</span>
            </Button>
            <Button
              variant="outline"
              className="h-32 flex flex-col gap-3"
              onClick={() => {
                setSelectedPlatform('Google');
                setUseBatchForm(true);
                setShowPlatformSelector(false);
              }}
            >
              <Chrome className="w-12 h-12 text-primary" />
              <span className="text-lg font-semibold">Google Ads</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Form Selector Dialog - shown when platform has multiple forms */}
      {selectedPlatform && !selectedConfigId && (
        <Dialog open={true} onOpenChange={(open) => {
          if (!open) {
            setSelectedPlatform(null);
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Selecione o Formulário de {selectedPlatform} Ads</DialogTitle>
            </DialogHeader>
            <div className="space-y-2 py-4">
              {configs?.filter(c => c.platform === selectedPlatform).map((config) => (
                <Button
                  key={config.id}
                  variant="outline"
                  className="w-full h-auto p-4 justify-start text-left"
                  onClick={() => setSelectedConfigId(config.id)}
                >
                  <div className="flex flex-col gap-1">
                    <span className="font-semibold">{config.title}</span>
                    <span className="text-xs text-muted-foreground">
                      {config.config_json.steps?.length || 0} etapas
                    </span>
                  </div>
                </Button>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Optimization Wizard or Batch Form */}
      {selectedPlatform && selectedConfigId && !useBatchForm && (
        <OptimizationWizard
          platform={selectedPlatform}
          configId={selectedConfigId}
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedPlatform(null);
              setSelectedConfigId(null);
            }
          }}
          onSubmit={handleSubmit}
        />
      )}

      {/* Batch Optimization Form */}
      {selectedPlatform && useBatchForm && (
        <OptimizationBatchForm
          platform={selectedPlatform}
          open={true}
          onOpenChange={(open) => {
            if (!open) {
              setUseBatchForm(false);
              setSelectedPlatform(null);
            }
          }}
          onSubmit={handleBatchSubmit}
        />
      )}
    </div>
  );
}
