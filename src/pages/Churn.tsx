import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ChurnRecordModal } from "@/components/ChurnRecordModal";
import { ChurnMetrics } from "@/components/ChurnMetrics";
import { useChurnRecords } from "@/hooks/useChurnRecords";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import type { ChurnRecord } from "@/types/churnRecord";
import { Plus, Pencil, Trash2, Check, ChevronsUpDown, List, BarChart3, RefreshCw } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { cn, formatDateForDisplay } from "@/lib/utils";

const produtoLabels: Record<string, string> = {
  saber: "Saber",
  ter: "Ter",
  executar: "Executar",
  potencializar: "Potencializar",
};

const tipoLabels: Record<string, string> = {
  churn: "Churn",
  downsell: "Downsell",
  churn_m0: "Churn M0",
  reembolso: "Reembolso",
};

const statusLabels: Record<string, string> = {
  realizado: "Realizado",
  aviso_previo: "Aviso Prévio",
  revertido: "Revertido",
};

const motivoLabels: Record<string, string> = {
  resultado: "Resultado",
  relacionamento: "Relacionamento",
  inadimplencia: "Inadimplência",
};

export default function Churn() {
  const [viewMode, setViewMode] = useState<"table" | "metrics">("table");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingChurnRecord, setEditingChurnRecord] = useState<ChurnRecord | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [filters, setFilters] = useState({
    client: "",
    squad: "",
    produto: "",
    tipo: "",
    status: "",
    startDate: "",
    endDate: "",
  });

  const { churnRecords, isLoading, createChurnRecord, updateChurnRecord, deleteChurnRecord, applyRetroactiveChurnStatus } = useChurnRecords();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === filters.client),
    [clients, filters.client]
  );

  const handleApplyRetroactive = () => {
    applyRetroactiveChurnStatus.mutate();
  };

  const handleSave = (data: Omit<ChurnRecord, "id" | "created_at" | "updated_at">) => {
    if (editingChurnRecord) {
      updateChurnRecord.mutate({ ...data, id: editingChurnRecord.id });
    } else {
      createChurnRecord.mutate(data);
    }
  };

  const handleEdit = (churnRecord: ChurnRecord) => {
    setEditingChurnRecord(churnRecord);
    setModalOpen(true);
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteChurnRecord.mutate(deleteId);
      setDeleteId(null);
    }
  };

  const filteredChurnRecords = churnRecords.filter((churnRecord) => {
    if (filters.client && filters.client !== "all" && churnRecord.client_id !== filters.client) return false;
    
    if (filters.squad && filters.squad !== "all") {
      if (!churnRecord.squad_id || churnRecord.squad_id !== filters.squad) return false;
    }

    if (filters.produto && filters.produto !== "all" && churnRecord.produto !== filters.produto) return false;
    if (filters.tipo && filters.tipo !== "all" && churnRecord.tipo !== filters.tipo) return false;
    if (filters.status && filters.status !== "all" && churnRecord.status !== filters.status) return false;
    
    if (filters.startDate && churnRecord.data_solicitacao < filters.startDate) return false;
    if (filters.endDate && churnRecord.data_solicitacao > filters.endDate) return false;
    return true;
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Retenção</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Gestão de <span className="text-primary">Churn</span></h1>
          <p className="text-sm text-muted-foreground/60 font-normal">Registre e gerencie os churns de clientes</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant={viewMode === "table" ? "default" : "outline"}
            onClick={() => setViewMode("table")}
          >
            <List className="mr-2 h-4 w-4" />
            Tabela
          </Button>
          <Button
            variant={viewMode === "metrics" ? "default" : "outline"}
            onClick={() => setViewMode("metrics")}
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            Métricas
          </Button>
          <Button
            variant="outline"
            onClick={handleApplyRetroactive}
            disabled={applyRetroactiveChurnStatus.isPending}
          >
            <RefreshCw className={cn("mr-2 h-4 w-4", applyRetroactiveChurnStatus.isPending && "animate-spin")} />
            Aplicar Retroativo
          </Button>
          <Button
            onClick={() => {
              setEditingChurnRecord(undefined);
              setModalOpen(true);
            }}
          >
            <Plus className="mr-2 h-4 w-4" />
            Novo Churn
          </Button>
        </div>
      </div>

      {viewMode === "metrics" ? (
        <ChurnMetrics />
      ) : (
        <>
          <div className="flex gap-4 flex-wrap">
        <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={clientSearchOpen}
              className="w-[250px] justify-between"
            >
              {filters.client && filters.client !== "all"
                ? selectedClient?.name
                : "Filtrar por cliente"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[250px] p-0">
            <Command>
              <CommandInput placeholder="Buscar cliente..." />
              <CommandList>
                <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all"
                    onSelect={() => {
                      setFilters({ ...filters, client: "all" });
                      setClientSearchOpen(false);
                    }}
                  >
                    <Check
                      className={cn(
                        "mr-2 h-4 w-4",
                        (!filters.client || filters.client === "all") ? "opacity-100" : "opacity-0"
                      )}
                    />
                    Todos os clientes
                  </CommandItem>
                  {clients.map((client) => (
                    <CommandItem
                      key={client.id}
                      value={`${client.name} ${client.id}`}
                      onSelect={() => {
                        setFilters({ ...filters, client: client.id });
                        setClientSearchOpen(false);
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          filters.client === client.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      {client.name}
                      {clients.filter(c => c.name === client.name).length > 1 && (
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({client.status})
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <Select value={filters.squad || "all"} onValueChange={(value) => setFilters({ ...filters, squad: value })}>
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

        <Select value={filters.produto || "all"} onValueChange={(value) => setFilters({ ...filters, produto: value })}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por produto" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os produtos</SelectItem>
            {Object.entries(produtoLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filters.tipo || "all"} onValueChange={(value) => setFilters({ ...filters, tipo: value })}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por tipo" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os tipos</SelectItem>
            {Object.entries(tipoLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={filters.status || "all"} onValueChange={(value) => setFilters({ ...filters, status: value })}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filtrar por status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {Object.entries(statusLabels).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Input
          type="date"
          placeholder="Data inicial"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="w-[180px]"
        />

        <Input
          type="date"
          placeholder="Data final"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="w-[180px]"
        />

        {((filters.client && filters.client !== "all") || 
          (filters.squad && filters.squad !== "all") || 
          (filters.produto && filters.produto !== "all") || 
          (filters.tipo && filters.tipo !== "all") || 
          (filters.status && filters.status !== "all") || 
          filters.startDate || 
          filters.endDate) && (
          <Button
            variant="outline"
            onClick={() => setFilters({ client: "all", squad: "all", produto: "all", tipo: "all", status: "all", startDate: "", endDate: "" })}
          >
            Limpar Filtros
          </Button>
        )}
          </div>

          <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Data Solicitação</TableHead>
              <TableHead>Último Pagamento</TableHead>
              <TableHead>Finalização</TableHead>
              <TableHead>Produto</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Valor</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Motivo</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center">
                  Carregando...
                </TableCell>
              </TableRow>
            ) : filteredChurnRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="text-center text-muted-foreground">
                  Nenhum registro encontrado
                </TableCell>
              </TableRow>
            ) : (
              filteredChurnRecords.map((churnRecord) => (
                <TableRow key={churnRecord.id}>
                  <TableCell className="font-medium">{churnRecord.client_name}</TableCell>
                  <TableCell>{formatDateForDisplay(churnRecord.data_solicitacao)}</TableCell>
                  <TableCell>{formatDateForDisplay(churnRecord.data_ultimo_pagamento)}</TableCell>
                  <TableCell>{formatDateForDisplay(churnRecord.data_finalizacao)}</TableCell>
                  <TableCell>{produtoLabels[churnRecord.produto]}</TableCell>
                  <TableCell>{tipoLabels[churnRecord.tipo]}</TableCell>
                  <TableCell>R$ {churnRecord.valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</TableCell>
                  <TableCell>{statusLabels[churnRecord.status]}</TableCell>
                  <TableCell>{churnRecord.motivo ? motivoLabels[churnRecord.motivo] : "-"}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEdit(churnRecord)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteId(churnRecord.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
          </div>
        </>
      )}

      <ChurnRecordModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        churnRecord={editingChurnRecord}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir este registro de churn? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
