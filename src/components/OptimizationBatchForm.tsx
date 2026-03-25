import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/hooks/useAuth';
import { useMetaAdsHierarchy } from '@/hooks/useMetaAdsHierarchy';
import { useGoogleAdsHierarchy } from '@/hooks/useGoogleAdsHierarchy';
import { Plus, Trash2, Save, Check, ChevronsUpDown } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface OptimizationItem {
  id: string;
  campaign_name: string;
  adset_name: string;
  ad_name: string;
  optimization_type: string;
  description: string;
}

interface OptimizationBatchFormProps {
  platform: 'Meta' | 'Google';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: {
    client_id: string;
    platform: 'Meta' | 'Google';
    approver_id?: string;
    optimizations: OptimizationItem[];
  }) => void;
}

export const OptimizationBatchForm = ({ platform, open, onOpenChange, onSubmit }: OptimizationBatchFormProps) => {
  const { data: clients } = useClients();
  const { user } = useAuth();
  const { data: users } = useUsers();
  
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [selectedApprover, setSelectedApprover] = useState<string>('');
  const [optimizations, setOptimizations] = useState<OptimizationItem[]>([]);
  
  // Current optimization being added
  const [currentCampaign, setCurrentCampaign] = useState('');
  const [currentAdset, setCurrentAdset] = useState('');
  const [currentAd, setCurrentAd] = useState('');
  const [currentType, setCurrentType] = useState('');
  const [currentDescription, setCurrentDescription] = useState('');
  
  // Toggle states for manual input vs dropdown
  const [manualCampaign, setManualCampaign] = useState(false);
  const [manualAdset, setManualAdset] = useState(false);
  const [manualAd, setManualAd] = useState(false);
  
  // Popover states for search
  const [clientOpen, setClientOpen] = useState(false);
  const [approverOpen, setApproverOpen] = useState(false);
  const [campaignOpen, setCampaignOpen] = useState(false);
  const [adsetOpen, setAdsetOpen] = useState(false);
  const [adOpen, setAdOpen] = useState(false);

  const { data: metaHierarchy } = useMetaAdsHierarchy(selectedClient || undefined);
  const { data: googleHierarchy } = useGoogleAdsHierarchy(selectedClient || undefined);

  // Use the appropriate hierarchy based on platform
  const hierarchy = platform === 'Meta' ? metaHierarchy : googleHierarchy;

  const availableAdsets = currentCampaign ? 
    (hierarchy?.adsets?.[currentCampaign] || []) : [];
    
  const availableAds = currentAdset ? 
    (hierarchy?.ads?.[currentAdset] || []) : [];

  const availableCampaigns = hierarchy?.campaigns || [];

  const optimizationTypes = [
    'Alteração de Criativo',
    'Alteração de Copy/Legenda',
    'Alteração de Orçamento',
    'Alteração de Segmentação',
    'Alteração de Lance',
    'Pausar/Ativar',
    'Criar Novo',
    'Outro'
  ];

  const addOptimization = () => {
    // Validação condicional:
    // - Campanha é sempre obrigatória
    // - Se tiver Adset, precisa ter Campaign
    // - Se tiver Ad, precisa ter Campaign e Adset
    if (!currentCampaign) {
      toast.error('Selecione pelo menos a campanha');
      return;
    }

    if (currentAd && !currentAdset) {
      toast.error('Para selecionar um anúncio, você precisa selecionar o conjunto/grupo de anúncios');
      return;
    }

    if (!currentType || !currentDescription) {
      toast.error('Preencha o tipo e a descrição da otimização');
      return;
    }

    const newOptimization: OptimizationItem = {
      id: crypto.randomUUID(),
      campaign_name: currentCampaign,
      adset_name: currentAdset || '',
      ad_name: currentAd || '',
      optimization_type: currentType,
      description: currentDescription,
    };

    setOptimizations([...optimizations, newOptimization]);
    
    // Reset current fields
    setCurrentCampaign('');
    setCurrentAdset('');
    setCurrentAd('');
    setCurrentType('');
    setCurrentDescription('');
    
    toast.success('Otimização adicionada à lista');
  };

  const removeOptimization = (id: string) => {
    setOptimizations(optimizations.filter(opt => opt.id !== id));
    toast.info('Otimização removida');
  };

  const handleSubmit = () => {
    if (!user?.id) {
      toast.error('Usuário não autenticado');
      return;
    }

    if (!selectedClient) {
      toast.error('Selecione um cliente');
      return;
    }

    if (optimizations.length === 0) {
      toast.error('Adicione pelo menos uma otimização');
      return;
    }

    onSubmit({
      client_id: selectedClient,
      platform,
      approver_id: selectedApprover || undefined,
      optimizations,
    });

    // Reset form
    setSelectedClient('');
    setSelectedApprover('');
    setOptimizations([]);
    onOpenChange(false);
  };

  const handleClientChange = (clientId: string) => {
    setSelectedClient(clientId);
    // Reset all optimization fields when client changes
    setOptimizations([]);
    setCurrentCampaign('');
    setCurrentAdset('');
    setCurrentAd('');
    setCurrentType('');
    setCurrentDescription('');
    setManualCampaign(false);
    setManualAdset(false);
    setManualAd(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Registrar Otimizações - {platform} Ads</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Client and Approver Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="client">
                Cliente <span className="text-destructive">*</span>
              </Label>
              <Popover open={clientOpen} onOpenChange={setClientOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={clientOpen}
                    className="w-full justify-between"
                  >
                    {selectedClient 
                      ? clients?.find(c => c.id === selectedClient)?.name 
                      : "Selecione o cliente"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[400px] p-0">
                  <Command>
                    <CommandInput placeholder="Pesquisar cliente..." />
                    <CommandList>
                      <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                      <CommandGroup>
                        {clients?.map((client) => (
                          <CommandItem
                            key={client.id}
                            value={client.name}
                            onSelect={() => {
                              handleClientChange(client.id);
                              setClientOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedClient === client.id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {client.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <Label htmlFor="approver">Aprovador da Otimização</Label>
              <Popover open={approverOpen} onOpenChange={setApproverOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={approverOpen}
                    className="w-full justify-between"
                  >
                    {selectedApprover 
                      ? users?.find(u => u.user_id === selectedApprover)?.name 
                      : "Selecione o aprovador (opcional)"}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[400px] p-0">
                  <Command>
                    <CommandInput placeholder="Pesquisar aprovador..." />
                    <CommandList>
                      <CommandEmpty>Nenhum aprovador encontrado.</CommandEmpty>
                      <CommandGroup>
                        {users?.map((user) => (
                          <CommandItem
                            key={user.id}
                            value={user.name}
                            onSelect={() => {
                              setSelectedApprover(user.user_id);
                              setApproverOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4",
                                selectedApprover === user.user_id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            {user.name}
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {selectedClient && (
            <>
              {/* Add New Optimization Section */}
              <Card className="border-2 border-dashed">
                <CardHeader>
                  <CardTitle className="text-lg">Adicionar Nova Otimização</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label htmlFor="campaign">Campanha *</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => {
                            setManualCampaign(!manualCampaign);
                            setCurrentCampaign('');
                            setCurrentAdset('');
                            setCurrentAd('');
                          }}
                        >
                          {manualCampaign ? 'Selecionar' : 'Digitar'}
                        </Button>
                      </div>
                      {manualCampaign ? (
                        <Input
                          id="campaign"
                          placeholder="Digite o nome da campanha"
                          value={currentCampaign}
                          onChange={(e) => {
                            setCurrentCampaign(e.target.value);
                            setCurrentAdset('');
                            setCurrentAd('');
                          }}
                        />
                      ) : (
                        <Popover open={campaignOpen} onOpenChange={setCampaignOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={campaignOpen}
                              className="w-full justify-between"
                            >
                              {currentCampaign || "Selecione a campanha"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[400px] p-0">
                            <Command>
                              <CommandInput placeholder="Pesquisar campanha..." />
                              <CommandList>
                                <CommandEmpty>Nenhuma campanha encontrada.</CommandEmpty>
                                <CommandGroup>
                                  {availableCampaigns.map((campaign) => (
                                    <CommandItem
                                      key={campaign}
                                      value={campaign}
                                      onSelect={(value) => {
                                        setCurrentCampaign(value);
                                        setCurrentAdset('');
                                        setCurrentAd('');
                                        setCampaignOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          currentCampaign === campaign ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {campaign}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label htmlFor="adset">Conjunto de Anúncios (Opcional)</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => {
                            setManualAdset(!manualAdset);
                            setCurrentAdset('');
                            setCurrentAd('');
                          }}
                        >
                          {manualAdset ? 'Selecionar' : 'Digitar'}
                        </Button>
                      </div>
                      {manualAdset ? (
                        <Input
                          id="adset"
                          placeholder="Digite o nome do conjunto de anúncios"
                          value={currentAdset}
                          onChange={(e) => {
                            setCurrentAdset(e.target.value);
                            setCurrentAd('');
                          }}
                          disabled={!currentCampaign}
                        />
                      ) : (
                        <Popover open={adsetOpen} onOpenChange={setAdsetOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={adsetOpen}
                              className="w-full justify-between"
                              disabled={!currentCampaign}
                            >
                              {currentAdset || "Selecione o conjunto (opcional)"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[400px] p-0">
                            <Command>
                              <CommandInput placeholder="Pesquisar conjunto..." />
                              <CommandList>
                                <CommandEmpty>Nenhum conjunto encontrado.</CommandEmpty>
                                <CommandGroup>
                                  {availableAdsets.map((adset) => (
                                    <CommandItem
                                      key={adset}
                                      value={adset}
                                      onSelect={(value) => {
                                        setCurrentAdset(value);
                                        setCurrentAd('');
                                        setAdsetOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          currentAdset === adset ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {adset}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <Label htmlFor="ad">Anúncio (Opcional)</Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs"
                          onClick={() => {
                            setManualAd(!manualAd);
                            setCurrentAd('');
                          }}
                        >
                          {manualAd ? 'Selecionar' : 'Digitar'}
                        </Button>
                      </div>
                      {manualAd ? (
                        <Input
                          id="ad"
                          placeholder="Digite o nome do anúncio"
                          value={currentAd}
                          onChange={(e) => setCurrentAd(e.target.value)}
                          disabled={!currentAdset}
                        />
                      ) : (
                        <Popover open={adOpen} onOpenChange={setAdOpen}>
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={adOpen}
                              className="w-full justify-between"
                              disabled={!currentAdset}
                            >
                              {currentAd || "Selecione o anúncio (opcional)"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="w-[400px] p-0">
                            <Command>
                              <CommandInput placeholder="Pesquisar anúncio..." />
                              <CommandList>
                                <CommandEmpty>Nenhum anúncio encontrado.</CommandEmpty>
                                <CommandGroup>
                                  {availableAds.map((ad) => (
                                    <CommandItem
                                      key={ad}
                                      value={ad}
                                      onSelect={(value) => {
                                        setCurrentAd(value);
                                        setAdOpen(false);
                                      }}
                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          currentAd === ad ? "opacity-100" : "opacity-0"
                                        )}
                                      />
                                      {ad}
                                    </CommandItem>
                                  ))}
                                </CommandGroup>
                              </CommandList>
                            </Command>
                          </PopoverContent>
                        </Popover>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="type">
                        Tipo de Otimização <span className="text-destructive">*</span>
                      </Label>
                      <Select value={currentType} onValueChange={setCurrentType}>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o tipo" />
                        </SelectTrigger>
                        <SelectContent>
                          {optimizationTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-end">
                      <Button onClick={addOptimization} className="w-full">
                        <Plus className="h-4 w-4 mr-2" />
                        Adicionar à Lista
                      </Button>
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="description">
                      Descrição <span className="text-destructive">*</span>
                    </Label>
                    <Textarea
                      id="description"
                      placeholder="Descreva a otimização a ser realizada..."
                      value={currentDescription}
                      onChange={(e) => setCurrentDescription(e.target.value)}
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* List of Added Optimizations */}
              {optimizations.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg flex items-center gap-2">
                      Otimizações a Enviar
                      <Badge variant="secondary">{optimizations.length}</Badge>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {optimizations.map((opt, index) => (
                        <div 
                          key={opt.id} 
                          className="flex items-start justify-between p-3 bg-muted/50 rounded-lg"
                        >
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-sm font-medium">#{index + 1}</span>
                              <Badge variant="outline">{opt.optimization_type}</Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              <strong>Campanha:</strong> {opt.campaign_name}
                              {opt.adset_name && <> | <strong>Conjunto:</strong> {opt.adset_name}</>}
                              {opt.ad_name && <> | <strong>Anúncio:</strong> {opt.ad_name}</>}
                            </p>
                            <p className="text-sm mt-1">{opt.description}</p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => removeOptimization(opt.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          {/* Submit Button */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit} disabled={optimizations.length === 0}>
              <Save className="h-4 w-4 mr-2" />
              Enviar {optimizations.length} Otimização(ões)
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
