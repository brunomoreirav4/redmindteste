import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Plus, Trash2, Edit, Key, Mail, Search, ShieldCheck } from 'lucide-react';
import { ChangePasswordModal } from '@/components/ChangePasswordModal';
import { UserPagePermissionsModal } from '@/components/UserPagePermissionsModal';
import { useUsers, useCreateUser, useDeleteUser, useUpdateUser, useApproveUser, useConfirmUserEmail } from '@/hooks/useUsers';
import { useCargos } from '@/hooks/useCargos';
import { useAuth } from '@/hooks/useAuth';
import { useUserPagePermissions } from '@/hooks/useUserPagePermissions';

import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { SquadsManagement } from '@/components/SquadsManagement';

export default function Users() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [selectedUserForPasswordChange, setSelectedUserForPasswordChange] = useState<any>(null);
  const [selectedUserForPermissions, setSelectedUserForPermissions] = useState<any>(null);
  
  // Filtros
  const [nameFilter, setNameFilter] = useState('');
  const [setorFilter, setSetorFilter] = useState('all');
  const [cargoFilter, setCargoFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState('all');
  
  const [editFormData, setEditFormData] = useState({
    name: '',
    email: '',
    cpf: '',
    setor: 'operacao' as 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado',
    cargo: '',
    role: 'leitor' as 'admin' | 'editor' | 'leitor',
    ramal_3c: '' as string,
  });
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    name: '',
    cpf: '',
    setor: 'operacao' as 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado',
    cargo: '',
    role: 'leitor' as 'admin' | 'editor' | 'leitor',
    ramal_3c: '' as string,
  });

  const { user } = useAuth();
  const { data: users, isLoading } = useUsers();
  const { data: cargos = [] } = useCargos();
  
  const RECEITA_CARGOS = ['Coordenador de Receita', 'SDR', 'BDR'];
  const OPERACAO_CARGOS = ['Coordenador de PE&G', 'Gestor de Projeto', 'Gestor de Tráfego', 'Design', 'Social Media', 'Tech', 'CS/CX'];
  const ADMINISTRATIVO_CARGOS = ['Coordenador de Adm', 'P&P', 'Analista Financeiro'];
  const getFilteredCargos = (setor: string): Array<{id: string, nome: string}> => {
    if (setor === 'convidado') return [];
    if (setor === 'receita') {
      const filtered = cargos.filter(c => RECEITA_CARGOS.includes(c.nome));
      if (filtered.length === 0) return RECEITA_CARGOS.map((nome, i) => ({ id: `rec-${i}`, nome }));
      return filtered;
    }
    if (setor === 'operacao') {
      const filtered = cargos.filter(c => OPERACAO_CARGOS.includes(c.nome));
      if (filtered.length === 0) return OPERACAO_CARGOS.map((nome, i) => ({ id: `op-${i}`, nome }));
      return filtered;
    }
    if (setor === 'administrativo') {
      const filtered = cargos.filter(c => ADMINISTRATIVO_CARGOS.includes(c.nome));
      if (filtered.length === 0) return ADMINISTRATIVO_CARGOS.map((nome, i) => ({ id: `adm-${i}`, nome }));
      return filtered;
    }
    return cargos;
  };
  const { data: pagePermissions } = useUserPagePermissions();
  const createUserMutation = useCreateUser();
  const updateUserMutation = useUpdateUser();
  const deleteUserMutation = useDeleteUser();
  const approveUserMutation = useApproveUser();
  const confirmEmailMutation = useConfirmUserEmail();

  // Get user permission status
  const getUserPermissionBadge = (userId: string) => {
    const permission = pagePermissions?.find(p => p.user_id === userId);
    if (!permission || permission.has_all_pages_access) {
      return <Badge variant="secondary" className="text-xs">Acesso Total</Badge>;
    }
    return (
      <Badge variant="outline" className="text-xs">
        {permission.allowed_pages.length} páginas
      </Badge>
    );
  };

  const handleOpenPermissions = (userItem: any) => {
    setSelectedUserForPermissions(userItem);
    setIsPermissionsModalOpen(true);
  };

  // Get cargo labels from database
  const cargoLabels: Record<string, string> = cargos.reduce((acc, cargo) => {
    acc[cargo.nome] = cargo.nome;
    return acc;
  }, {} as Record<string, string>);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createUserMutation.mutateAsync(newUser);
      setNewUser({ email: '', password: '', name: '', cpf: '', setor: 'operacao', cargo: 'coordenador', role: 'leitor', ramal_3c: '' });
      setIsCreateDialogOpen(false);
      setIsCreateDialogOpen(false);
    } catch (error) {
      console.error('Erro ao criar usuário:', error);
    }
  };

  const handleEditUser = (userToEdit: any) => {
    setEditingUser(userToEdit);
    setEditFormData({
      name: userToEdit.name,
      email: userToEdit.email,
      cpf: userToEdit.cpf || '',
      setor: userToEdit.setor || 'operacao',
      cargo: userToEdit.cargo || 'coordenador',
      role: userToEdit.isAdmin ? 'admin' : 
            userToEdit.roles.some((r: any) => r.role === 'editor') ? 'editor' : 'leitor',
      ramal_3c: userToEdit.ramal_3c ? String(userToEdit.ramal_3c) : '',
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    
    try {
      await updateUserMutation.mutateAsync({
        userId: editingUser.user_id,
        updates: editFormData
      });
      setIsEditDialogOpen(false);
      setEditingUser(null);
    } catch (error) {
      console.error('Erro ao atualizar usuário:', error);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await deleteUserMutation.mutateAsync(userId);
    } catch (error) {
      console.error('Erro ao deletar usuário:', error);
    }
  };

  const handleChangePassword = (userToChange: any) => {
    setSelectedUserForPasswordChange(userToChange);
    setIsChangePasswordOpen(true);
  };

  const handleConfirmEmail = async (userId: string) => {
    try {
      await confirmEmailMutation.mutateAsync(userId);
    } catch (error) {
      console.error('Erro ao confirmar email:', error);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando usuários...</p>
        </div>
      </div>
    );
  }

  // Separar usuários internos de clientes e aplicar filtros
  const allSystemUsers = users?.filter(u => !u.isClient) || [];
  const clientUsers = users?.filter(u => u.isClient) || [];

  // Aplicar filtros aos usuários do sistema
  const systemUsers = allSystemUsers.filter(user => {
    const matchesName = !nameFilter || 
      user.name?.toLowerCase().includes(nameFilter.toLowerCase()) ||
      user.email?.toLowerCase().includes(nameFilter.toLowerCase());
    const matchesSetor = setorFilter === 'all' || user.setor === setorFilter;
    const matchesCargo = cargoFilter === 'all' || user.cargo === cargoFilter;
    const matchesRole = roleFilter === 'all' || 
      (roleFilter === 'admin' && user.isAdmin) ||
      (roleFilter === 'editor' && user.roles.some((r: any) => r.role === 'editor')) ||
      (roleFilter === 'leitor' && user.roles.some((r: any) => r.role === 'leitor'));
    return matchesName && matchesSetor && matchesCargo && matchesRole;
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Administração</p>
            <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">
              Usuários e Squads
            </h1>
            <p className="text-sm text-muted-foreground/60 font-normal">Gerencie usuários e squads do sistema</p>
          </div>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Novo Usuário
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Criar Novo Usuário</DialogTitle>
                <DialogDescription>
                  Adicione um novo usuário ao sistema
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    value={newUser.name}
                    onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                    placeholder="Nome completo"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cpf">CPF</Label>
                  <Input
                    id="cpf"
                    value={newUser.cpf}
                    onChange={(e) => setNewUser({ ...newUser, cpf: e.target.value })}
                    placeholder="000.000.000-00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                    placeholder="email@exemplo.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Senha</Label>
                  <Input
                    id="password"
                    type="password"
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Senha temporária"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="setor">Setor</Label>
                  <Select
                    value={newUser.setor}
                    onValueChange={(value: 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado') => setNewUser({ ...newUser, setor: value, cargo: value === 'convidado' ? '' : newUser.cargo })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="operacao">Operação</SelectItem>
                      <SelectItem value="administrativo">Administrativo</SelectItem>
                      <SelectItem value="convidado">Convidado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {newUser.setor !== 'convidado' && (
                <div className="space-y-2">
                  <Label htmlFor="cargo">Cargo</Label>
                  <Select
                    value={newUser.cargo}
                    onValueChange={(value) => setNewUser({ ...newUser, cargo: value })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o cargo" />
                    </SelectTrigger>
                    <SelectContent>
                      {getFilteredCargos(newUser.setor || '').map((cargo) => (
                        <SelectItem key={cargo.id} value={cargo.nome}>
                          {cargo.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                )}
                {(newUser.cargo === 'BDR' || newUser.cargo === 'SDR') && (
                  <div className="space-y-2">
                    <Label htmlFor="ramal">Ramal 3C</Label>
                    <Input
                      id="ramal"
                      type="number"
                      value={newUser.ramal_3c}
                      onChange={(e) => setNewUser({ ...newUser, ramal_3c: e.target.value })}
                      placeholder="Ex: 1003"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="role">Papel</Label>
                  <Select
                    value={newUser.role}
                    onValueChange={(value: 'admin' | 'editor' | 'leitor') => setNewUser({ ...newUser, role: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="leitor">Leitor</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsCreateDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={createUserMutation.isPending}>
                    {createUserMutation.isPending ? 'Criando...' : 'Criar Usuário'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="usuarios" className="w-full">
          <TabsList>
            <TabsTrigger value="usuarios">Usuários</TabsTrigger>
            <TabsTrigger value="squads">Squads</TabsTrigger>
          </TabsList>
          
          <TabsContent value="usuarios" className="space-y-6">
            {/* Filtros de Usuários */}
            <Card className="bg-card/50 border-border/50">
              <CardContent className="pt-6">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="relative w-full sm:w-1/4">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar por nome ou email..."
                      value={nameFilter}
                      onChange={(e) => setNameFilter(e.target.value)}
                      className="pl-9"
                    />
                  </div>

                  <Select value={setorFilter} onValueChange={setSetorFilter}>
                    <SelectTrigger className="w-full sm:w-1/4">
                      <SelectValue placeholder="Filtrar por Setor" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Setores</SelectItem>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="operacao">Operação</SelectItem>
                      <SelectItem value="administrativo">Administrativo</SelectItem>
                      <SelectItem value="convidado">Convidado</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={cargoFilter} onValueChange={setCargoFilter}>
                    <SelectTrigger className="w-full sm:w-1/4">
                      <SelectValue placeholder="Filtrar por Cargo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Cargos</SelectItem>
                      {cargos.map((cargo) => (
                        <SelectItem key={cargo.id} value={cargo.nome}>
                          {cargo.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-full sm:w-1/4">
                      <SelectValue placeholder="Filtrar por Papel" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos os Papéis</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="leitor">Leitor</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Usuários do Sistema (Equipe Interna) */}
            <Card className="mb-8">
          <CardHeader>
            <CardTitle>Usuários do Sistema</CardTitle>
            <CardDescription>
              Equipe interna da V4 Company com acesso ao sistema ({systemUsers.length} usuários)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Setor</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead>Senioridade</TableHead>
                  <TableHead>Papel</TableHead>
                  <TableHead>Páginas</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {systemUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground">
                      Nenhum usuário interno encontrado
                    </TableCell>
                  </TableRow>
                ) : (
                  systemUsers.map((userItem) => (
                  <TableRow key={userItem.id}>
                    <TableCell className="font-medium">{userItem.name}</TableCell>
                    <TableCell>{userItem.cpf || '-'}</TableCell>
                    <TableCell>{userItem.email}</TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {userItem.setor === 'receita' ? 'Receita' : 
                         userItem.setor === 'operacao' ? 'Operação' : 
                         userItem.setor === 'administrativo' ? 'Administrativo' : 
                         userItem.setor === 'aquisicao' ? 'Aquisição' :
                         userItem.setor === 'convidado' ? 'Convidado' :
                         userItem.setor === 'marketing' ? 'Marketing' :
                         userItem.setor === 'financeiro' ? 'Financeiro' :
                         userItem.setor === 'empresa_inteira' ? 'Empresa Inteira' :
                         userItem.setor || 'Operação'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {userItem.cargo || '-'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2 flex-wrap">
                        {userItem.seniority && (
                          <Badge variant="secondary">
                            {userItem.seniority.charAt(0).toUpperCase() + userItem.seniority.slice(1)}
                          </Badge>
                        )}
                        {userItem.current_level && (
                          <Badge variant="outline">
                            {userItem.current_level.level_name}
                          </Badge>
                        )}
                        {!userItem.seniority && !userItem.current_level && (
                          <span className="text-muted-foreground text-sm">-</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={userItem.isAdmin ? 'default' : 'secondary'}>
                        {userItem.isAdmin ? 'Admin' : 
                         userItem.roles.some(r => r.role === 'editor') ? 'Editor' : 'Leitor'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {getUserPermissionBadge(userItem.user_id)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={userItem.approved ? 'default' : 'destructive'}>
                        {userItem.approved ? 'Aprovado' : 'Pendente'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {format(new Date(userItem.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {!userItem.approved && (
                          <Button 
                            variant="default" 
                            size="sm"
                            onClick={() => approveUserMutation.mutate(userItem.user_id)}
                            disabled={approveUserMutation.isPending}
                          >
                            Aprovar
                          </Button>
                        )}
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleEditUser(userItem)}
                          title="Editar usuário"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleOpenPermissions(userItem)}
                          title="Gerenciar permissões de páginas"
                        >
                          <ShieldCheck className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleChangePassword(userItem)}
                          title="Alterar senha"
                        >
                          <Key className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleConfirmEmail(userItem.user_id)}
                          disabled={confirmEmailMutation.isPending}
                          title="Confirmar email"
                        >
                          <Mail className="h-4 w-4" />
                        </Button>
                        {user?.id !== userItem.user_id && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Excluir usuário</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir o usuário "{userItem.name}"? 
                                  Esta ação não pode ser desfeita.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction
                                  onClick={() => handleDeleteUser(userItem.user_id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Clientes (Acesso Externo) */}
        <Card>
          <CardHeader>
            <CardTitle>Clientes</CardTitle>
            <CardDescription>
              Clientes com acesso externo para visualização de conteúdo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Cliente Vinculado</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      Nenhum cliente com acesso cadastrado
                    </TableCell>
                  </TableRow>
                ) : (
                  clientUsers.map((userItem) => (
                    <TableRow key={userItem.id}>
                      <TableCell className="font-medium">{userItem.name}</TableCell>
                      <TableCell>{userItem.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {userItem.clientName || (userItem.clientId ? 'Vinculado' : 'Sem vínculo')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={userItem.approved ? 'default' : 'destructive'}>
                          {userItem.approved ? 'Aprovado' : 'Pendente'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {format(new Date(userItem.created_at), 'dd/MM/yyyy', { locale: ptBR })}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          {!userItem.approved && (
                            <Button 
                              variant="default" 
                              size="sm"
                              onClick={() => approveUserMutation.mutate(userItem.user_id)}
                              disabled={approveUserMutation.isPending}
                            >
                              Aprovar
                            </Button>
                          )}
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleChangePassword(userItem)}
                            title="Alterar senha"
                          >
                            <Key className="h-4 w-4" />
                          </Button>
                          {user?.id !== userItem.user_id && (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="outline" size="sm">
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Excluir cliente</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Tem certeza que deseja excluir o acesso do cliente "{userItem.name}"? 
                                    Esta ação não pode ser desfeita.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleDeleteUser(userItem.user_id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                  >
                                    Excluir
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Edit User Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Editar Usuário</DialogTitle>
              <DialogDescription>
                Edite as informações do usuário
              </DialogDescription>
            </DialogHeader>
            {editingUser && (
              <form onSubmit={handleUpdateUser} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Nome</Label>
                  <Input
                    id="edit-name"
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({...editFormData, name: e.target.value})}
                    placeholder="Nome completo"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="edit-cpf">CPF</Label>
                  <Input
                    id="edit-cpf"
                    value={editFormData.cpf}
                    onChange={(e) => setEditFormData({...editFormData, cpf: e.target.value})}
                    placeholder="000.000.000-00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-setor">Setor</Label>
                  <Select
                    value={editFormData.setor}
                    onValueChange={(value: 'receita' | 'financeiro' | 'operacao' | 'marketing' | 'empresa_inteira' | 'aquisicao' | 'administrativo' | 'convidado') => setEditFormData({...editFormData, setor: value, cargo: value === 'convidado' ? '' : editFormData.cargo})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="receita">Receita</SelectItem>
                      <SelectItem value="operacao">Operação</SelectItem>
                      <SelectItem value="administrativo">Administrativo</SelectItem>
                      <SelectItem value="convidado">Convidado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {editFormData.setor !== 'convidado' && (
                <div className="space-y-2">
                  <Label htmlFor="edit-cargo">Cargo</Label>
                  <Select
                    value={editFormData.cargo}
                    onValueChange={(value) => setEditFormData({...editFormData, cargo: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione o cargo" />
                    </SelectTrigger>
                    <SelectContent>
                      {getFilteredCargos(editFormData.setor || '').map((cargo) => (
                        <SelectItem key={cargo.id} value={cargo.nome}>
                          {cargo.nome}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                )}
                {(editFormData.cargo === 'BDR' || editFormData.cargo === 'SDR') && (
                  <div className="space-y-2">
                    <Label htmlFor="edit-ramal">Ramal 3C</Label>
                    <Input
                      id="edit-ramal"
                      type="number"
                      value={editFormData.ramal_3c}
                      onChange={(e) => setEditFormData({...editFormData, ramal_3c: e.target.value})}
                      placeholder="Ex: 1003"
                    />
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editFormData.email}
                    onChange={(e) => setEditFormData({...editFormData, email: e.target.value})}
                    placeholder="email@exemplo.com"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-role">Papel</Label>
                  <Select
                    value={editFormData.role}
                    onValueChange={(value: 'admin' | 'editor' | 'leitor') => setEditFormData({...editFormData, role: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="leitor">Leitor</SelectItem>
                      <SelectItem value="editor">Editor</SelectItem>
                      <SelectItem value="admin">Administrador</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsEditDialogOpen(false)}
                  >
                    Cancelar
                  </Button>
                  <Button type="submit" disabled={updateUserMutation.isPending}>
                    {updateUserMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}
                  </Button>
                </div>
              </form>
            )}
          </DialogContent>
        </Dialog>

          </TabsContent>

          <TabsContent value="squads">
            <SquadsManagement />
          </TabsContent>
        </Tabs>

        {/* Change Password Modal */}
        {selectedUserForPasswordChange && (
          <ChangePasswordModal
            isOpen={isChangePasswordOpen}
            onClose={() => {
              setIsChangePasswordOpen(false);
              setSelectedUserForPasswordChange(null);
            }}
            userId={selectedUserForPasswordChange.user_id}
            userName={selectedUserForPasswordChange.name}
            isAdminChangingUserPassword={true}
          />
        )}

        {/* Page Permissions Modal */}
        <UserPagePermissionsModal
          open={isPermissionsModalOpen}
          onOpenChange={(open) => {
            setIsPermissionsModalOpen(open);
            if (!open) setSelectedUserForPermissions(null);
          }}
          user={selectedUserForPermissions}
        />
      </div>
    </div>
  );
}