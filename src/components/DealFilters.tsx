import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
import { useUsers } from '@/hooks/useUsers';
import { useClients } from '@/hooks/useClients';

export interface DealFiltersState {
  data_account_planning_inicio?: string;
  data_account_planning_fim?: string;
  data_mao_levantada_inicio?: string;
  data_mao_levantada_fim?: string;
  data_proposta_enviada_inicio?: string;
  data_proposta_enviada_fim?: string;
  data_deadline_inicio?: string;
  data_deadline_fim?: string;
  data_ganho_inicio?: string;
  data_ganho_fim?: string;
  data_finalizacao_ot_inicio?: string;
  data_finalizacao_ot_fim?: string;
  responsavel_id?: string;
  client_id?: string;
  column_ids?: string[]; // Filter by status/column
}

interface DealFiltersProps {
  filters: DealFiltersState;
  onFiltersChange: (filters: DealFiltersState) => void;
  columns?: Array<{ id: string; title: string }>;
}

export const DealFilters = ({ filters, onFiltersChange, columns = [] }: DealFiltersProps) => {
  const { data: users = [] } = useUsers();
  const { data: clients = [] } = useClients();
  
  // Filtrar apenas usuários do sistema (não clientes)
  const systemUsers = users.filter(user => !user.isClient);

  const toggleColumnFilter = (columnId: string) => {
    const currentColumnIds = filters.column_ids || [];
    const newColumnIds = currentColumnIds.includes(columnId)
      ? currentColumnIds.filter(id => id !== columnId)
      : [...currentColumnIds, columnId];
    
    onFiltersChange({ 
      ...filters, 
      column_ids: newColumnIds.length > 0 ? newColumnIds : undefined 
    });
  };

  const handleClearFilters = () => {
    onFiltersChange({});
  };

  const hasActiveFilters = Object.values(filters).some(value => value);

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-semibold">Filtros</h3>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={handleClearFilters}>
              <X className="h-4 w-4 mr-2" />
              Limpar
            </Button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label className="font-semibold">Data Account Planning</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter_account_planning_inicio" className="text-xs text-muted-foreground">Início</Label>
                <Input
                  id="filter_account_planning_inicio"
                  type="date"
                  value={filters.data_account_planning_inicio || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_account_planning_inicio: e.target.value || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="filter_account_planning_fim" className="text-xs text-muted-foreground">Fim</Label>
                <Input
                  id="filter_account_planning_fim"
                  type="date"
                  value={filters.data_account_planning_fim || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_account_planning_fim: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Data Mão Levantada</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter_mao_levantada_inicio" className="text-xs text-muted-foreground">Início</Label>
                <Input
                  id="filter_mao_levantada_inicio"
                  type="date"
                  value={filters.data_mao_levantada_inicio || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_mao_levantada_inicio: e.target.value || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="filter_mao_levantada_fim" className="text-xs text-muted-foreground">Fim</Label>
                <Input
                  id="filter_mao_levantada_fim"
                  type="date"
                  value={filters.data_mao_levantada_fim || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_mao_levantada_fim: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Data Proposta Enviada</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter_proposta_enviada_inicio" className="text-xs text-muted-foreground">Início</Label>
                <Input
                  id="filter_proposta_enviada_inicio"
                  type="date"
                  value={filters.data_proposta_enviada_inicio || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_proposta_enviada_inicio: e.target.value || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="filter_proposta_enviada_fim" className="text-xs text-muted-foreground">Fim</Label>
                <Input
                  id="filter_proposta_enviada_fim"
                  type="date"
                  value={filters.data_proposta_enviada_fim || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_proposta_enviada_fim: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Data Deadline</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter_deadline_inicio" className="text-xs text-muted-foreground">Início</Label>
                <Input
                  id="filter_deadline_inicio"
                  type="date"
                  value={filters.data_deadline_inicio || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_deadline_inicio: e.target.value || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="filter_deadline_fim" className="text-xs text-muted-foreground">Fim</Label>
                <Input
                  id="filter_deadline_fim"
                  type="date"
                  value={filters.data_deadline_fim || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_deadline_fim: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Data Ganho</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter_ganho_inicio" className="text-xs text-muted-foreground">Início</Label>
                <Input
                  id="filter_ganho_inicio"
                  type="date"
                  value={filters.data_ganho_inicio || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_ganho_inicio: e.target.value || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="filter_ganho_fim" className="text-xs text-muted-foreground">Fim</Label>
                <Input
                  id="filter_ganho_fim"
                  type="date"
                  value={filters.data_ganho_fim || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_ganho_fim: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Data Finalização OT</Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label htmlFor="filter_finalizacao_ot_inicio" className="text-xs text-muted-foreground">Início</Label>
                <Input
                  id="filter_finalizacao_ot_inicio"
                  type="date"
                  value={filters.data_finalizacao_ot_inicio || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_finalizacao_ot_inicio: e.target.value || undefined })}
                />
              </div>
              <div>
                <Label htmlFor="filter_finalizacao_ot_fim" className="text-xs text-muted-foreground">Fim</Label>
                <Input
                  id="filter_finalizacao_ot_fim"
                  type="date"
                  value={filters.data_finalizacao_ot_fim || ''}
                  onChange={(e) => onFiltersChange({ ...filters, data_finalizacao_ot_fim: e.target.value || undefined })}
                />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="filter_responsavel">Responsável</Label>
            <Select
              value={filters.responsavel_id || 'all'}
              onValueChange={(value) => onFiltersChange({ ...filters, responsavel_id: value === 'all' ? undefined : value })}
            >
              <SelectTrigger id="filter_responsavel">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {systemUsers.map((user) => (
                  <SelectItem key={user.user_id} value={user.user_id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="filter_client">Cliente</Label>
            <Select
              value={filters.client_id || 'all'}
              onValueChange={(value) => onFiltersChange({ ...filters, client_id: value === 'all' ? undefined : value })}
            >
              <SelectTrigger id="filter_client">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {columns.length > 0 && (
          <div className="mt-4">
            <Label className="font-semibold mb-2 block">Filtrar por Status</Label>
            <div className="flex flex-wrap gap-2">
              {columns.map((column) => {
                const isSelected = filters.column_ids?.includes(column.id) ?? false;
                return (
                  <Button
                    key={column.id}
                    variant={isSelected ? "default" : "outline"}
                    size="sm"
                    onClick={() => toggleColumnFilter(column.id)}
                  >
                    {column.title}
                  </Button>
                );
              })}
            </div>
            {filters.column_ids && filters.column_ids.length > 0 && (
              <p className="text-xs text-muted-foreground mt-2">
                Exibindo apenas: {filters.column_ids.map(id => columns.find(c => c.id === id)?.title).filter(Boolean).join(', ')}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
