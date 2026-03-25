import { useState, useMemo, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, CalendarIcon, DollarSign, Users, TrendingUp, Filter, Search, Upload, FileSpreadsheet, ShoppingCart, Pencil, Trash2, BarChart3 } from "lucide-react";
import * as XLSX from 'xlsx';
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { cn } from "@/lib/utils";
import { useSales, useCreateSale, useUpdateSale, useDeleteSale } from "@/hooks/useSales";
import { useUsers } from "@/hooks/useUsers";
import { useClients } from "@/hooks/useClients";
import { useAuth } from "@/hooks/useAuth";
import { SaleFromLeadModal } from "@/components/SaleFromLeadModal";
import { useLeads } from "@/hooks/useLeads";
import { Combobox } from "@/components/ui/combobox";
import { SalesCharts } from "@/components/SalesCharts";
import { SalesFilters } from "@/components/SalesFilters";
import type { CreateSaleData, SaleFilters, SaleLeadOrigin, ServiceType, SaleType } from "@/types/sale";
import type { Client } from "@/types/client";

const saleTypes: SaleType[] = ['Saber', 'Ter', 'Executar', 'Potencializar'];

const leadOrigins: SaleLeadOrigin[] = ['Atribuição', 'Broker', 'Deal broker', 'Colab', 'Recomendação', 'Indicação', 'Outbound', 'Eventos', 'Portal', 'M&A'];
const serviceTypes: ServiceType[] = [
  'Estruturação Estratégica',
  'Estruturação Comercial', 
  'Meta ads',
  'Google ads',
  'CRM',
  'Social Media',
  'Criativos',
  'Assessoria de Growth'
];

