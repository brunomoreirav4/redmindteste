import { useState, useMemo, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Users, TrendingUp, Building2, HeartPulse, AlertTriangle, Shield, CheckCircle, Clock, AlertCircle, DollarSign, ChevronDown, ChevronUp, Flame } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ClientCard } from "@/components/ClientCard";
import { ClientModal } from "@/components/ClientModal";
import { CreateClientModal } from "@/components/CreateClientModal";
import { EditClientNameModal } from "@/components/EditClientNameModal";
import { ClientFilters } from "@/components/ClientFilters";
import { useClients, useDeleteClient } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import { useChurnRecords } from "@/hooks/useChurnRecords";
import { exportClientToPDF } from "@/utils/pdfExport";
import { Client } from "@/types/client";
import { toast } from "sonner";

const Index = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditNameModalOpen, setIsEditNameModalOpen] = useState(false);
  const [clientToEdit, setClientToEdit] = useState<Client | null>(null);
  const [showHealthLists, setShowHealthLists] = useState(true);

  const typeFilter = searchParams.get('type') || 'all';
  const statusFilter = searchParams.get('status') || 'Ativo';
  const managerFilter = searchParams.get('manager') || 'all';
  const squadFilter = searchParams.get('squad') || 'all';
  const nameFilter = searchParams.get('name') || '';
  const healthSquadFilter = searchParams.get('hsquad') || 'all';
  const healthTypeFilter = searchParams.get('htype') || 'all';

  const updateFilter = useCallback((key: string, value: string) => {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      if (value === 'all' || value === '') {
        next.delete(key);
      } else {
        next.set(key, value);
      }
      return next;
    }, { replace: true });
  }, [setSearchParams]);

  const setTypeFilter = (v: string) => updateFilter('type', v);
  const setStatusFilter = (v: string) => updateFilter('status', v);
  const setManagerFilter = (v: string) => updateFilter('manager', v);
  const setSquadFilter = (v: string) => updateFilter('squad', v);
  const setNameFilter = (v: string) => updateFilter('name', v);
  const setHealthSquadFilter = (v: string) => updateFilter('hsquad', v);
  const setHealthTypeFilter = (v: string) => updateFilter('htype', v);

  const { data: clients = [], isLoading, error, refetch } = useClients();
  const { squads = [] } = useSquads();
  const { churnRecords } = useChurnRecords();
  const deleteClient = useDeleteClient();
  

  const handleHealthUpdate = () => {
    refetch();
  };

  const filteredClients = useMemo(() => {
    return clients.filter(client => {
      const matchesType = typeFilter === 'all' || client.type === typeFilter;
      const matchesStatus = statusFilter === 'all' || client.status === statusFilter;
      const matchesManager = managerFilter === 'all' || client.manager === managerFilter;
      const matchesSquad = squadFilter === 'all' || client.squad_id === squadFilter;
      const matchesName = !nameFilter || client.name.toLowerCase().includes(nameFilter.toLowerCase());
      return matchesType && matchesStatus && matchesManager && matchesSquad && matchesName;
    });
  }, [clients, typeFilter, statusFilter, managerFilter, squadFilter, nameFilter]);

  const clientsByType = useMemo(() => {
    const saber = filteredClients
      .filter(c => c.type === 'Saber')
      .sort((a, b) => {
        if (a.status === 'Ativo' && b.status !== 'Ativo') return -1;
        if (a.status !== 'Ativo' && b.status === 'Ativo') return 1;
        return a.name.localeCompare(b.name);
      });

    const ter = filteredClients
      .filter(c => c.type === 'Ter')
      .sort((a, b) => {
        if (a.status === 'Ativo' && b.status !== 'Ativo') return -1;
        if (a.status !== 'Ativo' && b.status === 'Ativo') return 1;
        return a.name.localeCompare(b.name);
      });

    const executar = filteredClients
      .filter(c => c.type === 'Executar')
      .sort((a, b) => {
        if (a.status === 'Ativo' && b.status !== 'Ativo') return -1;
        if (a.status !== 'Ativo' && b.status === 'Ativo') return 1;
        return a.name.localeCompare(b.name);
      });

    const potencializar = filteredClients
      .filter(c => c.type === 'Potencializar')
      .sort((a, b) => {
        if (a.status === 'Ativo' && b.status !== 'Ativo') return -1;
        if (a.status !== 'Ativo' && b.status === 'Ativo') return 1;
        return a.name.localeCompare(b.name);
      });

    return { saber, ter, executar, potencializar };
  }, [filteredClients]);

  const stats = useMemo(() => {
    const activeOnly = clients.filter(c => c.status === 'Ativo');
    const saber = activeOnly.filter(c => c.type === 'Saber').length;
    const ter = activeOnly.filter(c => c.type === 'Ter').length;
    const executar = activeOnly.filter(c => c.type === 'Executar').length;
    const potencializar = activeOnly.filter(c => c.type === 'Potencializar').length;
    
    return {
      total: clients.length,
      active: saber + ter + executar + potencializar, // Soma apenas as 4 categorias recorrentes
      saber,
      ter,
      executar,
      potencializar,
    };
  }, [clients]);

  // Active clients que são recorrentes (excluindo Escopo Fechado)
  const activeClients = useMemo(() => clients.filter(c => c.status === 'Ativo'), [clients]);
  const activeRecurringClients = useMemo(() => 
    activeClients.filter(c => (c.type as string) !== 'Escopo Fechado'), 
    [activeClients]
  );

  // Clients filtered by health squad and type filter (apenas recorrentes)
  const healthFilteredClients = useMemo(() => {
    let filtered = activeRecurringClients;
    if (healthSquadFilter !== 'all') {
      filtered = filtered.filter(c => c.squad_id === healthSquadFilter);
    }
    if (healthTypeFilter !== 'all') {
      filtered = filtered.filter(c => c.type === healthTypeFilter);
    }
    return filtered;
  }, [activeRecurringClients, healthSquadFilter, healthTypeFilter]);

  const healthStats = useMemo(() => ({
    onboarding: healthFilteredClients.filter(c => c.flag_saude === 'Onboarding'),
    danger: healthFilteredClients.filter(c => c.flag_saude === 'Danger'),
    care: healthFilteredClients.filter(c => c.flag_saude === 'Care'),
    safe: healthFilteredClients.filter(c => c.flag_saude === 'Safe'),
    noFlag: healthFilteredClients.filter(c => !c.flag_saude),
  }), [healthFilteredClients]);

  const totalHealthClients = healthFilteredClients.length;

  const getPercentage = (count: number) => {
    if (totalHealthClients === 0) return '0%';
    return `${((count / totalHealthClients) * 100).toFixed(0)}%`;
  };

  // Risco = Danger + Care
  const riscoCount = healthStats.danger.length + healthStats.care.length;

  // Aviso Prévio baseado em churn records com status = 'aviso_previo'
  const avisosPrevioData = useMemo(() => {
    // Filtrar churns com status aviso_previo
    const avisosChurn = churnRecords.filter(churn => churn.status === 'aviso_previo');
    
    // Mapear para incluir dados do cliente
    let mappedAvisos = avisosChurn.map(churn => {
      const client = clients.find(c => c.id === churn.client_id);
      return {
        ...churn,
        client,
      };
    });
    
    // Filtrar por squad se necessário
    if (healthSquadFilter !== 'all') {
      mappedAvisos = mappedAvisos.filter(aviso => aviso.squad_id === healthSquadFilter);
    }
    
    // Filtrar por tipo se necessário
    if (healthTypeFilter !== 'all') {
      mappedAvisos = mappedAvisos.filter(aviso => aviso.client?.type === healthTypeFilter);
    }
    
    return mappedAvisos;
  }, [churnRecords, clients, healthSquadFilter, healthTypeFilter]);

  const churnPrevisto = useMemo(() => {
    return avisosPrevioData.reduce((total, aviso) => {
      return total + (aviso.valor || 0);
    }, 0);
  }, [avisosPrevioData]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleViewDetails = (client: Client) => {
    setSelectedClient(client);
    setIsModalOpen(true);
  };

  const handleExportPdf = async (client: Client) => {
    try {
      await exportClientToPDF(client);
      toast.success("PDF exportado com sucesso!");
    } catch (error) {
      toast.error("Erro ao exportar PDF");
    }
  };

  const handleEditName = (client: Client) => {
    setClientToEdit(client);
    setIsEditNameModalOpen(true);
  };

  const handleDeleteClient = async (clientId: string) => {
    try {
      await deleteClient.mutateAsync(clientId);
      toast.success("Cliente excluído com sucesso!");
    } catch (error) {
      toast.error("Erro ao excluir cliente");
      console.error("Erro ao excluir cliente:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando clientes...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-destructive mb-4">Erro ao carregar clientes</p>
          <Button onClick={() => window.location.reload()}>
            Tentar Novamente
          </Button>
        </div>
      </div>
    );
  }

  const ClientHealthList = ({ clients: clientList, emptyMessage }: { clients: Client[], emptyMessage: string }) => (
    <div className="space-y-2">
      {clientList.length === 0 ? (
        <p className="text-muted-foreground text-sm">{emptyMessage}</p>
      ) : (
        clientList.map(client => (
          <div key={client.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              {client.logo_url ? (
                <img src={client.logo_url} alt={client.name} className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                  <span className="text-primary text-xs font-bold">{client.name.charAt(0)}</span>
                </div>
              )}
              <div>
                <p className="font-medium text-sm">{client.name}</p>
                <p className="text-xs text-muted-foreground">{client.type} • {client.manager || 'Sem gestor'}</p>
              </div>
            </div>
            {client.nota_final !== null && client.nota_final !== undefined && (
              <span className="text-sm font-medium">Nota: {client.nota_final.toFixed(1)}</span>
            )}
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="squircle-lg bg-card border border-border/10 mx-2 mt-2 mb-6">
        <div className="container mx-auto px-6 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-foreground mb-2">
                <span className="text-primary">
                  Gestão de Clientes
                </span>
              </h1>
              <p className="text-muted-foreground">
                Gestão completa de assessoria e escopo fechado
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-primary hover:bg-primary/90 shadow-v4"
                size="lg"
              >
                <Plus className="h-5 w-5 mr-2" />
                Adicionar Cliente
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4 mt-6">
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Ativos</p>
                    <p className="text-2xl font-bold text-green-500">{stats.active}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Saber</p>
                    <p className="text-2xl font-bold text-primary">{stats.saber}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Ter</p>
                    <p className="text-2xl font-bold text-primary">{stats.ter}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Executar</p>
                    <p className="text-2xl font-bold text-primary">{stats.executar}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Building2 className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Potencializar</p>
                    <p className="text-2xl font-bold text-primary">{stats.potencializar}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-4">
        <Tabs defaultValue="clients" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="clients" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Clientes
            </TabsTrigger>
            <TabsTrigger value="health" className="flex items-center gap-2">
              <HeartPulse className="h-4 w-4" />
              Saúde dos Projetos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="clients">
            {/* Filters */}
            <div className="mb-8">
              <ClientFilters
                clients={clients}
                squads={squads}
                typeFilter={typeFilter}
                statusFilter={statusFilter}
                managerFilter={managerFilter}
                squadFilter={squadFilter}
                nameFilter={nameFilter}
                onTypeFilterChange={setTypeFilter}
                onStatusFilterChange={setStatusFilter}
                onManagerFilterChange={setManagerFilter}
                onSquadFilterChange={setSquadFilter}
                onNameFilterChange={setNameFilter}
              />
            </div>

            {/* Client Sections */}
            <div className="space-y-10">
              {/* Saber */}
              <section>
                <div className="flex items-center mb-6">
                  <h2 className="text-2xl font-semibold text-foreground">
                    Clientes Saber
                  </h2>
                  <span className="ml-3 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-medium">
                    {clientsByType.saber.length}
                  </span>
                </div>
                
                {clientsByType.saber.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {clientsByType.saber.map(client => (
                      <ClientCard
                        key={client.id}
                        client={client}
                        onViewDetails={() => handleViewDetails(client)}
                        onExportPdf={() => handleExportPdf(client)}
                        onEditName={() => handleEditName(client)}
                        onDelete={() => handleDeleteClient(client.id)}
                        onHealthUpdate={handleHealthUpdate}
                      />
                    ))}
                  </div>
                ) : (
                  <Card className="p-8 text-center border-dashed">
                    <p className="text-muted-foreground">
                      {typeFilter === 'all' && managerFilter === 'all' 
                        ? 'Nenhum cliente Saber cadastrado'
                        : 'Nenhum cliente encontrado com os filtros aplicados'
                      }
                    </p>
                  </Card>
                )}
              </section>

              {/* Ter */}
              <section>
                <div className="flex items-center mb-6">
                  <h2 className="text-2xl font-semibold text-foreground">
                    Clientes Ter
                  </h2>
                  <span className="ml-3 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-medium">
                    {clientsByType.ter.length}
                  </span>
                </div>
                
                {clientsByType.ter.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {clientsByType.ter.map(client => (
                      <ClientCard
                        key={client.id}
                        client={client}
                        onViewDetails={() => handleViewDetails(client)}
                        onExportPdf={() => handleExportPdf(client)}
                        onEditName={() => handleEditName(client)}
                        onDelete={() => handleDeleteClient(client.id)}
                        onHealthUpdate={handleHealthUpdate}
                      />
                    ))}
                  </div>
                ) : (
                  <Card className="p-8 text-center border-dashed">
                    <p className="text-muted-foreground">
                      {typeFilter === 'all' && managerFilter === 'all'
                        ? 'Nenhum cliente Ter cadastrado'
                        : 'Nenhum cliente encontrado com os filtros aplicados'
                      }
                    </p>
                  </Card>
                )}
              </section>

              {/* Executar */}
              <section>
                <div className="flex items-center mb-6">
                  <h2 className="text-2xl font-semibold text-foreground">
                    Clientes Executar
                  </h2>
                  <span className="ml-3 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-medium">
                    {clientsByType.executar.length}
                  </span>
                </div>
                
                {clientsByType.executar.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {clientsByType.executar.map(client => (
                      <ClientCard
                        key={client.id}
                        client={client}
                        onViewDetails={() => handleViewDetails(client)}
                        onExportPdf={() => handleExportPdf(client)}
                        onEditName={() => handleEditName(client)}
                        onDelete={() => handleDeleteClient(client.id)}
                        onHealthUpdate={handleHealthUpdate}
                      />
                    ))}
                  </div>
                ) : (
                  <Card className="p-8 text-center border-dashed">
                    <p className="text-muted-foreground">
                      {typeFilter === 'all' && managerFilter === 'all'
                        ? 'Nenhum cliente Executar cadastrado'
                        : 'Nenhum cliente encontrado com os filtros aplicados'
                      }
                    </p>
                  </Card>
                )}
              </section>

              {/* Potencializar */}
              <section>
                <div className="flex items-center mb-6">
                  <h2 className="text-2xl font-semibold text-foreground">
                    Clientes Potencializar
                  </h2>
                  <span className="ml-3 px-3 py-1 bg-primary/20 text-primary rounded-full text-sm font-medium">
                    {clientsByType.potencializar.length}
                  </span>
                </div>
                
                {clientsByType.potencializar.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {clientsByType.potencializar.map(client => (
                      <ClientCard
                        key={client.id}
                        client={client}
                        onViewDetails={() => handleViewDetails(client)}
                        onExportPdf={() => handleExportPdf(client)}
                        onEditName={() => handleEditName(client)}
                        onDelete={() => handleDeleteClient(client.id)}
                        onHealthUpdate={handleHealthUpdate}
                      />
                    ))}
                  </div>
                ) : (
                  <Card className="p-8 text-center border-dashed">
                    <p className="text-muted-foreground">
                      {typeFilter === 'all' && managerFilter === 'all'
                        ? 'Nenhum cliente Potencializar cadastrado'
                        : 'Nenhum cliente encontrado com os filtros aplicados'
                      }
                    </p>
                  </Card>
                )}
              </section>
            </div>
          </TabsContent>

          <TabsContent value="health">
            {/* Health Filters */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <Select value={healthSquadFilter} onValueChange={setHealthSquadFilter}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filtrar por squad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os squads</SelectItem>
                    {squads.map((squad) => (
                      <SelectItem key={squad.id} value={squad.id}>
                        {squad.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select value={healthTypeFilter} onValueChange={setHealthTypeFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filtrar por tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os tipos</SelectItem>
                    <SelectItem value="Saber">Saber</SelectItem>
                    <SelectItem value="Ter">Ter</SelectItem>
                    <SelectItem value="Executar">Executar</SelectItem>
                    <SelectItem value="Potencializar">Potencializar</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowHealthLists(!showHealthLists)}
              >
                {showHealthLists ? (
                  <>
                    <ChevronUp className="mr-2 h-4 w-4" />
                    Ocultar Listas
                  </>
                ) : (
                  <>
                    <ChevronDown className="mr-2 h-4 w-4" />
                    Mostrar Listas
                  </>
                )}
              </Button>
            </div>

            {/* Health Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-8 gap-4 mb-8">
              <Card className="bg-primary/10 border-primary/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <Users className="h-4 w-4 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Total</p>
                      <p className="text-2xl font-bold text-primary">{totalHealthClients}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-blue-500/10 border-blue-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <Clock className="h-4 w-4 text-blue-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Onboarding</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-blue-500">{healthStats.onboarding.length}</p>
                        <p className="text-xs text-muted-foreground">{getPercentage(healthStats.onboarding.length)}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-red-500/10 border-red-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Danger</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-red-500">{healthStats.danger.length}</p>
                        <p className="text-xs text-muted-foreground">{getPercentage(healthStats.danger.length)}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-yellow-500/10 border-yellow-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <Shield className="h-4 w-4 text-yellow-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Care</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-yellow-500">{healthStats.care.length}</p>
                        <p className="text-xs text-muted-foreground">{getPercentage(healthStats.care.length)}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-green-500/10 border-green-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="h-4 w-4 text-green-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Safe</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-green-500">{healthStats.safe.length}</p>
                        <p className="text-xs text-muted-foreground">{getPercentage(healthStats.safe.length)}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-purple-500/10 border-purple-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <Flame className="h-4 w-4 text-purple-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Risco</p>
                      <div className="flex items-baseline gap-2">
                        <p className="text-2xl font-bold text-purple-500">{riscoCount}</p>
                        <p className="text-xs text-muted-foreground">{getPercentage(riscoCount)}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-orange-500/10 border-orange-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <AlertCircle className="h-4 w-4 text-orange-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Aviso Prévio</p>
                      <p className="text-2xl font-bold text-orange-500">{avisosPrevioData.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-red-500/10 border-red-500/30">
                <CardContent className="pt-6">
                  <div className="flex items-center space-x-2">
                    <DollarSign className="h-4 w-4 text-red-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Churn Previsto</p>
                      <p className="text-xl font-bold text-red-500">{formatCurrency(churnPrevisto)}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Health Cards */}
            {showHealthLists && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="border-red-500/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-red-500">
                      <AlertTriangle className="h-5 w-5" />
                      Danger ({healthStats.danger.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ClientHealthList clients={healthStats.danger} emptyMessage="Nenhum cliente em Danger" />
                  </CardContent>
                </Card>

                <Card className="border-yellow-500/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-yellow-500">
                      <Shield className="h-5 w-5" />
                      Care ({healthStats.care.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ClientHealthList clients={healthStats.care} emptyMessage="Nenhum cliente em Care" />
                  </CardContent>
                </Card>

                <Card className="border-green-500/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-green-500">
                      <CheckCircle className="h-5 w-5" />
                      Safe ({healthStats.safe.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ClientHealthList clients={healthStats.safe} emptyMessage="Nenhum cliente em Safe" />
                  </CardContent>
                </Card>

                <Card className="border-blue-500/30">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-blue-500">
                      <Clock className="h-5 w-5" />
                      Onboarding ({healthStats.onboarding.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ClientHealthList clients={healthStats.onboarding} emptyMessage="Nenhum cliente em Onboarding" />
                  </CardContent>
                </Card>

                <Card className="border-orange-500/30 lg:col-span-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-orange-500">
                      <AlertCircle className="h-5 w-5" />
                      Clientes em Aviso Prévio ({avisosPrevioData.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {avisosPrevioData.length === 0 ? (
                        <p className="text-muted-foreground text-sm">Nenhum cliente em aviso prévio</p>
                      ) : (
                        avisosPrevioData.map(aviso => (
                          <div key={aviso.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-3">
                              {aviso.client?.logo_url ? (
                                <img src={aviso.client.logo_url} alt={aviso.client_name} className="w-8 h-8 rounded-full object-cover" />
                              ) : (
                                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
                                  <span className="text-primary text-xs font-bold">{aviso.client_name?.charAt(0) || '?'}</span>
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-sm">{aviso.client_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {aviso.produto} • {aviso.tipo} • R$ {aviso.valor?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                                </p>
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium text-orange-500">
                                {aviso.data_solicitacao ? new Date(aviso.data_solicitacao).toLocaleDateString('pt-BR') : '-'}
                              </p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </CardContent>
                </Card>

                {healthStats.noFlag.length > 0 && (
                  <Card className="border-muted lg:col-span-2">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-muted-foreground">
                        <HeartPulse className="h-5 w-5" />
                        Sem Avaliação de Saúde ({healthStats.noFlag.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <ClientHealthList clients={healthStats.noFlag} emptyMessage="Todos os clientes foram avaliados" />
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>

      {/* Modals */}
      <ClientModal
        client={selectedClient}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedClient(null);
        }}
      />
      
      <CreateClientModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
      
      <EditClientNameModal
        client={clientToEdit}
        isOpen={isEditNameModalOpen}
        onClose={() => {
          setIsEditNameModalOpen(false);
          setClientToEdit(null);
        }}
      />
    </div>
  );
};

export default Index;
