import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useState } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { useCreateColumn, useUpdateColumn, useDeleteColumn, useRecruitmentColumns } from "@/hooks/useRecruitment";
import type { RecruitmentColumn } from "@/types/recruitment";

interface ColumnManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ColumnManager({ open, onOpenChange }: ColumnManagerProps) {
  const { data: columns = [] } = useRecruitmentColumns();
  const createColumn = useCreateColumn();
  const updateColumn = useUpdateColumn();
  const deleteColumn = useDeleteColumn();
  const [newColumn, setNewColumn] = useState({ name: "", color: "#8B5CF6" });
  const [editingColumn, setEditingColumn] = useState<RecruitmentColumn | null>(null);

  const handleCreate = () => {
    if (!newColumn.name.trim()) return;
    
    createColumn.mutate({
      name: newColumn.name,
      color: newColumn.color,
      order_index: columns.length,
    }, {
      onSuccess: () => {
        setNewColumn({ name: "", color: "#8B5CF6" });
      }
    });
  };

  const handleUpdate = (column: RecruitmentColumn, updates: Partial<RecruitmentColumn>) => {
    updateColumn.mutate({ id: column.id, updates });
  };

  const handleDelete = (id: string) => {
    if (confirm("Tem certeza que deseja excluir esta coluna?")) {
      deleteColumn.mutate(id);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerenciar Colunas do Funil</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Create New Column */}
          <div className="border rounded-lg p-4 space-y-3">
            <h3 className="font-semibold">Nova Coluna</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Nome da Coluna</Label>
                <Input
                  value={newColumn.name}
                  onChange={(e) => setNewColumn({ ...newColumn, name: e.target.value })}
                  placeholder="Ex: Novo, Conexão, Entrevista"
                />
              </div>
              <div>
                <Label>Cor</Label>
                <Input
                  type="color"
                  value={newColumn.color}
                  onChange={(e) => setNewColumn({ ...newColumn, color: e.target.value })}
                />
              </div>
            </div>
            <Button onClick={handleCreate} className="w-full">
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Coluna
            </Button>
          </div>

          {/* Existing Columns */}
          <div className="space-y-3">
            <h3 className="font-semibold">Colunas Existentes</h3>
            {columns.map((column) => (
              <div key={column.id} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <GripVertical className="w-4 h-4 text-muted-foreground" />
                  {editingColumn?.id === column.id ? (
                    <div className="flex-1 grid grid-cols-2 gap-2">
                      <Input
                        value={editingColumn.name}
                        onChange={(e) => setEditingColumn({ ...editingColumn, name: e.target.value })}
                        onBlur={() => {
                          handleUpdate(column, { name: editingColumn.name });
                          setEditingColumn(null);
                        }}
                        autoFocus
                      />
                      <Input
                        type="color"
                        value={editingColumn.color}
                        onChange={(e) => {
                          const newColor = e.target.value;
                          setEditingColumn({ ...editingColumn, color: newColor });
                          handleUpdate(column, { color: newColor });
                        }}
                      />
                    </div>
                  ) : (
                    <>
                      <div 
                        className="w-4 h-4 rounded"
                        style={{ backgroundColor: column.color }}
                      />
                      <span 
                        className="flex-1 cursor-pointer"
                        onClick={() => setEditingColumn(column)}
                      >
                        {column.name}
                      </span>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => handleDelete(column.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
