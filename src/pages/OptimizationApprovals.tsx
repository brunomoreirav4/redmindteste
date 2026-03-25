import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useOptimizationSubmissions, useApproveOptimization, useRejectOptimization } from '@/hooks/useOptimizations';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { CheckCircle, XCircle, Eye, Calendar, User, Building2, Filter, X } from 'lucide-react';
import { toast } from 'sonner';
import { OptimizationSubmission } from '@/types/optimization';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function OptimizationApprovals() {
  const { user } = useAuth();
  const { data: clients } = useClients();
  const { data: users } = useUsers();
  const approveOptimization = useApproveOptimization();
  const rejectOptimization = useRejectOptimization();

  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    clientId: '',
    platform: '',
    responsibleUserId: '',
    approverId: user?.id || '',
    approvalStatus: 'Pendente',
  });

  const { data: pendingApprovals, isLoading } = useOptimizationSubmissions(filters);

  const [selectedOptimization, setSelectedOptimization] = useState<OptimizationSubmission | null>(null);
  const [showReviewDialog, setShowReviewDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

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
      approverId: user?.id || '',
      approvalStatus: 'Pendente',
    });
  };

  const getClientName = (clientId: string) => {
    return clients?.find(c => c.id === clientId)?.name || 'Cliente não encontrado';
  };

  const getResponsibleName = (userId: string) => {
    return users?.find(u => u.user_id === userId)?.name || 'Usuário não encontrado';
  };

  const getApproverName = (userId?: string) => {
    if (!userId) return '-';
    return users?.find(u => u.user_id === userId)?.name || 'Usuário não encontrado';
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

  const handleReview = (optimization: OptimizationSubmission) => {
    setSelectedOptimization(optimization);
    setShowReviewDialog(true);
  };

  const handleApprove = async () => {
    if (!selectedOptimization) return;

    try {
      await approveOptimization.mutateAsync({ id: selectedOptimization.id });
      toast.success('Otimização aprovada com sucesso!');
      setShowReviewDialog(false);
      setSelectedOptimization(null);
    } catch (error) {
      toast.error('Erro ao aprovar otimização');
      console.error('Approval error:', error);
    }
  };

  const handleReject = async () => {
    if (!selectedOptimization || !rejectionReason.trim()) {
      toast.error('Por favor, informe o motivo da reprovação');
      return;
    }

    try {
      await rejectOptimization.mutateAsync({
        id: selectedOptimization.id,
        rejection_reason: rejectionReason,
      });
      toast.success('Otimização reprovada');
      setShowReviewDialog(false);
      setShowRejectDialog(false);
      setSelectedOptimization(null);
      setRejectionReason('');
    } catch (error) {
      toast.error('Erro ao reprovar otimização');
      console.error('Rejection error:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="container mx-auto py-8">
        <p>Carregando aprovações pendentes...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div>
        <h1 className="text-4xl font-bold mb-2">Aprovações Pendentes</h1>
        <p className="text-muted-foreground">
          Revise e aprove otimizações que aguardam sua análise
        </p>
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

          <div className="mt-4">
            <Button variant="outline" onClick={clearFilters} size="sm">
              <X className="w-4 h-4 mr-2" />
              Limpar Filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      {!pendingApprovals || pendingApprovals.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Nenhuma aprovação encontrada com os filtros aplicados</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {pendingApprovals.map((approval) => (
            <Card key={approval.id} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="flex items-center gap-2">
                      <Badge variant="secondary">{approval.platform} Ads</Badge>
                      <span className="text-lg">{getClientName(approval.client_id)}</span>
                    </CardTitle>
                    <CardDescription className="flex items-center gap-4 text-sm">
                      <span className="flex items-center gap-1">
                        <User className="w-4 h-4" />
                        Responsável: {getResponsibleName(approval.responsible_user_id)}
                      </span>
                      {approval.approver_id && (
                        <span className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          Aprovador: {getApproverName(approval.approver_id)}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {format(new Date(approval.submission_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                      </span>
                    </CardDescription>
                  </div>
                  <Badge 
                    variant={
                      approval.approval_status === 'Aprovado' ? 'default' :
                      approval.approval_status === 'Reprovado' ? 'destructive' : 
                      'secondary'
                    }
                  >
                    {approval.approval_status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-end">
                  <Button onClick={() => handleReview(approval)} variant="outline">
                    <Eye className="w-4 h-4 mr-2" />
                    Revisar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Review Dialog */}
      <Dialog open={showReviewDialog} onOpenChange={setShowReviewDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Revisão de Otimização</DialogTitle>
          </DialogHeader>

          {selectedOptimization && (
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Cliente</Label>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-muted-foreground" />
                    <p className="font-medium">{getClientName(selectedOptimization.client_id)}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Plataforma</Label>
                  <Badge variant="secondary">{selectedOptimization.platform} Ads</Badge>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Responsável</Label>
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-muted-foreground" />
                    <p className="font-medium">{getResponsibleName(selectedOptimization.responsible_user_id)}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-muted-foreground">Data de Submissão</Label>
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <p className="font-medium">
                      {format(new Date(selectedOptimization.submission_date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                </div>
                {selectedOptimization.approver_id && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-muted-foreground">Aprovador Designado</Label>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <p className="font-medium">{getApproverName(selectedOptimization.approver_id)}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="border-t pt-6">
                <h3 className="font-semibold mb-4">Respostas do Formulário</h3>
                <div className="space-y-4 bg-muted/30 p-4 rounded-lg">
                  {Object.entries(selectedOptimization.optimization_data).map(([key, value]) => (
                    <div key={key} className="grid grid-cols-3 gap-2">
                      <Label className="text-sm font-medium">
                        {translateAnswerKey(key)}
                      </Label>
                      <p className="col-span-2 text-sm">
                        {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex gap-2">
            <Button
              variant="outline"
              onClick={() => setShowReviewDialog(false)}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setShowReviewDialog(false);
                setShowRejectDialog(true);
              }}
            >
              <XCircle className="w-4 h-4 mr-2" />
              Reprovar
            </Button>
            <Button
              onClick={handleApprove}
              disabled={approveOptimization.isPending}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Aprovar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Motivo da Reprovação</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <Label htmlFor="rejection-reason">
                Informe o motivo da reprovação <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="rejection-reason"
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Descreva o motivo da reprovação..."
                rows={4}
                className="mt-2"
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowRejectDialog(false);
                setRejectionReason('');
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectionReason.trim() || rejectOptimization.isPending}
            >
              Confirmar Reprovação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
