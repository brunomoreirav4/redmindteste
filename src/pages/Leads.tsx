import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlusCircle, Pencil, Trash2, TrendingUp, Upload, Eye } from "lucide-react";
import { useLeads } from "@/hooks/useLeads";
import { useCreateSale } from "@/hooks/useSales";
import { useToast } from "@/hooks/use-toast";
import { LeadModal } from "@/components/LeadModal";
import { LeadFilters } from "@/components/LeadFilters";
import { SaleFromLeadModal } from "@/components/SaleFromLeadModal";
import { LeadImportModal } from "@/components/LeadImportModal";
import { LeadMetrics } from "@/components/LeadMetrics";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Leads() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { leads, loading, totalCount, deleteLead, refetch } = useLeads();
  const createSaleMutation = useCreateSale();
  
  const [activeTab, setActiveTab] = useState("lista");
  const [showModal, setShowModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<any>(null);
  const [leadToDelete, setLeadToDelete] = useState<string | null>(null);
  const [showSaleModal, setShowSaleModal] = useState(false);
  const [leadIdForSale, setLeadIdForSale] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  
  // Filtros
  const [filters, setFilters] = useState({
    origem: [] as string[],
    empresa: "",
    nome: "",
    status: [] as string[],
    dataInicio: "",
    dataFim: "",
    sdr: "",
    bdr: "",
    closer: "",
    responsavelCompra: "",
  });

  // Aplicar filtros
  const filteredLeads = leads.filter((lead) => {
    if (filters.origem.length > 0 && !filters.origem.includes(lead.origin)) return false;
    if (filters.empresa) {
      const matchesEmpresa = lead.empresa && lead.empresa.toLowerCase().includes(filters.empresa.toLowerCase());
      if (!matchesEmpresa) return false;
    }
    if (filters.nome) {
      const matchesNome = lead.nome && lead.nome.toLowerCase().includes(filters.nome.toLowerCase());
      if (!matchesNome) return false;
    }
    if (filters.status.length > 0 && !filters.status.includes(lead.status)) return false;
    if (filters.sdr) {
      const matchesSdr = lead.sdr && lead.sdr.toLowerCase().includes(filters.sdr.toLowerCase());
      if (!matchesSdr) return false;
    }
    if (filters.bdr) {
      const matchesBdr = lead.bdr && lead.bdr.toLowerCase().includes(filters.bdr.toLowerCase());
      if (!matchesBdr) return false;
    }
    if (filters.closer) {
      const matchesCloser = lead.closer && lead.closer.toLowerCase().includes(filters.closer.toLowerCase());
      if (!matchesCloser) return false;
    }
    if (filters.responsavelCompra) {
      const matchesResp = lead.responsavel_compra && lead.responsavel_compra.toLowerCase().includes(filters.responsavelCompra.toLowerCase());
      if (!matchesResp) return false;
    }
    if (filters.dataInicio || filters.dataFim) {
      const leadDate = lead.data_compra || lead.created_at;
      if (!leadDate) return false;
      const datePart = leadDate.split('T')[0];
      if (filters.dataInicio && datePart < filters.dataInicio) return false;
      if (filters.dataFim && datePart > filters.dataFim) return false;
    }
    return true;
  });

  const handleEdit = (lead: any) => {
    setSelectedLead(lead);
    setShowModal(true);
  };

  const handleLeadWon = (leadId: string) => {
    setLeadIdForSale(leadId);
    setShowSaleModal(true);
  };

  const handleSaleSuccess = async (saleData: any) => {
    await createSaleMutation.mutateAsync(saleData);
    setShowSaleModal(false);
    setLeadIdForSale(null);
  };

  const handleDelete = async () => {
    if (!leadToDelete) return;
    try {
      await deleteLead(leadToDelete);
      toast({
        title: "Lead excluído",
        description: "O lead foi excluído com sucesso.",
      });
    } catch (error) {
      toast({
        title: "Erro ao excluir",
        description: "Não foi possível excluir o lead.",
        variant: "destructive",
      });
    } finally {
      setLeadToDelete(null);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "N/A";
    const datePart = date.split('T')[0];
    const [year, month, day] = datePart.split('-');
    return `${day}/${month}/${year}`;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      "Ganho": "bg-green-600",
      "Lead Perdido": "bg-red-600",
      "Lead Perdido - SDR": "bg-red-500",
      "Lead Perdido - SDR - Sem Contato": "bg-red-400",
      "Proposta Enviada": "bg-blue-600",
      "Reunião Agendada": "bg-purple-600",
      "Tentativa de Contato": "bg-yellow-600",
      "NoShow": "bg-orange-600",
      "Conexão": "bg-cyan-600",
    };
    return colors[status] || "bg-gray-600";
  };

  const getOriginLabel = (origin: string) => {
    const labels: Record<string, string> = {
      "organico": "Broker",
      "broker": "Broker",
      "indicacao": "Indicação",
      "anuncio": "Anúncio",
      "Broker": "Broker",
      "Recomendação": "Recomendação",
      "Indicação": "Indicação",
      "Outbound": "Outbound",
      "Eventos": "Eventos"
    };
    return labels[origin] || origin;
  };

  const totalLeads = totalCount || filteredLeads.length;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Gestão Comercial</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Leads</h1>
          <p className="text-sm text-muted-foreground/60 font-normal">
            Gerencie e registre todos os leads
          </p>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={() => setShowImportModal(true)}
            variant="outline"
            className="flex items-center gap-2 rounded-xl"
          >
            <Upload className="h-4 w-4" />
            Importar Planilha
          </Button>
          <Button 
            onClick={() => {
              setSelectedLead(null);
              setShowModal(true);
            }}
            className="flex items-center gap-2 rounded-xl"
          >
            <PlusCircle className="h-4 w-4" />
            Novo Lead
          </Button>
        </div>
      </div>

      {/* Tabs - iOS Segmented Control */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="inline-flex h-10 items-center justify-center rounded-[0.875rem] bg-muted/50 p-1 text-muted-foreground gap-0.5 w-auto">
          <TabsTrigger value="lista" className="rounded-[0.625rem] px-5 py-1.5 text-[13px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:text-foreground transition-all duration-300">Lista</TabsTrigger>
          <TabsTrigger value="metricas" className="rounded-[0.625rem] px-5 py-1.5 text-[13px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:text-foreground transition-all duration-300">Métricas</TabsTrigger>
        </TabsList>

        <TabsContent value="lista" className="space-y-6 mt-8">
          {/* Métrica inline - sem card wrapper pesado */}
          <div className="flex items-center gap-6">
            <div className="bg-card rounded-2xl px-6 py-4 shadow-[var(--shadow-card)]">
              <p className="text-[10px] font-medium text-muted-foreground/50 uppercase tracking-[0.06em] mb-1">Número de Leads</p>
              <p className="text-[1.75rem] font-extrabold tracking-[-0.04em] leading-none text-foreground">{totalLeads}</p>
            </div>
          </div>

          {/* Filtros */}
          <LeadFilters filters={filters} onFiltersChange={setFilters} leads={leads} />

          {/* Tabela de Leads */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-lg font-semibold tracking-[-0.01em]">Lista de Leads</CardTitle>
              <CardDescription>
                {filteredLeads.length} lead{filteredLeads.length !== 1 ? 's' : ''} encontrado{filteredLeads.length !== 1 ? 's' : ''}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-12">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                  <p className="mt-4 text-sm text-muted-foreground/60">Carregando leads...</p>
                </div>
              ) : filteredLeads.length > 0 ? (
                <div className="rounded-xl overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border/50 hover:bg-transparent">
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Origem</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Empresa</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Nome</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Status</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Data Cadastro</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Valor Lead</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">SDR/BDR</TableHead>
                        <TableHead className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredLeads.map((lead) => (
                        <TableRow key={lead.id} className="border-b border-border/30 hover:bg-muted/30 transition-colors duration-200">
                          <TableCell>
                            <Badge variant="outline" className="text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap rounded-lg border-border/40">{getOriginLabel(lead.origin)}</Badge>
                          </TableCell>
                          <TableCell className="font-medium text-sm">{lead.empresa}</TableCell>
                          <TableCell className="text-sm text-muted-foreground/80">{lead.nome}</TableCell>
                          <TableCell>
                            <Badge className={`${getStatusColor(lead.status)} text-[11px] font-semibold tracking-[0.02em] whitespace-nowrap rounded-lg`}>
                              {lead.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground/70">{formatDate(lead.data_compra || lead.created_at)}</TableCell>
                          <TableCell className="text-sm text-muted-foreground/70">
                            {lead.origin === "Broker" && lead.valor_lead 
                              ? `R$ ${lead.valor_lead.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : "-"
                            }
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground/70">{lead.sdr || lead.bdr || "N/A"}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 rounded-lg hover:bg-muted/50"
                                onClick={() => navigate(`/leads/${lead.id}`)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 rounded-lg hover:bg-muted/50"
                                onClick={() => handleEdit(lead)}
                              >
                                <Pencil className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 rounded-lg hover:bg-muted/50"
                                onClick={() => setLeadToDelete(lead.id)}
                              >
                                <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <TrendingUp className="h-12 w-12 mx-auto text-muted-foreground/30 mb-4" />
                  <h3 className="text-base font-semibold mb-2">Nenhum lead encontrado</h3>
                  <p className="text-sm text-muted-foreground/60">
                    {filters.origem.length > 0 || filters.empresa || filters.status.length > 0 || filters.dataInicio || filters.dataFim || filters.nome || filters.sdr || filters.bdr || filters.closer || filters.responsavelCompra
                      ? "Tente ajustar os filtros ou limpar a busca"
                      : "Comece cadastrando seu primeiro lead"}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metricas" className="space-y-6 mt-8">
          <LeadMetrics leads={leads} />
        </TabsContent>
      </Tabs>

      {/* Modal de Criação/Edição */}
      <LeadModal
        open={showModal}
        onClose={() => {
          setShowModal(false);
          setSelectedLead(null);
        }}
        lead={selectedLead}
        onLeadWon={handleLeadWon}
        onSuccess={refetch}
      />

      {/* Modal de Venda quando Lead é Ganho */}
      <SaleFromLeadModal
        open={showSaleModal}
        onClose={() => {
          setShowSaleModal(false);
          setLeadIdForSale(null);
        }}
        onSuccess={handleSaleSuccess}
        preselectedLeadId={leadIdForSale}
      />

      {/* Modal de Importação de Planilha */}
      <LeadImportModal
        open={showImportModal}
        onOpenChange={setShowImportModal}
        onImportSuccess={() => window.location.reload()}
      />

      <AlertDialog open={!!leadToDelete} onOpenChange={() => setLeadToDelete(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar Exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este lead? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground rounded-xl">
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
