import { useState } from 'react';
import { ClientNode, NodeType } from '@/types/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { ChevronRight, Folder, Link as LinkIcon, FileText, Plus, Trash2, Edit, ExternalLink } from 'lucide-react';
import { useCreateClientNode, useUpdateClientNode, useDeleteClientNode } from '@/hooks/useClientNodes';
import { cn } from '@/lib/utils';
import { ClientNodeViewer } from './ClientNodeViewer';

interface ClientNodeTreeProps {
  nodes: ClientNode[];
  clientId: string;
}

interface NodeFormData {
  title: string;
  icon: string;
  node_type: NodeType;
  content: string;
  parent_id: string | null;
}

const NodeIcon = ({ type, icon }: { type: NodeType; icon: string | null }) => {
  if (icon) return <span className="text-lg">{icon}</span>;
  
  switch (type) {
    case 'pasta':
      return <Folder className="h-4 w-4 text-yellow-600" />;
    case 'link':
      return <LinkIcon className="h-4 w-4 text-blue-600" />;
    case 'pagina':
      return <FileText className="h-4 w-4 text-gray-600" />;
  }
};

const TreeNode = ({ 
  node, 
  clientId,
  onEdit,
  onDelete,
  onViewPage
}: { 
  node: ClientNode; 
  clientId: string;
  onEdit: (node: ClientNode) => void;
  onDelete: (nodeId: string) => void;
  onViewPage: (nodeId: string) => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const hasChildren = node.children && node.children.length > 0;

  const handleClick = () => {
    if (node.node_type === 'link' && node.content?.url) {
      window.open(node.content.url, '_blank');
    } else if (node.node_type === 'pagina') {
      onViewPage(node.id);
    } else if (hasChildren) {
      setIsOpen(!isOpen);
    }
  };

  return (
    <div className="select-none">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <div className="flex items-center gap-2 py-1 px-2 rounded hover:bg-accent/50 group">
          {hasChildren && (
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0"
              >
                <ChevronRight className={cn(
                  "h-4 w-4 transition-transform",
                  isOpen && "rotate-90"
                )} />
              </Button>
            </CollapsibleTrigger>
          )}
          
          {!hasChildren && <div className="w-6" />}
          
          <div 
            className="flex items-center gap-2 flex-1 cursor-pointer"
            onClick={handleClick}
          >
            <NodeIcon type={node.node_type} icon={node.icon} />
            <span className="text-sm">{node.title}</span>
            {node.node_type === 'link' && (
              <ExternalLink className="h-3 w-3 text-muted-foreground" />
            )}
          </div>

          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0"
              onClick={(e) => {
                e.stopPropagation();
                onEdit(node);
              }}
            >
              <Edit className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(node.id);
              }}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>

        {hasChildren && (
          <CollapsibleContent>
            <div className="ml-6 border-l pl-2">
              {node.children!.map(child => (
                <TreeNode 
                  key={child.id} 
                  node={child} 
                  clientId={clientId}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onViewPage={onViewPage}
                />
              ))}
            </div>
          </CollapsibleContent>
        )}
      </Collapsible>
    </div>
  );
};

