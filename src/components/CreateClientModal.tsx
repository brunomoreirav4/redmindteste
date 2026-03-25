import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Plus, Search, Building2 } from "lucide-react";
import { CreateClientData, Client } from "@/types/client";
import { useCreateClient, useClients } from "@/hooks/useClients";
import { useUsers } from "@/hooks/useUsers";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface CreateClientModalProps {
  isOpen: boolean;
  onClose: () => void;
  onClientSelected?: (client: Client) => void;
}

export const CreateClientModal = ({ isOpen, onClose, onClientSelected }: CreateClientModalProps) => {
  const [activeTab, setActiveTab] = useState("existing");
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<CreateClientData>({
    name: '',
    type: 'Saber',
    status: 'Ativo',
    manager: '',
    metas: 'Clique para preencher as metas e objetivos.',
  });

  const { data: existingClients = [], isLoading: loadingClients } = useClients();
  const { data: users = [] } = useUsers();
  const createClientMutation = useCreateClient();

  // Filtrar clientes baseado na busca
  const filteredClients = existingClients.filter(client =>
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (client.manager && client.manager.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const handleInputChange = (field: keyof CreateClientData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSelectExistingClient = (client: Client) => {
    if (onClientSelected) {
      onClientSelected(client);
    }
    toast.success(`Cliente "${client.name}" selecionado!`);
    onClose();
  };

  const handleCreateNew = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast.error("Nome do cliente é obrigatório");
      return;
    }

    console.log("Tentando criar cliente:", formData);
    console.log("Dados da sessão:", await supabase.auth.getSession());

    try {
      const newClient = await createClientMutation.mutateAsync(formData);
      console.log("Cliente criado com sucesso:", newClient);
      toast.success("Cliente criado com sucesso!");
      
      if (onClientSelected) {
        onClientSelected(newClient);
      }
      
    setFormData({
      name: '',
      type: 'Saber',
      status: 'Ativo',
      manager: '',
      metas: 'Clique para preencher as metas e objetivos.',
    });
      onClose();
    } catch (error: any) {
      console.error("Erro detalhado ao criar cliente:", error);
      toast.error(`Erro ao criar cliente: ${error.message || 'Erro desconhecido'}`);
    }
  };

  const handleClose = () => {
    setSearchTerm("");
    setActiveTab("existing");
    setFormData({
      name: '',
      type: 'Saber',
      status: 'Ativo',
      manager: '',
      metas: 'Clique para preencher as metas e objetivos.',
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-primary flex items-center">
            <Plus className="h-5 w-5 mr-2" />
            Adicionar Cliente
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="existing" className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              Selecionar Existente
            </TabsTrigger>
            <TabsTrigger value="new" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              Criar Novo
            </TabsTrigger>
          </TabsList>

          <TabsContent value="existing" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label htmlFor="search">Buscar Cliente</Label>
                <Input
                  id="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Digite o nome, tipo ou gestor..."
                  className="w-full"
                />
              </div>

              {loadingClients ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin mr-2" />
                  <span>Carregando clientes...</span>
                </div>
              ) : filteredClients.length > 0 ? (
                <div className="grid gap-3 max-h-96 overflow-y-auto">
                  {filteredClients.map((client) => (
                    <Card
                      key={client.id}
                      className="cursor-pointer hover:shadow-v4 transition-all duration-200 hover:scale-[1.02]"
                      onClick={() => handleSelectExistingClient(client)}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-lg">{client.name}</CardTitle>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            client.status === 'Ativo' 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-400'
                          }`}>
                            {client.status}
                          </span>
                        </div>
                        <CardDescription className="flex items-center gap-4">
                          <span className="font-medium">{client.type}</span>
                          {client.manager && (
                            <span className="text-muted-foreground">Gestor: {client.manager}</span>
                          )}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="p-8 text-center border-dashed">
                  <p className="text-muted-foreground">
                    {searchTerm ? 'Nenhum cliente encontrado com os termos de busca.' : 'Nenhum cliente cadastrado.'}
                  </p>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="new" className="space-y-4">
            <form onSubmit={handleCreateNew} className="space-y-4">
              <div>
                <Label htmlFor="client-name">Nome do Cliente *</Label>
                <Input
                  id="client-name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Nome da empresa"
                  required
                />
              </div>

              <div>
                <Label htmlFor="client-type">Tipo de Cliente</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value: 'Saber' | 'Ter' | 'Executar' | 'Potencializar') => 
                    handleInputChange('type', value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Saber">Saber</SelectItem>
                    <SelectItem value="Ter">Ter</SelectItem>
                    <SelectItem value="Executar">Executar</SelectItem>
                    <SelectItem value="Potencializar">Potencializar</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="client-manager">Gestor de Projeto</Label>
                <Select
                  value={formData.manager || "no-manager"}
                  onValueChange={(value) => 
                    handleInputChange('manager', value === "no-manager" ? "" : value)
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar gestor" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="no-manager">Sem gestor</SelectItem>
                    {users.map((user) => (
                      <SelectItem key={user.user_id} value={user.name}>
                        {user.name} ({user.email})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" type="button" onClick={handleClose}>
                  Cancelar
                </Button>
                <Button 
                  type="submit" 
                  disabled={createClientMutation.isPending || !formData.name.trim()}
                >
                  {createClientMutation.isPending && (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  )}
                  Criar Cliente
                </Button>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};