import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ClientSatisfactionModal } from "@/components/ClientSatisfactionModal";
import { ClientSatisfactionMetrics } from "@/components/ClientSatisfactionMetrics";
import { useClientSatisfaction } from "@/hooks/useClientSatisfaction";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import type { ClientSatisfaction } from "@/types/satisfaction";
import { Plus, Pencil, Trash2, Check, ChevronsUpDown } from "lucide-react";
import { format } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

const mhsLabels: Record<string, string> = {
  muito_desapontado: "Muito Desapontado",
  pouco_desapontado: "Pouco Desapontado",
  nada_desapontado: "Nada Desapontado",
  indiferente: "Indiferente",
};

export default function ClientSatisfaction() {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSatisfaction, setEditingSatisfaction] = useState<ClientSatisfaction | undefined>();
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [filters, setFilters] = useState({
    client: "",
    squad: "",
    startDate: "",
    endDate: "",
  });

  const { satisfactions, isLoading, createSatisfaction, updateSatisfaction, deleteSatisfaction } = useClientSatisfaction();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === filters.client),
    [clients, filters.client]
  );

  const handleSave = (data: Omit<ClientSatisfaction, "id" | "created_at" | "updated_at">) => {
    if (editingSatisfaction) {
      updateSatisfaction.mutate({ ...data, id: editingSatisfaction.id });
    } else {
      createSatisfaction.mutate(data);
    }
  };

  const handleEdit = (satisfaction: ClientSatisfaction) => {
    setEditingSatisfaction(satisfaction);
    setModalOpen(true);
  };

  const handleDelete = () => {
    if (deleteId) {
      deleteSatisfaction.mutate(deleteId);
      setDeleteId(null);
    }
  };

  const filteredSatisfactions = satisfactions.filter((satisfaction) => {
    if (filters.client && filters.client !== "all" && satisfaction.client_id !== filters.client) return false;
    
    if (filters.squad && filters.squad !== "all") {
      const client = clients.find(c => c.id === satisfaction.client_id);
      if (!client || client.squad_id !== filters.squad) return false;
    }
    
    if (filters.startDate && satisfaction.survey_date < filters.startDate) return false;
    if (filters.endDate && satisfaction.survey_date > filters.endDate) return false;
    return true;
  });

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Satisfação dos Clientes</h1>
          <p className="text-muted-foreground">Gerencie as pesquisas de satisfação dos clientes</p>
        </div>
        <Button
          onClick={() => {
            setEditingSatisfaction(undefined);
            setModalOpen(true);
          }}
        >
          <Plus className="mr-2 h-4 w-4" />
          Nova Pesquisa
        </Button>
      </div>

      <Tabs defaultValue="list" className="w-full">
        <TabsList>
          <TabsTrigger value="list">Lista</TabsTrigger>
          <TabsTrigger value="metrics">Métricas</TabsTrigger>
        </TabsList>

        <TabsContent value="list" className="space-y-4">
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
                          value={client.name}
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

            <Input
              type="date"
              placeholder="Data inicial"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
              className="w-[200px]"
            />

            <Input
              type="date"
              placeholder="Data final"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
              className="w-[200px]"
            />

            {((filters.client && filters.client !== "all") || (filters.squad && filters.squad !== "all") || filters.startDate || filters.endDate) && (
              <Button
                variant="outline"
                onClick={() => setFilters({ client: "all", squad: "all", startDate: "", endDate: "" })}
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
                  <TableHead>Data</TableHead>
                  <TableHead>NPS</TableHead>
                  <TableHead>MHS</TableHead>
                  <TableHead>CSAT Atendimento</TableHead>
                  <TableHead>CSAT Campanhas</TableHead>
                  <TableHead>CSAT Copys</TableHead>
                  <TableHead>CSAT Designs</TableHead>
                  <TableHead>CSAT Prazos</TableHead>
                  <TableHead>CSAT Resultados</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center">
                      Carregando...
                    </TableCell>
                  </TableRow>
                ) : filteredSatisfactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={11} className="text-center text-muted-foreground">
                      Nenhuma pesquisa encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredSatisfactions.map((satisfaction) => (
                    <TableRow key={satisfaction.id}>
                      <TableCell className="font-medium">{satisfaction.client_name}</TableCell>
                      <TableCell>{format(new Date(satisfaction.survey_date), "dd/MM/yyyy")}</TableCell>
                      <TableCell>{satisfaction.nps ?? "-"}</TableCell>
                      <TableCell>{satisfaction.mhs ? mhsLabels[satisfaction.mhs] : "-"}</TableCell>
                      <TableCell>{satisfaction.csat_atendimento ?? "-"}</TableCell>
                      <TableCell>{satisfaction.csat_campanhas ?? "-"}</TableCell>
                      <TableCell>{satisfaction.csat_copys ?? "-"}</TableCell>
                      <TableCell>{satisfaction.csat_designs ?? "-"}</TableCell>
                      <TableCell>{satisfaction.csat_prazos ?? "-"}</TableCell>
                      <TableCell>{satisfaction.csat_resultados ?? "-"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(satisfaction)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setDeleteId(satisfaction.id)}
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
        </TabsContent>

        <TabsContent value="metrics">
          <ClientSatisfactionMetrics />
        </TabsContent>
      </Tabs>

      <ClientSatisfactionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        satisfaction={editingSatisfaction}
        onSave={handleSave}
      />

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta pesquisa de satisfação? Esta ação não pode ser desfeita.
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