export const ClientNodeTree = ({ nodes, clientId }: ClientNodeTreeProps) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<ClientNode | null>(null);
  const [viewingNodeId, setViewingNodeId] = useState<string | null>(null);
  const [formData, setFormData] = useState<NodeFormData>({
    title: '',
    icon: '',
    node_type: 'pagina',
    content: '',
    parent_id: null,
  });

  const createNode = useCreateClientNode();
  const updateNode = useUpdateClientNode();
  const deleteNode = useDeleteClientNode();

  const handleOpenModal = (node?: ClientNode) => {
    if (node) {
      setEditingNode(node);
      setFormData({
        title: node.title,
        icon: node.icon || '',
        node_type: node.node_type,
        content: typeof node.content === 'object' 
          ? node.content.url || node.content.text || JSON.stringify(node.content, null, 2)
          : node.content || '',
        parent_id: node.parent_id,
      });
    } else {
      setEditingNode(null);
      setFormData({
        title: '',
        icon: '',
        node_type: 'pagina',
        content: '',
        parent_id: null,
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingNode(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const content = formData.node_type === 'link' 
      ? { url: formData.content }
      : formData.node_type === 'pagina'
      ? { text: formData.content }
      : {};

    if (editingNode) {
      await updateNode.mutateAsync({
        id: editingNode.id,
        data: {
          title: formData.title,
          icon: formData.icon || null,
          node_type: formData.node_type,
          content,
          parent_id: formData.parent_id,
        },
      });
    } else {
      await createNode.mutateAsync({
        client_id: clientId,
        title: formData.title,
        icon: formData.icon || undefined,
        node_type: formData.node_type,
        content,
        parent_id: formData.parent_id || null,
      });
    }

    handleCloseModal();
  };

  const handleDelete = async (nodeId: string) => {
    if (confirm('Tem certeza que deseja deletar este nó e seus filhos?')) {
      await deleteNode.mutateAsync({ id: nodeId, clientId });
    }
  };

  // Função recursiva para coletar todos os nós em lista plana (para select de parent)
  const flattenNodes = (nodes: ClientNode[], exclude?: string): ClientNode[] => {
    let result: ClientNode[] = [];
    nodes.forEach(node => {
      if (node.id !== exclude) {
        result.push(node);
        if (node.children) {
          result = [...result, ...flattenNodes(node.children, exclude)];
        }
      }
    });
    return result;
  };

  const allNodes = flattenNodes(nodes, editingNode?.id);

  if (viewingNodeId) {
    return (
      <ClientNodeViewer
        nodeId={viewingNodeId}
        onBack={() => setViewingNodeId(null)}
      />
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Árvore de Conteúdo</h3>
        <Button onClick={() => handleOpenModal()} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Novo Nó
        </Button>
      </div>

      <div className="border rounded-lg p-4 bg-card">
        {nodes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            Nenhum conteúdo ainda. Clique em "Novo Nó" para começar.
          </p>
        ) : (
          nodes.map(node => (
            <TreeNode
              key={node.id}
              node={node}
              clientId={clientId}
              onEdit={handleOpenModal}
              onDelete={handleDelete}
              onViewPage={setViewingNodeId}
            />
          ))
        )}
      </div>

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingNode ? 'Editar Nó' : 'Novo Nó'}
            </DialogTitle>
            <DialogDescription>
              {editingNode 
                ? 'Atualize as informações do nó' 
                : 'Crie uma nova pasta, link ou página na árvore de conteúdo'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  required
                  placeholder="Nome do nó"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="icon">Ícone (emoji)</Label>
                <Input
                  id="icon"
                  value={formData.icon}
                  onChange={(e) => setFormData({ ...formData, icon: e.target.value })}
                  placeholder="📁"
                  maxLength={2}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="node_type">Tipo *</Label>
                <Select
                  value={formData.node_type}
                  onValueChange={(value: NodeType) => setFormData({ ...formData, node_type: value })}
                >
                  <SelectTrigger id="node_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pasta">📁 Pasta</SelectItem>
                    <SelectItem value="link">🔗 Link</SelectItem>
                    <SelectItem value="pagina">📄 Página</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="parent_id">Pasta Pai</Label>
                <Select
                  value={formData.parent_id || 'root'}
                  onValueChange={(value) => setFormData({ 
                    ...formData, 
                    parent_id: value === 'root' ? null : value 
                  })}
                >
                  <SelectTrigger id="parent_id">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="root">🏠 Raiz</SelectItem>
                    {allNodes
                      .filter(n => n.node_type === 'pasta')
                      .map(node => (
                        <SelectItem key={node.id} value={node.id}>
                          {node.icon || '📁'} {node.title}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">
                {formData.node_type === 'link' ? 'URL *' : 'Conteúdo'}
              </Label>
              {formData.node_type === 'link' ? (
                <Input
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="https://..."
                  type="url"
                  required={formData.node_type === 'link'}
                />
              ) : (
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Conteúdo da página..."
                  rows={6}
                />
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleCloseModal}>
                Cancelar
              </Button>
              <Button type="submit">
                {editingNode ? 'Atualizar' : 'Criar'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
