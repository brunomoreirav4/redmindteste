import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Badge } from '@/components/ui/badge';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useUsers } from '@/hooks/useUsers';
import { useClients } from '@/hooks/useClients';

export interface MonetizacaoFiltersState {
  startAccountPlanning?: string;
  endAccountPlanning?: string;
  startMaoLevantada?: string;
  endMaoLevantada?: string;
  startDeadline?: string;
  endDeadline?: string;
  startGanho?: string;
  endGanho?: string;
  responsavel_id?: string;
  client_id?: string;
  statusFilter: string[];
}

interface MonetizacaoFiltersProps {
  filters: MonetizacaoFiltersState;
  onFiltersChange: (filters: MonetizacaoFiltersState) => void;
  columns: Array<{ id: string; title: string }>;
}

export const MonetizacaoFilters = ({ filters, onFiltersChange, columns }: MonetizacaoFiltersProps) => {
  const [openResponsavel, setOpenResponsavel] = useState(false);
  const [openClient, setOpenClient] = useState(false);
  const { data: users = [] } = useUsers();
  const { data: clients = [] } = useClients();

  const systemUsers = users.filter(user => !user.isClient).sort((a, b) => a.name.localeCompare(b.name));
  const sortedClients = [...clients].sort((a, b) => a.name.localeCompare(b.name));

  const statusOptions = columns.map(col => col.title);

  const toggleStatus = (status: string) => {
    const newStatusFilter = filters.statusFilter.includes(status)
      ? filters.statusFilter.filter(s => s !== status)
      : [...filters.statusFilter, status];
    onFiltersChange({ ...filters, statusFilter: newStatusFilter });
  };

  return (
    <div className="bg-card border border-border rounded-lg p-4 space-y-4">
      {/* Status Filter - Proeminente e Visual */}
      <div>
        <Label className="text-sm font-medium mb-2 block">Filtrar por Status</Label>
        <div className="flex flex-wrap gap-2">
          {statusOptions.map((status) => (
            <Badge
              key={status}
              variant={filters.statusFilter.includes(status) ? "default" : "outline"}
              className="cursor-pointer text-sm px-3 py-1.5 hover:opacity-80 transition-opacity"
              onClick={() => toggleStatus(status)}
            >
              {status}
            </Badge>
          ))}
        </div>
      </div>

      {/* Outros Filtros */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-border">
        {/* Deadline Start */}
        <div>
          <Label className="text-xs font-medium mb-1.5 block">Data Deadline (Início)</Label>
          <Input
            type="date"
            value={filters.startDeadline || ''}
            onChange={(e) => onFiltersChange({ ...filters, startDeadline: e.target.value || undefined })}
            className="h-9 text-xs"
          />
        </div>

        {/* Deadline End */}
        <div>
          <Label className="text-xs font-medium mb-1.5 block">Data Deadline (Fim)</Label>
          <Input
            type="date"
            value={filters.endDeadline || ''}
            onChange={(e) => onFiltersChange({ ...filters, endDeadline: e.target.value || undefined })}
            className="h-9 text-xs"
          />
        </div>

        {/* Responsavel */}
        <div>
          <Label className="text-xs font-medium mb-1.5 block">Responsável</Label>
          <Popover open={openResponsavel} onOpenChange={setOpenResponsavel}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openResponsavel}
                className="w-full justify-between h-9 text-xs"
              >
                <span className="truncate">
                  {filters.responsavel_id
                    ? systemUsers.find((user) => user.user_id === filters.responsavel_id)?.name
                    : "Todos"}
                </span>
                <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0">
              <Command>
                <CommandInput placeholder="Buscar responsável..." />
                <CommandList>
                  <CommandEmpty>Nenhum responsável encontrado.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value="all"
                      onSelect={() => {
                        onFiltersChange({ ...filters, responsavel_id: undefined });
                        setOpenResponsavel(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          !filters.responsavel_id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      Todos
                    </CommandItem>
                    {systemUsers.map((user) => (
                      <CommandItem
                        key={user.user_id}
                        value={user.name}
                        onSelect={() => {
                          onFiltersChange({ ...filters, responsavel_id: user.user_id });
                          setOpenResponsavel(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            filters.responsavel_id === user.user_id ? "opacity-100" : "opacity-0"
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

        {/* Client */}
        <div>
          <Label className="text-xs font-medium mb-1.5 block">Cliente</Label>
          <Popover open={openClient} onOpenChange={setOpenClient}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={openClient}
                className="w-full justify-between h-9 text-xs"
              >
                <span className="truncate">
                  {filters.client_id
                    ? sortedClients.find((client) => client.id === filters.client_id)?.name
                    : "Todos"}
                </span>
                <ChevronsUpDown className="ml-2 h-3 w-3 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-full p-0">
              <Command>
                <CommandInput placeholder="Buscar cliente..." />
                <CommandList>
                  <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                  <CommandGroup>
                    <CommandItem
                      value="all"
                      onSelect={() => {
                        onFiltersChange({ ...filters, client_id: undefined });
                        setOpenClient(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          !filters.client_id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      Todos
                    </CommandItem>
                    {sortedClients.map((client) => (
                      <CommandItem
                        key={client.id}
                        value={client.name}
                        onSelect={() => {
                          onFiltersChange({ ...filters, client_id: client.id });
                          setOpenClient(false);
                        }}
                      >
                        <Check
                          className={cn(
                            "mr-2 h-4 w-4",
                            filters.client_id === client.id ? "opacity-100" : "opacity-0"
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
      </div>
    </div>
  );
};