export default function Sales() {
  const [activeTab, setActiveTab] = useState("lista");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isLeadSaleModalOpen, setIsLeadSaleModalOpen] = useState(false);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const [filters, setFilters] = useState<SaleFilters>({});
  const [clientNameInput, setClientNameInput] = useState('');
  const [dateFilters, setDateFilters] = useState({ startDate: '', endDate: '' });
  const [searchTerm, setSearchTerm] = useState('');
  const [saleTypeFilter, setSaleTypeFilter] = useState<string>('all');
  const [leadOriginFilter, setLeadOriginFilter] = useState<string>('all');
  const [serviceFilter, setServiceFilter] = useState<string>('all');
  const [closerFilter, setCloserFilter] = useState<string>('all');
  const [sdrFilter, setSdrFilter] = useState<string>('all');
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importData, setImportData] = useState<any[]>([]);
  const [isProcessingImport, setIsProcessingImport] = useState(false);
  const [editingSale, setEditingSale] = useState<any | null>(null);
  const [newSale, setNewSale] = useState<CreateSaleData & { lead_id?: string }>({
    client_name: '',
    cnpj: '',
    stakeholder_name: '',
    lead_origin: 'Broker',
    sale_type: 'Saber',
    escopo_value: 0,
    fee_value: 0,
    contracted_services: [],
    closer_id: null,
    sdr_id: null,
    sale_date: format(new Date(), 'yyyy-MM-dd'),
    lead_id: undefined,
  });

  const { isAdmin } = useAuth();
  
  // Debounce do filtro de cliente para não fazer muitas requisições
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, client_name: clientNameInput || undefined }));
    }, 300);
    return () => clearTimeout(timer);
  }, [clientNameInput]);

  // Debounce dos filtros de data para não disparar busca a cada tecla
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ 
        ...prev, 
        startDate: dateFilters.startDate || undefined,
        endDate: dateFilters.endDate || undefined
      }));
    }, 800); // 800ms para dar tempo de digitar a data completa
    return () => clearTimeout(timer);
  }, [dateFilters.startDate, dateFilters.endDate]);
  
  const { data: sales = [], isLoading } = useSales(filters);
  const { data: users = [] } = useUsers();
  const { data: clients = [] } = useClients();
  const { leads } = useLeads();
  const createSaleMutation = useCreateSale();
  const updateSaleMutation = useUpdateSale();
  const deleteSaleMutation = useDeleteSale();

  // Leads disponíveis para vincular (não ganhos ainda)
  const availableLeads = leads.filter(lead => lead.status !== 'Ganho');
  const leadOptions = availableLeads.map(lead => ({
    value: lead.id,
    label: `${lead.empresa} - ${lead.nome || 'Sem nome'}`
  }));

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  // Atualizar dados da venda quando um lead é selecionado
  const handleLeadSelect = (leadId: string | null) => {
    setSelectedLeadId(leadId);
    if (!leadId) return;
    
    const lead = leads.find(l => l.id === leadId);
    if (lead) {
      setNewSale(prev => ({
        ...prev,
        client_name: lead.empresa || '',
        stakeholder_name: lead.nome || '',
        lead_origin: (lead.origin as SaleLeadOrigin) || 'Broker',
        lead_id: leadId,
      }));
      setSearchTerm('');
      setSelectedClient(null);
    }
  };

  const filteredClients = clients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Filtros locais para tipo de venda, origem e serviço
  const filteredSales = useMemo(() => {
    return sales.filter(sale => {
      if (saleTypeFilter !== 'all' && sale.sale_type !== saleTypeFilter) return false;
      if (leadOriginFilter !== 'all' && sale.lead_origin !== leadOriginFilter) return false;
      if (serviceFilter !== 'all' && !sale.contracted_services.includes(serviceFilter as any)) return false;
      if (closerFilter !== 'all' && sale.closer_id !== closerFilter) return false;
      if (sdrFilter !== 'all' && sale.sdr_id !== sdrFilter) return false;
      return true;
    });
  }, [sales, saleTypeFilter, leadOriginFilter, serviceFilter, closerFilter, sdrFilter]);

  const stats = useMemo(() => ({
    total: filteredSales.length,
    totalValue: filteredSales.reduce((sum, sale) => sum + sale.total_value, 0),
    avgValue: filteredSales.length > 0 ? filteredSales.reduce((sum, sale) => sum + sale.total_value, 0) / filteredSales.length : 0,
    thisMonth: filteredSales.filter(sale => {
      const saleDate = new Date(sale.sale_date);
      const now = new Date();
      return saleDate.getMonth() === now.getMonth() && saleDate.getFullYear() === now.getFullYear();
    }).length,
  }), [filteredSales]);

  const handleCreateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createSaleMutation.mutateAsync(newSale);
      setNewSale({
        client_name: '',
        cnpj: '',
        stakeholder_name: '',
        lead_origin: 'Broker',
        sale_type: 'Saber',
        escopo_value: 0,
        fee_value: 0,
        contracted_services: [],
        closer_id: null,
        sdr_id: null,
        sale_date: format(new Date(), 'yyyy-MM-dd'),
        lead_id: undefined,
      });
      setSelectedClient(null);
      setSearchTerm('');
      setSelectedLeadId(null);
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error('Erro ao criar venda:', error);
    }
  };

  const handleSelectClient = (client: Client) => {
    setSelectedClient(client);
    setNewSale(prev => ({
      ...prev,
      client_name: client.name,
      cnpj: client.cnpj || prev.cnpj || '',
      stakeholder_name: client.stakeholder_name || prev.stakeholder_name || '',
    }));
    setSearchTerm('');
  };

  const handleCreateNewClient = () => {
    if (searchTerm.trim()) {
      setNewSale(prev => ({
        ...prev,
        client_name: searchTerm.trim(),
      }));
      setSearchTerm('');
    }
  };

  const handleServiceToggle = (service: ServiceType, checked: boolean) => {
    setNewSale(prev => ({
      ...prev,
      contracted_services: checked
        ? [...prev.contracted_services, service]
        : prev.contracted_services.filter(s => s !== service)
    }));
  };

  const handleLeadSaleSubmit = async (saleData: any) => {
    await createSaleMutation.mutateAsync(saleData);
  };

  const handleEditSale = (sale: any) => {
    setEditingSale({
      id: sale.id,
      lead_id: sale.lead_id,
      client_id: sale.client_id,
      client_name: sale.client_name,
      cnpj: sale.cnpj,
      stakeholder_name: sale.stakeholder_name,
      lead_origin: sale.lead_origin,
      sale_type: sale.sale_type,
      escopo_value: sale.escopo_value,
      fee_value: sale.fee_value,
      contracted_services: sale.contracted_services,
      closer_id: sale.closer_id,
      sdr_id: sale.sdr_id,
      sale_date: sale.sale_date,
    });
    setIsEditDialogOpen(true);
  };
  const handleSyncFromLead = async () => {
    if (!editingSale?.lead_id) return;
    
    try {
      const { supabase } = await import('@/integrations/supabase/client');
      const supabaseAny = supabase as any;
      const { data: leadData } = await supabaseAny
        .from('leads')
        .select('closer, sdr, bdr')
        .eq('id', editingSale.lead_id)
        .maybeSingle();
      
      if (!leadData) return;

      const namesToFind = [leadData.closer, leadData.sdr, leadData.bdr].filter(Boolean);
      if (namesToFind.length === 0) return;

      const { data: profiles } = await supabaseAny
        .from('profiles')
        .select('user_id, name')
        .in('name', namesToFind);

      if (profiles) {
        const profileMap = new Map(profiles.map((p: any) => [p.name, p.user_id]));
        setEditingSale((prev: any) => ({
          ...prev,
          closer_id: leadData.closer ? profileMap.get(leadData.closer) || prev.closer_id : prev.closer_id,
          sdr_id: (leadData.sdr || leadData.bdr) ? profileMap.get(leadData.sdr || leadData.bdr) || prev.sdr_id : prev.sdr_id,
        }));
      }
    } catch (error) {
      console.error('Erro ao sincronizar com lead:', error);
    }
  };

  const handleUpdateSale = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSale) return;

    try {
      // Se tiver client_id vinculado, atualizar o nome do cliente também
      if (editingSale.client_id && editingSale.client_name) {
        const { supabase } = await import('@/integrations/supabase/client');
        const supabaseAny = supabase as any;
        await supabaseAny
          .from('clients')
          .update({ name: editingSale.client_name })
          .eq('id', editingSale.client_id);
      }
      
      await updateSaleMutation.mutateAsync(editingSale);
      setEditingSale(null);
      setIsEditDialogOpen(false);
    } catch (error) {
      console.error('Erro ao atualizar venda:', error);
    }
  };

  const handleDeleteSale = async (saleId: string) => {
    if (!confirm('Tem certeza que deseja excluir esta venda?')) return;

    try {
      await deleteSaleMutation.mutateAsync(saleId);
    } catch (error) {
      console.error('Erro ao excluir venda:', error);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImportFile(file);
    const reader = new FileReader();
    
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        setImportData(jsonData);
      } catch (error) {
        console.error('Erro ao processar arquivo:', error);
      }
    };
    
    reader.readAsArrayBuffer(file);
  };

  const handleImportSales = async () => {
    if (!importData.length) return;
    
    setIsProcessingImport(true);
    
    try {
      const salesPromises = importData.map(async (row: any) => {
        // Mapear colunas da planilha para o formato esperado
        const saleData: CreateSaleData = {
          client_name: row['Nome do Cliente'] || row['client_name'] || '',
          cnpj: row['CNPJ'] || row['cnpj'] || '',
          stakeholder_name: row['Stakeholder'] || row['stakeholder_name'] || '',
          lead_origin: (row['Origem do Lead'] || row['lead_origin'] || 'Broker') as SaleLeadOrigin,
          sale_type: (row['Tipo de Venda'] || row['sale_type'] || 'Saber') as SaleType,
          escopo_value: parseFloat(row['Valor Escopo'] || row['escopo_value'] || '0'),
          fee_value: parseFloat(row['Valor Fee'] || row['fee_value'] || '0'),
          contracted_services: typeof row['Serviços'] === 'string' 
            ? row['Serviços'].split(',').map((s: string) => s.trim()).filter((s: string) => serviceTypes.includes(s as ServiceType)) as ServiceType[]
            : [],
          closer_id: null, // Pode ser mapeado se houver uma coluna correspondente
          sdr_id: null, // Pode ser mapeado se houver uma coluna correspondente
          sale_date: row['Data da Venda'] || row['sale_date'] || format(new Date(), 'yyyy-MM-dd'),
        };
        
        return createSaleMutation.mutateAsync(saleData);
      });
      
      await Promise.all(salesPromises);
      
      setIsImportDialogOpen(false);
      setImportFile(null);
      setImportData([]);
    } catch (error) {
      console.error('Erro ao importar vendas:', error);
    } finally {
      setIsProcessingImport(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Carregando vendas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="pb-2">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Comercial</p>
            <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">
              Gestão de Vendas
            </h1>
            <p className="text-sm text-muted-foreground/60 font-normal">
              Registro e controle de vendas realizadas
            </p>
          </div>
            
            <div className="flex items-center gap-3">
              {(isAdmin) && (
                <>
                  <Button 
                    variant="default" 
                    className="shadow-v4 bg-green-600 hover:bg-green-700" 
                    size="lg"
                    onClick={() => setIsLeadSaleModalOpen(true)}
                  >
                    <ShoppingCart className="h-5 w-5 mr-2" />
                    Venda de Lead
                  </Button>

                  <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="shadow-v4" size="lg">
                        <Upload className="h-5 w-5 mr-2" />
                        Importar Planilha
                      </Button>
                    </DialogTrigger>
                    
                    <DialogContent className="max-w-2xl">
                      <DialogHeader>
                        <DialogTitle>Importar Vendas via Planilha</DialogTitle>
                        <DialogDescription>
                          Faça upload de uma planilha Excel (.xlsx) ou CSV com os dados das vendas
                        </DialogDescription>
                      </DialogHeader>
                      
                      <div className="space-y-6">
                        <div className="space-y-4">
                          <div className="border-2 border-dashed border-border rounded-lg p-6 text-center">
                            <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                            <div className="space-y-2">
                              <h3 className="font-medium">Selecione sua planilha</h3>
                              <p className="text-sm text-muted-foreground">
                                Formatos aceitos: .xlsx, .xls, .csv
                              </p>
                              <input
                                type="file"
                                accept=".xlsx,.xls,.csv"
                                onChange={handleFileUpload}
                                className="hidden"
                                id="file-upload"
                              />
                              <Label htmlFor="file-upload" className="cursor-pointer">
                                <Button type="button" variant="outline" className="mt-2">
                                  <Upload className="h-4 w-4 mr-2" />
                                  Escolher Arquivo
                                </Button>
                              </Label>
                              {importFile && (
                                <p className="text-sm font-medium text-primary mt-2">
                                  Arquivo selecionado: {importFile.name}
                                </p>
                              )}
                            </div>
                          </div>
                          
                          {importData.length > 0 && (
                            <div className="space-y-4">
                              <div className="flex items-center justify-between">
                                <h4 className="font-medium">Prévia dos dados ({importData.length} registros)</h4>
                              </div>
                              <div className="max-h-60 overflow-y-auto border rounded">
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>Cliente</TableHead>
                                      <TableHead>CNPJ</TableHead>
                                      <TableHead>Tipo</TableHead>
                                      <TableHead>Valor Total</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {importData.slice(0, 5).map((row: any, index) => (
                                      <TableRow key={index}>
                                        <TableCell>{row['Nome do Cliente'] || row['client_name'] || 'N/A'}</TableCell>
                                        <TableCell>{row['CNPJ'] || row['cnpj'] || 'N/A'}</TableCell>
                                        <TableCell>{row['Tipo de Venda'] || row['sale_type'] || 'N/A'}</TableCell>
                                        <TableCell>
                                          {new Intl.NumberFormat('pt-BR', { 
                                            style: 'currency', 
                                            currency: 'BRL' 
                                          }).format(
                                            (parseFloat(row['Valor Escopo'] || row['escopo_value'] || '0') +
                                            parseFloat(row['Valor Fee'] || row['fee_value'] || '0'))
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                                {importData.length > 5 && (
                                  <p className="text-center text-sm text-muted-foreground p-2">
                                    ... e mais {importData.length - 5} registros
                                  </p>
                                )}
                              </div>
                              
                              <div className="bg-muted p-4 rounded-lg">
                                <h5 className="font-medium mb-2">Colunas esperadas na planilha:</h5>
                                <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                                  <span>• Nome do Cliente</span>
                                  <span>• CNPJ</span>
                                  <span>• Stakeholder</span>
                                  <span>• Origem do Lead</span>
                                  <span>• Tipo de Venda</span>
                                  <span>• Valor Escopo</span>
                                  <span>• Valor Fee</span>
                                  <span>• Data da Venda</span>
                                  <span>• Serviços (separados por vírgula)</span>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex justify-end gap-3">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setIsImportDialogOpen(false);
                              setImportFile(null);
                              setImportData([]);
                            }}
                          >
                            Cancelar
                          </Button>
                          <Button
                            type="button"
                            onClick={handleImportSales}
                            disabled={!importData.length || isProcessingImport}
                          >
                            {isProcessingImport ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Importando...
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4 mr-2" />
                                Importar {importData.length} vendas
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </>
              )}
              
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-primary hover:bg-primary/90 shadow-v4" size="lg">
                    <Plus className="h-5 w-5 mr-2" />
                    Registrar Venda
                  </Button>
                </DialogTrigger>
                
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Registrar Nova Venda</DialogTitle>
                    <DialogDescription>
                      Preencha os dados da venda realizada
                    </DialogDescription>
                  </DialogHeader>
                  
                  <form onSubmit={handleCreateSale} className="space-y-6">
                    {/* Campo para vincular Lead */}
                    <div className="space-y-2">
                      <Label htmlFor="lead_select">Vincular a um Lead (opcional)</Label>
                      <Combobox
                        options={leadOptions}
                        value={selectedLeadId || ''}
                        onValueChange={(value) => handleLeadSelect(value || null)}
                        placeholder="Buscar lead..."
                        emptyText="Nenhum lead encontrado"
                        allowCustom={false}
                      />
                      {selectedLeadId && (
                        <p className="text-sm text-muted-foreground">
                          Lead selecionado - os campos abaixo foram preenchidos automaticamente
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       <div className="space-y-2 relative">
                         <Label htmlFor="client_search">Nome do Cliente *</Label>
                         <div className="space-y-2 relative">
                          <div className="relative">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="client_search"
                              placeholder="Buscar cliente existente ou digitar novo nome..."
                              value={selectedClient ? selectedClient.name : (searchTerm || newSale.client_name)}
                              onChange={(e) => {
                                setSearchTerm(e.target.value);
                                setSelectedClient(null);
                                setNewSale(prev => ({ ...prev, client_name: e.target.value }));
                              }}
                              className="pl-10"
                            />
                          </div>
                          
                           {searchTerm && !selectedClient && (
                             <Card className="absolute z-50 w-full max-h-60 overflow-y-auto mt-1 shadow-lg border bg-background">
                              <CardContent className="p-0">
                                {filteredClients.length > 0 && (
                                  <div>
                                    <div className="p-2 border-b">
                                      <p className="text-sm font-medium text-muted-foreground">Clientes existentes:</p>
                                    </div>
                                    {filteredClients.slice(0, 5).map((client) => (
                                      <div
                                        key={client.id}
                                        className="p-3 hover:bg-muted cursor-pointer border-b last:border-b-0"
                                        onClick={() => handleSelectClient(client)}
                                      >
                                        <div className="font-medium">{client.name}</div>
                                        <div className="text-sm text-muted-foreground">{client.type} - {client.status}</div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                                
                                <div className="p-3 border-t">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full"
                                    onClick={handleCreateNewClient}
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Criar novo cliente: "{searchTerm}"
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          )}
                          
                          {selectedClient && (
                            <Card className="p-3 bg-muted">
                              <div className="flex items-center justify-between">
                                <div>
                                  <div className="font-medium">{selectedClient.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {selectedClient.type} - {selectedClient.status}
                                  </div>
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedClient(null);
                                    setSearchTerm('');
                                    setNewSale(prev => ({ ...prev, client_name: '' }));
                                  }}
                                >
                                  Alterar
                                </Button>
                              </div>
                            </Card>
                          )}
                        </div>
                      </div>
                      
                      <div>
                        <Label htmlFor="cnpj">CNPJ *</Label>
                        <Input
                          id="cnpj"
                          value={newSale.cnpj}
                          onChange={(e) => setNewSale(prev => ({ ...prev, cnpj: e.target.value }))}
                          required
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="stakeholder_name">Nome do Stakeholder *</Label>
                        <Input
                          id="stakeholder_name"
                          value={newSale.stakeholder_name}
                          onChange={(e) => setNewSale(prev => ({ ...prev, stakeholder_name: e.target.value }))}
                          required
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="lead_origin">Origem do Lead *</Label>
                        <Select value={newSale.lead_origin} onValueChange={(value: SaleLeadOrigin) => setNewSale(prev => ({ ...prev, lead_origin: value }))}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {leadOrigins.map(origin => (
                              <SelectItem key={origin} value={origin}>{origin}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="sale_type">Tipo de Venda *</Label>
                        <Select value={newSale.sale_type} onValueChange={(value: SaleType) => setNewSale(prev => ({ ...prev, sale_type: value }))}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {saleTypes.map(type => (
                              <SelectItem key={type} value={type}>{type}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {newSale.sale_type === 'Executar' && (
                        <div>
                          <Label htmlFor="duracao_contrato">Duração do Contrato *</Label>
                          <Select 
                            value={newSale.duracao_contrato || ''} 
                            onValueChange={(value) => setNewSale(prev => ({ ...prev, duracao_contrato: value }))}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Selecione a duração" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="mensal">Mensal</SelectItem>
                              <SelectItem value="semestral">Semestral</SelectItem>
                              <SelectItem value="anual">Anual</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      
                      <div>
                        <Label htmlFor="escopo_value">Valor do Escopo (R$) *</Label>
                        <Input
                          id="escopo_value"
                          type="number"
                          step="0.01"
                          value={newSale.escopo_value}
                          onChange={(e) => setNewSale(prev => ({ ...prev, escopo_value: parseFloat(e.target.value) || 0 }))}
                          required
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="fee_value">Valor do Fee (R$) *</Label>
                        <Input
                          id="fee_value"
                          type="number"
                          step="0.01"
                          value={newSale.fee_value}
                          onChange={(e) => setNewSale(prev => ({ ...prev, fee_value: parseFloat(e.target.value) || 0 }))}
                          required
                        />
                      </div>
                      
                      <div>
                        <Label htmlFor="closer_id">Closer</Label>
                        <Select value={newSale.closer_id || 'none'} onValueChange={(value) => setNewSale(prev => ({ ...prev, closer_id: value === 'none' ? null : value }))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o closer" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {users.map(user => (
                              <SelectItem key={user.id} value={user.user_id}>{user.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="sdr_id">SDR</Label>
                        <Select value={newSale.sdr_id || 'none'} onValueChange={(value) => setNewSale(prev => ({ ...prev, sdr_id: value === 'none' ? null : value }))}>
                          <SelectTrigger>
                            <SelectValue placeholder="Selecione o SDR" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">Nenhum</SelectItem>
                            {users.map(user => (
                              <SelectItem key={user.id} value={user.user_id}>{user.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label htmlFor="sale_date">Data da Venda *</Label>
                        <Input
                          id="sale_date"
                          type="date"
                          value={newSale.sale_date}
                          onChange={(e) => setNewSale(prev => ({ ...prev, sale_date: e.target.value }))}
                          required
                        />
                      </div>
                      
                      <div>
                        <Label>Valor Total (R$)</Label>
                        <Input
                          value={new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(newSale.escopo_value + newSale.fee_value)}
                          disabled
                          className="font-bold"
                        />
                      </div>
                    </div>
                    
                    <div>
                      <Label>Serviços Contratados *</Label>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2">
                        {serviceTypes.map(service => (
                          <div key={service} className="flex items-center space-x-2">
                            <Checkbox
                              id={service}
                              checked={newSale.contracted_services.includes(service)}
                              onCheckedChange={(checked) => handleServiceToggle(service, !!checked)}
                            />
                            <Label htmlFor={service} className="text-sm font-normal">
                              {service}
                            </Label>
                          </div>
                        ))}
                      </div>
                    </div>
                    
                    <div className="flex justify-end gap-3">
                      <Button type="button" variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit" disabled={createSaleMutation.isPending}>
                        {createSaleMutation.isPending ? (
                          <>
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Salvando...
                          </>
                        ) : (
                          'Registrar Venda'
                        )}
                      </Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total Vendas</p>
                    <p className="text-2xl font-bold text-foreground">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <DollarSign className="h-4 w-4 text-green-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Valor Total</p>
                    <p className="text-2xl font-bold text-green-500">
                      {new Intl.NumberFormat('pt-BR', { 
                        style: 'currency', 
                        currency: 'BRL',
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      }).format(stats.totalValue)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <Users className="h-4 w-4 text-blue-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Valor Médio</p>
                    <p className="text-2xl font-bold text-blue-500">
                      {new Intl.NumberFormat('pt-BR', { 
                        style: 'currency', 
                        currency: 'BRL',
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0
                      }).format(stats.avgValue)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2">
                  <CalendarIcon className="h-4 w-4 text-orange-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Este Mês</p>
                    <p className="text-2xl font-bold text-orange-500">{stats.thisMonth}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
      </header>

      {/* Main Content */}
      <main className="py-8 space-y-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="lista" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Lista
            </TabsTrigger>
            <TabsTrigger value="graficos" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Gráficos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lista" className="space-y-8">
            {/* Filtros */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filtros
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-7 gap-4">
                  <div>
                    <Label htmlFor="filter_start_date">Data Inicial</Label>
                    <Input
                      id="filter_start_date"
                      type="date"
                      value={dateFilters.startDate}
                      onChange={(e) => setDateFilters(prev => ({ ...prev, startDate: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="filter_end_date">Data Final</Label>
                    <Input
                      id="filter_end_date"
                      type="date"
                      value={dateFilters.endDate}
                      onChange={(e) => setDateFilters(prev => ({ ...prev, endDate: e.target.value }))}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="filter_closer">Closer</Label>
                    <Combobox
                      options={[
                        { value: 'all', label: 'Todos os closers' },
                        ...users.map(user => ({ value: user.user_id, label: user.name || 'Sem nome' }))
                      ]}
                      value={filters.closer_id || 'all'}
                      onValueChange={(value) => setFilters(prev => ({ ...prev, closer_id: value === 'all' ? undefined : value }))}
                      placeholder="Buscar closer..."
                      emptyText="Nenhum closer encontrado"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="filter_sdr">SDR</Label>
                    <Combobox
                      options={[
                        { value: 'all', label: 'Todos os SDRs' },
                        ...users.map(user => ({ value: user.user_id, label: user.name || 'Sem nome' }))
                      ]}
                      value={filters.sdr_id || 'all'}
                      onValueChange={(value) => setFilters(prev => ({ ...prev, sdr_id: value === 'all' ? undefined : value }))}
                      placeholder="Buscar SDR..."
                      emptyText="Nenhum SDR encontrado"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="filter_client">Cliente</Label>
                    <Combobox
                      options={[
                        { value: 'all', label: 'Todos os clientes' },
                        ...clients.map(client => ({ value: client.name, label: client.name }))
                      ]}
                      value={clientNameInput || 'all'}
                      onValueChange={(value) => setClientNameInput(value === 'all' ? '' : value)}
                      placeholder="Buscar cliente..."
                      emptyText="Nenhum cliente encontrado"
                      allowCustom={false}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="filter_sale_type">Tipo de Venda</Label>
                    <Select value={saleTypeFilter} onValueChange={setSaleTypeFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Todos os tipos" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos os tipos</SelectItem>
                        {saleTypes.map(type => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="filter_lead_origin">Origem</Label>
                    <Select value={leadOriginFilter} onValueChange={setLeadOriginFilter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Todas as origens" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todas as origens</SelectItem>
                        {leadOrigins.map(origin => (
                          <SelectItem key={origin} value={origin}>{origin}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Lista de Vendas */}
            <Card>
              <CardHeader>
                <CardTitle>Vendas Realizadas</CardTitle>
              </CardHeader>
              <CardContent>
                {filteredSales.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">Nenhuma venda encontrada</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Cliente</TableHead>
                          <TableHead>Stakeholder</TableHead>
                          <TableHead>Tipo de Venda</TableHead>
                          <TableHead>Origem</TableHead>
                          <TableHead>Valor Escopo</TableHead>
                          <TableHead>Valor Fee</TableHead>
                          <TableHead>Valor Total</TableHead>
                          <TableHead>Valor Contrato Total</TableHead>
                          <TableHead>Closer</TableHead>
                          <TableHead>SDR</TableHead>
                          <TableHead>Data</TableHead>
                          <TableHead>Serviços</TableHead>
                          <TableHead className="text-right">Ações</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredSales.map((sale) => (
                          <TableRow key={sale.id}>
                            <TableCell className="font-medium">{sale.client_name}</TableCell>
                            <TableCell>{sale.stakeholder_name}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{sale.sale_type}</Badge>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{sale.lead_origin}</Badge>
                            </TableCell>
                            <TableCell>
                              {new Intl.NumberFormat('pt-BR', { 
                                style: 'currency', 
                                currency: 'BRL' 
                              }).format(sale.escopo_value)}
                            </TableCell>
                            <TableCell>
                              {new Intl.NumberFormat('pt-BR', { 
                                style: 'currency', 
                                currency: 'BRL' 
                              }).format(sale.fee_value)}
                            </TableCell>
                            <TableCell className="font-semibold">
                              {new Intl.NumberFormat('pt-BR', { 
                                style: 'currency', 
                                currency: 'BRL' 
                              }).format(sale.total_value)}
                            </TableCell>
                            <TableCell className="font-semibold">
                              {(() => {
                                const duracao = (sale as any).duracao_contrato;
                                const multiplicador = duracao === 'semestral' ? 6 : duracao === 'anual' ? 12 : 1;
                                const contratoTotal = sale.escopo_value + (sale.fee_value * multiplicador);
                                return new Intl.NumberFormat('pt-BR', { 
                                  style: 'currency', 
                                  currency: 'BRL' 
                                }).format(contratoTotal);
                              })()}
                            </TableCell>
                            <TableCell>{sale.closer_name || '-'}</TableCell>
                            <TableCell>{sale.sdr_name || '-'}</TableCell>
                            <TableCell>
                              {format(new Date(sale.sale_date + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap gap-1">
                                {sale.contracted_services.map((service, index) => (
                                  <Badge key={index} variant="outline" className="text-xs">
                                    {service}
                                  </Badge>
                                ))}
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-end gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditSale(sale)}
                                >
                                  <Pencil className="h-4 w-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteSale(sale.id)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="graficos" className="space-y-6">
            <SalesFilters
              filters={filters}
              onFiltersChange={setFilters}
              saleTypeFilter={saleTypeFilter}
              onSaleTypeChange={setSaleTypeFilter}
              leadOriginFilter={leadOriginFilter}
              onLeadOriginChange={setLeadOriginFilter}
              serviceFilter={serviceFilter}
              onServiceChange={setServiceFilter}
              closerFilter={closerFilter}
              onCloserChange={setCloserFilter}
              sdrFilter={sdrFilter}
              onSdrChange={setSdrFilter}
              clientNameInput={clientNameInput}
              onClientNameChange={setClientNameInput}
              dateFilters={dateFilters}
              onDateFiltersChange={setDateFilters}
              users={users}
              clients={clients}
            />
            <SalesCharts sales={filteredSales} />
          </TabsContent>
        </Tabs>
      </main>

      {/* Modal para vendas a partir de leads */}
      <SaleFromLeadModal
        open={isLeadSaleModalOpen}
        onClose={() => setIsLeadSaleModalOpen(false)}
        onSuccess={handleLeadSaleSubmit}
      />

      {/* Modal de Edição */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Venda</DialogTitle>
            <DialogDescription>
              Atualize os dados da venda
            </DialogDescription>
          </DialogHeader>
          
          {editingSale && (
            <form onSubmit={handleUpdateSale} className="space-y-6">
              {/* Vinculação de Lead e Cliente */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg border">
                <div>
                  <Label htmlFor="edit_lead_id">Lead Vinculado</Label>
                  <Select 
                    value={editingSale.lead_id || 'none'} 
                    onValueChange={(value) => setEditingSale(prev => ({ ...prev, lead_id: value === 'none' ? null : value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um lead" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {leads.map(lead => (
                        <SelectItem key={lead.id} value={lead.id}>
                          {lead.empresa} - {lead.nome || 'Sem nome'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="edit_client_id">Cliente Vinculado</Label>
                  <Select 
                    value={editingSale.client_id || 'none'} 
                    onValueChange={(value) => setEditingSale(prev => ({ ...prev, client_id: value === 'none' ? null : value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Nenhum</SelectItem>
                      {clients.map(client => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="edit_client_name">Cliente *</Label>
                  <Input
                    id="edit_client_name"
                    value={editingSale.client_name}
                    onChange={(e) => setEditingSale(prev => ({ ...prev, client_name: e.target.value }))}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="edit_cnpj">CNPJ</Label>
                  <Input
                    id="edit_cnpj"
                    value={editingSale.cnpj}
                    onChange={(e) => setEditingSale(prev => ({ ...prev, cnpj: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="edit_stakeholder">Stakeholder</Label>
                  <Input
                    id="edit_stakeholder"
                    value={editingSale.stakeholder_name}
                    onChange={(e) => setEditingSale(prev => ({ ...prev, stakeholder_name: e.target.value }))}
                  />
                </div>
                
                <div>
                  <Label htmlFor="edit_lead_origin">Origem do Lead *</Label>
                  <Select value={editingSale.lead_origin} onValueChange={(value) => setEditingSale(prev => ({ ...prev, lead_origin: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {leadOrigins.map(origin => (
                        <SelectItem key={origin} value={origin}>{origin}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="edit_sale_type">Tipo de Venda *</Label>
                  <Select value={editingSale.sale_type} onValueChange={(value) => setEditingSale(prev => ({ ...prev, sale_type: value }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {saleTypes.map(type => (
                        <SelectItem key={type} value={type}>{type}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {editingSale.sale_type === 'Executar' && (
                  <div>
                    <Label htmlFor="edit_duracao_contrato">Duração do Contrato *</Label>
                    <Select 
                      value={(editingSale as any).duracao_contrato || ''} 
                      onValueChange={(value) => setEditingSale(prev => ({ ...prev, duracao_contrato: value }))}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione a duração" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mensal">Mensal</SelectItem>
                        <SelectItem value="semestral">Semestral</SelectItem>
                        <SelectItem value="anual">Anual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
                
                <div>
                  <Label htmlFor="edit_sale_date">Data da Venda *</Label>
                  <Input
                    id="edit_sale_date"
                    type="date"
                    value={editingSale.sale_date}
                    onChange={(e) => setEditingSale(prev => ({ ...prev, sale_date: e.target.value }))}
                    required
                  />
                </div>
                
                <div>
                  <Label htmlFor="edit_escopo_value">Valor Escopo (R$) *</Label>
                  <Input
                    id="edit_escopo_value"
                    type="number"
                    step="0.01"
                    value={editingSale.escopo_value}
                    onChange={(e) => setEditingSale(prev => ({ ...prev, escopo_value: parseFloat(e.target.value) || 0 }))}
                    required
                  />
                </div>
                
              <div>
                <Label htmlFor="edit_fee_value">Valor Fee (R$) *</Label>
                <Input
                  id="edit_fee_value"
                  type="number"
                  step="0.01"
                  value={editingSale.fee_value}
                  onChange={(e) => setEditingSale(prev => ({ ...prev, fee_value: parseFloat(e.target.value) || 0 }))}
                  required
                />
              </div>

              <div>
                <Label htmlFor="edit_closer">Closer</Label>
                <Select value={editingSale.closer_id || 'none'} onValueChange={(value) => setEditingSale(prev => ({ ...prev, closer_id: value === 'none' ? null : value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um closer" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.user_id}>{user.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="edit_sdr">SDR</Label>
                <Select value={editingSale.sdr_id || 'none'} onValueChange={(value) => setEditingSale(prev => ({ ...prev, sdr_id: value === 'none' ? null : value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione um SDR" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {users.map(user => (
                      <SelectItem key={user.id} value={user.user_id}>{user.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {editingSale.lead_id && (
              <Button 
                type="button" 
                variant="outline" 
                onClick={handleSyncFromLead}
                className="w-full"
              >
                Sincronizar Closer/SDR do Lead
              </Button>
            )}
              
              <div>
                <Label>Serviços Contratados *</Label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-2">
                  {serviceTypes.map((service) => (
                    <div key={service} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-service-${service}`}
                        checked={editingSale.contracted_services.includes(service)}
                        onCheckedChange={(checked) => {
                          setEditingSale(prev => ({
                            ...prev,
                            contracted_services: checked
                              ? [...prev.contracted_services, service]
                              : prev.contracted_services.filter(s => s !== service)
                          }));
                        }}
                      />
                      <label
                        htmlFor={`edit-service-${service}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                      >
                        {service}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingSale(null);
                    setIsEditDialogOpen(false);
                  }}
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={updateSaleMutation.isPending}>
                  {updateSaleMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Atualizando...
                    </>
                  ) : (
                    'Atualizar Venda'
                  )}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}