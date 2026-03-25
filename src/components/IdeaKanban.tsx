import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, User, Calendar, Flag, Edit, Trash2, FileText, Image, GripVertical, Building2, Users } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useState } from "react";
import type { IdeaWithProfile } from "@/types/idea";
import { IDEA_STATUS, IDEA_PRIORITY, IDEA_STATUS_COLORS, IDEA_PRIORITY_COLORS } from "@/types/idea";
import { useUpdateIdea, useDeleteIdea } from "@/hooks/useIdeas";
import { EditIdeaModal } from "./EditIdeaModal";
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCorners,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface IdeaKanbanProps {
  ideas: IdeaWithProfile[];
  canManage: boolean;
  hiddenColumns: string[];
}

interface IdeaCardProps {
  idea: IdeaWithProfile;
  canManage: boolean;
  onEdit: (idea: IdeaWithProfile) => void;
  onDelete: (ideaId: string) => void;
  isDragging?: boolean;
}

const IdeaCard = ({ idea, canManage, onEdit, onDelete, isDragging }: IdeaCardProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({ id: idea.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.5 : 1,
  };

  return (
    <Card 
      ref={setNodeRef} 
      style={style}
      className="bento-card border-0 bg-secondary/40 dark:bg-secondary/30 cursor-pointer"
      onClick={() => onEdit(idea)}
    >
      <CardHeader className="p-4 pb-3">
        <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex items-start gap-2 flex-1 min-w-0">
            {canManage && (
              <div {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing mt-0.5 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                <GripVertical className="h-4 w-4 text-muted-foreground/40" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <CardTitle className="text-sm font-medium line-clamp-2 break-words leading-snug">{idea.title}</CardTitle>
            </div>
          </div>
          {canManage && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 flex-shrink-0 rounded-lg">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={(e) => { e.stopPropagation(); onEdit(idea); }}>
                  <Edit className="h-4 w-4 mr-2" />Editar
                </DropdownMenuItem>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                      <Trash2 className="h-4 w-4 mr-2" />Excluir
                    </DropdownMenuItem>
                  </AlertDialogTrigger>
                  <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir ideia</AlertDialogTitle>
                      <AlertDialogDescription>
                        Tem certeza que deseja excluir a ideia "{idea.title}"? Esta ação não pode ser desfeita.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction onClick={(e) => { e.stopPropagation(); onDelete(idea.id); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        Excluir
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        {idea.description && (
          <CardDescription className="text-[11px] line-clamp-2 mt-2 break-words leading-relaxed text-muted-foreground/60">{idea.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent className="px-4 pb-4 pt-0 space-y-2.5">
        {/* Badges — flex-wrap with gap for clean alignment */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className={`${IDEA_PRIORITY_COLORS[idea.priority]} border-0 text-[10px]`}>
            <Flag className="h-2.5 w-2.5 flex-shrink-0" />
            {IDEA_PRIORITY[idea.priority]}
          </Badge>
          {idea.client_name && (
            <Badge variant="outline" className="text-[10px] max-w-[120px]">
              <Building2 className="h-2.5 w-2.5 flex-shrink-0" />
              <span className="truncate">{idea.client_name}</span>
            </Badge>
          )}
          {idea.squad_name && (
            <Badge variant="outline" className="text-[10px] max-w-[100px]">
              <Users className="h-2.5 w-2.5 flex-shrink-0" />
              <span className="truncate">{idea.squad_name}</span>
            </Badge>
          )}
        </div>
        {/* Meta row — user + date */}
        <div className="flex items-center justify-between text-[10px] text-muted-foreground/50 gap-2 pt-1 border-t border-border/20">
          <div className="flex items-center min-w-0 flex-1 gap-1">
            <User className="h-3 w-3 flex-shrink-0" />
            <span className="truncate">{idea.assigned_profile?.name || 'Não atribuído'}</span>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Calendar className="h-3 w-3" />
            <span>{format(new Date(idea.created_at), 'dd/MM', { locale: ptBR })}</span>
          </div>
        </div>
        {idea.expected_completion_date && (
          <div className="text-[10px] text-muted-foreground/50 flex items-center gap-1">
            <Calendar className="h-3 w-3 flex-shrink-0" />
            Prev: {format(new Date(idea.expected_completion_date + 'T12:00:00'), 'dd/MM/yyyy', { locale: ptBR })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const ALL_COLUMNS = [
  { key: 'ideia', title: 'Ideia', color: 'border-gray-200' },
  { key: 'andamento', title: 'Andamento', color: 'border-yellow-200' },
  { key: 'concluido', title: 'Concluído', color: 'border-green-200' },
  { key: 'arquivado', title: 'Arquivado', color: 'border-purple-200' },
] as const;

export const IdeaKanban = ({ ideas, canManage, hiddenColumns }: IdeaKanbanProps) => {
  const [editingIdea, setEditingIdea] = useState<IdeaWithProfile | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const updateIdeaMutation = useUpdateIdea();
  const deleteIdeaMutation = useDeleteIdea();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const visibleColumns = ALL_COLUMNS.filter(col => !hiddenColumns.includes(col.key));

  const getIdeasByStatus = (status: string) => ideas.filter(idea => idea.status === status);

  const handleDragStart = (event: DragStartEvent) => setActiveId(event.active.id as string);

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over || !canManage) return;

    const activeIdVal = active.id as string;
    const overId = over.id as string;
    const idea = ideas.find(i => i.id === activeIdVal);
    if (!idea) return;

    let targetStatus = overId;
    const overIdea = ideas.find(i => i.id === overId);
    if (overIdea) targetStatus = overIdea.status;
    
    const isValidColumn = visibleColumns.some(col => col.key === targetStatus);
    if (isValidColumn && idea.status !== targetStatus) {
      await updateIdeaMutation.mutateAsync({ id: activeIdVal, data: { status: targetStatus as any } });
    }
  };

  const handleDeleteIdea = async (ideaId: string) => {
    if (!canManage) return;
    await deleteIdeaMutation.mutateAsync(ideaId);
  };

  const activeIdea = activeId ? ideas.find(i => i.id === activeId) : null;
  const colCount = visibleColumns.length;

  return (
    <>
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div 
          className="gap-4 h-[calc(100vh-340px)]"
          style={{ display: 'grid', gridTemplateColumns: `repeat(${colCount}, 1fr)` }}
        >
          {visibleColumns.map((column) => {
            const columnIdeas = getIdeasByStatus(column.key);
            return (
              <div key={column.key} className="flex flex-col min-w-0">
                <div className={`border-t-4 ${column.color} bg-card rounded-t-lg p-4 border border-border/50`}>
                  <h3 className="font-semibold text-foreground flex items-center justify-between">
                    <span className="truncate">{column.title}</span>
                    <Badge variant="secondary" className="ml-2 flex-shrink-0">{columnIdeas.length}</Badge>
                  </h3>
                </div>
                <div className="flex-1 bg-muted/30 border-x border-b border-border/50 rounded-b-lg p-3 space-y-3 overflow-y-auto overflow-x-hidden min-h-[100px] kanban-scroll" data-column={column.key}>
                  <SortableContext id={column.key} items={columnIdeas.map(i => i.id)} strategy={verticalListSortingStrategy}>
                    {columnIdeas.map((idea) => (
                      <IdeaCard key={idea.id} idea={idea} canManage={canManage} onEdit={setEditingIdea} onDelete={handleDeleteIdea} />
                    ))}
                    {columnIdeas.length === 0 && (
                      <div className="text-center py-8 text-muted-foreground text-sm">Nenhuma ideia nesta coluna</div>
                    )}
                  </SortableContext>
                </div>
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {activeIdea ? (
            <div className="rotate-3 scale-105">
              <IdeaCard idea={activeIdea} canManage={canManage} onEdit={() => {}} onDelete={() => {}} isDragging />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {editingIdea && (
        <EditIdeaModal idea={editingIdea} isOpen={!!editingIdea} onClose={() => setEditingIdea(null)} />
      )}
    </>
  );
};
