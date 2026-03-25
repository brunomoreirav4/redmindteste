import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { Client } from "@/types/client";
import { Squad } from "@/types/squad";
import React, { useState, useCallback, useMemo } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

interface ClientFiltersProps {
  clients: Client[];
  squads: Squad[];
  typeFilter: string;
  statusFilter: string;
  managerFilter: string;
  squadFilter: string;
  nameFilter: string;
  onTypeFilterChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onManagerFilterChange: (value: string) => void;
  onSquadFilterChange: (value: string) => void;
  onNameFilterChange: (value: string) => void;
}

export const ClientFilters = React.memo(({ 
  clients, 
  squads,
  typeFilter,
  statusFilter, 
  managerFilter,
  squadFilter,
  nameFilter,
  onTypeFilterChange,
  onStatusFilterChange, 
  onManagerFilterChange,
  onSquadFilterChange,
  onNameFilterChange,
}: ClientFiltersProps) => {
  const [localName, setLocalName] = useState(nameFilter);
  const debouncedName = useDebouncedValue(localName, 300);

  // Sync debounced value to parent
  React.useEffect(() => {
    if (debouncedName !== nameFilter) {
      onNameFilterChange(debouncedName);
    }
  }, [debouncedName, onNameFilterChange, nameFilter]);

  // Sync parent value to local (e.g. when cleared externally)
  React.useEffect(() => {
    if (nameFilter !== localName && nameFilter === '') {
      setLocalName('');
    }
  }, [nameFilter]);

  const uniqueManagers = useMemo(() => 
    Array.from(new Set(
      clients
        .map(client => client.manager)
        .filter(manager => manager && manager.trim() !== '')
    )).sort()
  , [clients]);

  return (
    <Card className="bg-card/50 border-border/50">
      <CardContent className="pt-6">
        <div className="flex flex-col sm:flex-row gap-4 flex-wrap">
          <div className="relative w-full sm:w-1/5">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome..."
              value={localName}
              onChange={(e) => setLocalName(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={typeFilter} onValueChange={onTypeFilterChange}>
            <SelectTrigger className="w-full sm:w-1/6">
              <SelectValue placeholder="Filtrar por Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Tipos</SelectItem>
              <SelectItem value="Saber">Saber</SelectItem>
              <SelectItem value="Ter">Ter</SelectItem>
              <SelectItem value="Executar">Executar</SelectItem>
              <SelectItem value="Potencializar">Potencializar</SelectItem>
            </SelectContent>
          </Select>

          <Select value={statusFilter} onValueChange={onStatusFilterChange}>
            <SelectTrigger className="w-full sm:w-1/6">
              <SelectValue placeholder="Filtrar por Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Status</SelectItem>
              <SelectItem value="Ativo">Ativo</SelectItem>
              <SelectItem value="Inativo">Inativo</SelectItem>
            </SelectContent>
          </Select>

          <Select value={managerFilter} onValueChange={onManagerFilterChange}>
            <SelectTrigger className="w-full sm:w-1/6">
              <SelectValue placeholder="Filtrar por Gestor" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Gestores</SelectItem>
              {uniqueManagers.map(manager => (
                <SelectItem key={manager} value={manager as string}>
                  {manager}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={squadFilter} onValueChange={onSquadFilterChange}>
            <SelectTrigger className="w-full sm:w-1/6">
              <SelectValue placeholder="Filtrar por Squad" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Squads</SelectItem>
              {squads.map(squad => (
                <SelectItem key={squad.id} value={squad.id}>
                  {squad.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  );
});

ClientFilters.displayName = "ClientFilters";
