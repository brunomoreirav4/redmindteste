import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Combobox } from "@/components/ui/combobox";
import { Filter, X } from "lucide-react";
import type { SaleFilters, SaleLeadOrigin, SaleType, ServiceType } from "@/types/sale";
import type { Client } from "@/types/client";

interface SalesFiltersProps {
  filters: SaleFilters;
  onFiltersChange: (filters: SaleFilters) => void;
  saleTypeFilter: string;
  onSaleTypeChange: (value: string) => void;
  leadOriginFilter: string;
  onLeadOriginChange: (value: string) => void;
  serviceFilter: string;
  onServiceChange: (value: string) => void;
  closerFilter: string;
  onCloserChange: (value: string) => void;
  sdrFilter: string;
  onSdrChange: (value: string) => void;
  clientNameInput: string;
  onClientNameChange: (value: string) => void;
  dateFilters: { startDate: string; endDate: string };
  onDateFiltersChange: (filters: { startDate: string; endDate: string }) => void;
  users: { id: string; user_id: string; name: string }[];
  clients: Client[];
}

const saleTypes: SaleType[] = ['Saber', 'Ter', 'Executar', 'Potencializar'];
const leadOrigins: SaleLeadOrigin[] = ['Atribuição', 'Broker', 'Deal broker', 'Colab', 'Recomendação', 'Indicação', 'Outbound', 'Eventos', 'Portal', 'Recuperação Matriz', 'M&A'];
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

export function SalesFilters({
  filters,
  onFiltersChange,
  saleTypeFilter,
  onSaleTypeChange,
  leadOriginFilter,
  onLeadOriginChange,
  serviceFilter,
  onServiceChange,
  closerFilter,
  onCloserChange,
  sdrFilter,
  onSdrChange,
  clientNameInput,
  onClientNameChange,
  dateFilters,
  onDateFiltersChange,
  users,
  clients,
}: SalesFiltersProps) {

  const clearFilters = () => {
    onFiltersChange({});
    onSaleTypeChange('all');
    onLeadOriginChange('all');
    onServiceChange('all');
    onCloserChange('all');
    onSdrChange('all');
    onClientNameChange('');
    onDateFiltersChange({ startDate: '', endDate: '' });
  };

  const hasActiveFilters = 
    dateFilters.startDate || 
    dateFilters.endDate || 
    clientNameInput ||
    saleTypeFilter !== 'all' ||
    leadOriginFilter !== 'all' ||
    serviceFilter !== 'all' ||
    closerFilter !== 'all' ||
    sdrFilter !== 'all';

  return (
    <Card className="bg-gradient-card border-border/50">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
          {hasActiveFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              <X className="h-4 w-4 mr-1" />
              Limpar
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          <div>
            <Label htmlFor="filter_start_date">Data Inicial</Label>
            <Input
              id="filter_start_date"
              type="date"
              value={dateFilters.startDate}
              onChange={(e) => onDateFiltersChange({ ...dateFilters, startDate: e.target.value })}
            />
          </div>
          
          <div>
            <Label htmlFor="filter_end_date">Data Final</Label>
            <Input
              id="filter_end_date"
              type="date"
              value={dateFilters.endDate}
              onChange={(e) => onDateFiltersChange({ ...dateFilters, endDate: e.target.value })}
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
              onValueChange={(value) => onClientNameChange(value === 'all' ? '' : value)}
              placeholder="Buscar cliente..."
              emptyText="Nenhum cliente encontrado"
              allowCustom={false}
            />
          </div>

          <div>
            <Label htmlFor="filter_sale_type">Tipo de Venda</Label>
            <Select value={saleTypeFilter} onValueChange={onSaleTypeChange}>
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
            <Select value={leadOriginFilter} onValueChange={onLeadOriginChange}>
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

          <div>
            <Label htmlFor="filter_service">Serviço</Label>
            <Select value={serviceFilter} onValueChange={onServiceChange}>
              <SelectTrigger>
                <SelectValue placeholder="Todos os serviços" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os serviços</SelectItem>
                {serviceTypes.map(service => (
                  <SelectItem key={service} value={service}>{service}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <Label htmlFor="filter_closer">Closer</Label>
            <Combobox
              options={[
                { value: 'all', label: 'Todos os closers' },
                ...users.map(user => ({ value: user.user_id, label: user.name || 'Sem nome' }))
              ]}
              value={closerFilter}
              onValueChange={(value) => {
                onCloserChange(value);
                onFiltersChange({ ...filters, closer_id: value === 'all' ? undefined : value });
              }}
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
              value={sdrFilter}
              onValueChange={(value) => {
                onSdrChange(value);
                onFiltersChange({ ...filters, sdr_id: value === 'all' ? undefined : value });
              }}
              placeholder="Buscar SDR..."
              emptyText="Nenhum SDR encontrado"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
