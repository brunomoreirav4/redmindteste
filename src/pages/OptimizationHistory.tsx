import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useOptimizationSubmissions } from '@/hooks/useOptimizations';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Filter, X, Eye, Download, TrendingUp, Activity, BarChart3, Clock } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { OptimizationSubmission } from '@/types/optimization';
import { toast } from 'sonner';

export default function OptimizationHistory() {
  const { data: clients } = useClients();
  const { data: users } = useUsers();

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    clientId: '',
    platform: '',
    responsibleUserId: '',
    approvalStatus: '',
    approverId: '',
  });

  const { data: submissions, isLoading } = useOptimizationSubmissions(filters);
  
  const [selectedSubmission, setSelectedSubmission] = useState<OptimizationSubmission | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      clientId: '',
      platform: '',
      responsibleUserId: '',
      approvalStatus: '',
      approverId: '',
    });
  };

  const getClientName = (submission: any) => {
    return submission.client?.name || clients?.find(c => c.id === submission.client_id)?.name || 'N/A';
  };

  const getUserName = (submission: any, field: 'responsible' | 'approver') => {
    if (field === 'responsible') {
      return submission.responsible_user?.name || users?.find(u => u.user_id === submission.responsible_user_id)?.name || 'N/A';
    } else {
      if (!submission.approver_id) return '-';
      return submission.approver_user?.name || users?.find(u => u.user_id === submission.approver_id)?.name || 'N/A';
    }
  };

  const translateAnswerKey = (key: string) => {
    const k = key.toLowerCase();
    if (k.startsWith('question')) return 'Pergunta';
    const dict: Record<string, string> = {
      'keywords_added': 'Palavras-chave adicionadas',
      'keywords': 'Palavras-chave',
      'campaign': 'Campanha',
      'ad_group': 'Grupo de anúncios',
      'adgroup': 'Grupo de anúncios',
      'adset': 'Conjunto de anúncios',
      'budget': 'Orçamento',
      'url': 'URL',
      'note': 'Observação',
      'reason': 'Motivo',
    };
    if (dict[k]) return dict[k];
    const cleaned = k.replace(/[-_]/g, ' ').trim();
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  };

  const viewDetails = (submission: OptimizationSubmission) => {
    setSelectedSubmission(submission);
    setShowDetails(true);
  };
  const stats = useMemo(() => {
    if (!submissions) return { total: 0, meta: 0, google: 0, pending: 0 };
    
    return {
      total: submissions.length,
      meta: submissions.filter(s => s.platform === 'Meta').length,
      google: submissions.filter(s => s.platform === 'Google').length,
      pending: submissions.filter(s => s.approval_status === 'Pendente').length,
    };
  }, [submissions]);

  // Export to CSV
  const exportToCSV = () => {
    if (!submissions || submissions.length === 0) {
      toast.error('Nenhum dado para exportar');
      return;
    }

    const headers = ['Data', 'Cliente', 'Plataforma', 'Responsável', 'Status', 'Validado Por'];
    const csvData = submissions.map(s => [
      format(new Date(s.submission_date), "dd/MM/yyyy HH:mm", { locale: ptBR }),
      getClientName(s),
      `${s.platform} Ads`,
      getUserName(s, 'responsible'),
      s.approval_status,
      getUserName(s, 'approver'),
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `otimizacoes_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('Arquivo CSV exportado com sucesso!');
  };

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div>
        <h1 className="text-4xl font-bold mb-2">Histórico de Otimizações</h1>
        <p className="text-muted-foreground">
          Visualize e filtre todas as otimizações registradas
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Otimizações</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Todas as plataformas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Meta Ads</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.meta}</div>
            <p className="text-xs text-muted-foreground">
              {stats.total > 0 ? `${Math.round((stats.meta / stats.total) * 100)}% do total` : '0% do total'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Google Ads</CardTitle>
            <BarChart3 className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.google}</div>
            <p className="text-xs text-muted-foreground">
              {stats.total > 0 ? `${Math.round((stats.google / stats.total) * 100)}% do total` : '0% do total'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Aprovações Pendentes</CardTitle>
            <Clock className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.pending}</div>
            <p className="text-xs text-muted-foreground">
              Aguardando revisão
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <div>
              <Label htmlFor="startDate">Data Inicial</Label>
              <Input
                id="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="endDate">Data Final</Label>
              <Input
                id="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="client">Cliente</Label>
              <Select value={filters.clientId || 'all'} onValueChange={(val) => handleFilterChange('clientId', val === 'all' ? '' : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos os clientes" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os clientes</SelectItem>
                  {clients?.map(client => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="platform">Plataforma</Label>
              <Select value={filters.platform || 'all'} onValueChange={(val) => handleFilterChange('platform', val === 'all' ? '' : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Todas as plataformas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas as plataformas</SelectItem>
                  <SelectItem value="Meta">Meta Ads</SelectItem>
                  <SelectItem value="Google">Google Ads</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="responsible">Responsável</Label>
              <Select value={filters.responsibleUserId || 'all'} onValueChange={(val) => handleFilterChange('responsibleUserId', val === 'all' ? '' : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos os responsáveis" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os responsáveis</SelectItem>
                  {users?.map(user => (
                    <SelectItem key={user.id} value={user.user_id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="approvalStatus">Status da Validação</Label>
              <Select value={filters.approvalStatus || 'all'} onValueChange={(val) => handleFilterChange('approvalStatus', val === 'all' ? '' : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos os status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os status</SelectItem>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Aprovado">Aprovado</SelectItem>
                  <SelectItem value="Reprovado">Reprovado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4 mt-4">
            <div>
              <Label htmlFor="approver">Aprovador</Label>
              <Select value={filters.approverId || 'all'} onValueChange={(val) => handleFilterChange('approverId', val === 'all' ? '' : val)}>
                <SelectTrigger>
                  <SelectValue placeholder="Todos os aprovadores" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos os aprovadores</SelectItem>
                  {users?.map(user => (
                    <SelectItem key={user.id} value={user.user_id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 flex gap-2">
            <Button variant="outline" onClick={clearFilters} size="sm">
              <X className="w-4 h-4 mr-2" />
              Limpar Filtros
            </Button>
            <Button variant="default" onClick={exportToCSV} size="sm">
              <Download className="w-4 h-4 mr-2" />
              Exportar CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Results Table */}
      <Card>
        <CardHeader>
          <CardTitle>Resultados ({submissions?.length || 0})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <p className="text-center py-8 text-muted-foreground">Carregando...</p>
          ) : submissions && submissions.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Plataforma</TableHead>
                    <TableHead>Responsável</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Validado Por</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.map(submission => (
                    <TableRow key={submission.id}>
                      <TableCell>
                        {format(new Date(submission.submission_date), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>{getClientName(submission)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          submission.platform === 'Meta' 
                            ? 'bg-blue-100 text-blue-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {submission.platform} Ads
                        </span>
                      </TableCell>
                      <TableCell>{getUserName(submission, 'responsible')}</TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            submission.approval_status === 'Aprovado' ? 'default' :
                            submission.approval_status === 'Reprovado' ? 'destructive' : 
                            'secondary'
                          }
                        >
                          {submission.approval_status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {(submission.approval_status === 'Aprovado' || submission.approval_status === 'Reprovado') 
                          ? getUserName(submission, 'approver')
                          : '-'
                        }
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => viewDetails(submission)}
                        >
                          <Eye className="w-4 h-4 mr-2" />
                          Ver Detalhes
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <p className="text-center py-8 text-muted-foreground">
              Nenhuma otimização encontrada com os filtros aplicados.
            </p>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes da Otimização</DialogTitle>
          </DialogHeader>
          {selectedSubmission && (
            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-muted-foreground">Cliente</Label>
                  <p className="font-medium">{getClientName(selectedSubmission)}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Plataforma</Label>
                  <p className="font-medium">{selectedSubmission.platform} Ads</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Responsável</Label>
                  <p className="font-medium">{getUserName(selectedSubmission, 'responsible')}</p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Data</Label>
                  <p className="font-medium">
                    {format(new Date(selectedSubmission.submission_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                  </p>
                </div>
                <div>
                  <Label className="text-muted-foreground">Status de Aprovação</Label>
                  <Badge 
                    variant={
                      selectedSubmission.approval_status === 'Aprovado' ? 'default' :
                      selectedSubmission.approval_status === 'Reprovado' ? 'destructive' : 
                      'secondary'
                    }
                  >
                    {selectedSubmission.approval_status}
                  </Badge>
                </div>
                {(selectedSubmission.approval_status === 'Aprovado' || selectedSubmission.approval_status === 'Reprovado') && (
                  <div>
                    <Label className="text-muted-foreground">Validado Por</Label>
                    <p className="font-medium">{getUserName(selectedSubmission, 'approver')}</p>
                  </div>
                )}
                {selectedSubmission.approved_at && (
                  <div>
                    <Label className="text-muted-foreground">Data da Validação</Label>
                    <p className="font-medium">
                      {format(new Date(selectedSubmission.approved_at), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                )}
                {selectedSubmission.rejection_reason && (
                  <div className="col-span-2">
                    <Label className="text-muted-foreground">Motivo da Reprovação</Label>
                    <p className="font-medium text-destructive">{selectedSubmission.rejection_reason}</p>
                  </div>
                )}
              </div>

              <div className="border-t pt-4">
                <h3 className="font-semibold mb-4">Detalhes da Otimização</h3>
                <div className="space-y-3">
                  {/* Display in specific order: campaign, adset, ad, type, description */}
                  {selectedSubmission.optimization_data.campaign_name && (
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                        Campanha
                      </Label>
                      <p className="font-medium mt-1">
                        {selectedSubmission.optimization_data.campaign_name}
                      </p>
                    </div>
                  )}
                  {selectedSubmission.optimization_data.adset_name && (
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                        {selectedSubmission.platform === 'Meta' ? 'Conjunto de Anúncios' : 'Grupo de Anúncios'}
                      </Label>
                      <p className="font-medium mt-1">
                        {selectedSubmission.optimization_data.adset_name}
                      </p>
                    </div>
                  )}
                  {selectedSubmission.optimization_data.ad_name && (
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                        Anúncio
                      </Label>
                      <p className="font-medium mt-1">
                        {selectedSubmission.optimization_data.ad_name}
                      </p>
                    </div>
                  )}
                  {selectedSubmission.optimization_data.optimization_type && (
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                        Tipo de Otimização
                      </Label>
                      <p className="font-medium mt-1">
                        {selectedSubmission.optimization_data.optimization_type}
                      </p>
                    </div>
                  )}
                  {selectedSubmission.optimization_data.description && (
                    <div className="bg-muted/50 p-3 rounded-lg">
                      <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                        Descrição da Otimização
                      </Label>
                      <p className="font-medium mt-1">
                        {selectedSubmission.optimization_data.description}
                      </p>
                    </div>
                  )}
                  
                  {/* Display any other fields that might exist */}
                  {Object.entries(selectedSubmission.optimization_data)
                    .filter(([key]) => !['campaign_name', 'adset_name', 'ad_name', 'optimization_type', 'description'].includes(key))
                    .map(([key, value]) => (
                      <div key={key} className="bg-muted/50 p-3 rounded-lg">
                        <Label className="text-muted-foreground text-xs uppercase tracking-wide">
                          {translateAnswerKey(key)}
                        </Label>
                        <p className="font-medium mt-1">
                          {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                        </p>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
