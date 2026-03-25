import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Brain, Settings, TrendingUp, Users, DollarSign } from 'lucide-react';
import { useAllUsersWithAIUsage, useAIUsageLogs, useAIUsageStats, useUpdateUserAILimit } from '@/hooks/useAIUsage';
import { PROVIDER_DISPLAY_NAMES, USD_TO_BRL, formatBRL, convertUsdToBrl } from '@/types/ai';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function AIUsageManagement() {
  const { data: users = [], isLoading: loadingUsers } = useAllUsersWithAIUsage();
  const { data: logs = [], isLoading: loadingLogs } = useAIUsageLogs();
  const { data: stats } = useAIUsageStats();
  const updateLimit = useUpdateUserAILimit();

  const [editingUser, setEditingUser] = useState<any>(null);
  const [newLimit, setNewLimit] = useState('');

  const handleUpdateLimit = async () => {
    if (!editingUser || !newLimit) return;

    try {
      // Converter R$ para custo estimado em USD, depois para tokens aproximados
      const limitBrl = parseFloat(newLimit);
      const limitUsd = limitBrl / USD_TO_BRL;
      // Estimativa: custo médio de R$0.01 por 1000 tokens
      const estimatedTokens = Math.round((limitUsd / 0.002) * 1000);
      
      await updateLimit.mutateAsync({
        userId: editingUser.id,
        limit: estimatedTokens,
      });
      toast.success('Limite atualizado com sucesso!');
      setEditingUser(null);
      setNewLimit('');
    } catch (error) {
      toast.error('Erro ao atualizar limite');
    }
  };

  // Converter tokens para custo estimado em R$
  const tokensToEstimatedBrl = (tokens: number): number => {
    // Custo médio estimado: ~$0.002 por 1000 tokens (média ponderada dos modelos)
    const costUsd = (tokens / 1000) * 0.002;
    return convertUsdToBrl(costUsd);
  };

  // Custo total em R$
  const totalCostBrl = convertUsdToBrl(stats?.totalCost || 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Brain className="h-8 w-8 text-primary" />
          Gestão de Uso de IA
        </h1>
        <p className="text-muted-foreground">
          Monitore e gerencie o uso de IA por usuário e por provedor
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Custo Este Mês</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatBRL(totalCostBrl)}</div>
            <p className="text-xs text-muted-foreground">
              ${(stats?.totalCost || 0).toFixed(2)} USD
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Custo Médio/Usuário</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {formatBRL(users.filter((u: any) => u.current_month_usage > 0).length > 0 
                ? totalCostBrl / users.filter((u: any) => u.current_month_usage > 0).length 
                : 0)}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {users.filter((u: any) => u.current_month_usage > 0).length}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Provider Mais Usado</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {stats?.byProvider ? Object.entries(stats.byProvider)
                .sort((a, b) => b[1].cost - a[1].cost)[0]?.[0] || '-' : '-'}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Usage by Provider */}
      {stats?.byProvider && Object.keys(stats.byProvider).length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Uso por Provedor</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              {Object.entries(stats.byProvider).map(([provider, data]) => (
                <div key={provider} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div>
                    <p className="font-medium capitalize">{PROVIDER_DISPLAY_NAMES[provider as keyof typeof PROVIDER_DISPLAY_NAMES] || provider}</p>
                    <p className="text-sm text-muted-foreground">{formatBRL(convertUsdToBrl(data.cost))}</p>
                  </div>
                  <Badge variant="outline">${data.cost.toFixed(3)}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Users Table */}
      <Card>
        <CardHeader>
          <CardTitle>Usuários e Limites</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Usuário</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Uso Atual (R$)</TableHead>
                <TableHead>Limite (R$)</TableHead>
                <TableHead>Progresso</TableHead>
                <TableHead className="w-[80px]">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user: any) => {
                const usage = user.current_month_usage || 0;
                const limit = user.monthly_token_limit || 100000;
                const percentage = (usage / limit) * 100;
                
                const usageBrl = tokensToEstimatedBrl(usage);
                const limitBrl = tokensToEstimatedBrl(limit);

                return (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.name || 'Sem nome'}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>{formatBRL(usageBrl)}</TableCell>
                    <TableCell>{formatBRL(limitBrl)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(percentage, 100)} className="w-20 h-2" />
                        <span className="text-xs text-muted-foreground">
                          {percentage.toFixed(0)}%
                        </span>
                        {percentage >= 90 && (
                          <Badge variant="destructive" className="text-xs">Alto</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setEditingUser(user);
                          setNewLimit(tokensToEstimatedBrl(limit).toFixed(2));
                        }}
                      >
                        <Settings className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Recent Logs */}
      <Card>
        <CardHeader>
          <CardTitle>Logs Recentes</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[300px]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead>Usuário</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Feature</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Modelo</TableHead>
                  <TableHead>Custo (R$)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.slice(0, 50).map((log: any) => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs">
                      {format(new Date(log.created_at), 'dd/MM HH:mm', { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-xs max-w-[100px] truncate" title={log.user_name || '-'}>
                      {log.user_name || '-'}
                    </TableCell>
                    <TableCell className="text-xs max-w-[100px] truncate" title={log.client_name || '-'}>
                      {log.client_name || '-'}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {log.feature_used}
                      </Badge>
                    </TableCell>
                    <TableCell className="capitalize text-xs">{log.provider}</TableCell>
                    <TableCell className="text-xs font-mono">{log.model_used}</TableCell>
                    <TableCell className="text-xs">{formatBRL(convertUsdToBrl(log.cost_estimate || 0))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Edit Limit Dialog */}
      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Limite de Uso</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">
                Usuário: <span className="font-medium text-foreground">{editingUser?.name || editingUser?.email}</span>
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="limit">Limite Mensal (R$)</Label>
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">R$</span>
                <Input
                  id="limit"
                  type="number"
                  step="0.01"
                  value={newLimit}
                  onChange={(e) => setNewLimit(e.target.value)}
                  placeholder="10.00"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Define o limite máximo de gastos com IA por mês
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>
              Cancelar
            </Button>
            <Button onClick={handleUpdateLimit} disabled={updateLimit.isPending}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
