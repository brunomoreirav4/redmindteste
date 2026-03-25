import { useState, useEffect } from "react";
import { usePageSettings, useUpdatePageSetting, useSyncMissingPages, PageSetting, DEFAULT_SYSTEM_PAGES } from "@/hooks/usePageSettings";
import { DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors, DragEndEvent } from '@dnd-kit/core';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy, useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Eye, EyeOff, Pencil, Check, X, GripVertical, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface SortablePageItemProps {
  page: PageSetting;
  index: number;
  editingId: string | null;
  editName: string;
  onStartEdit: (id: string, name: string) => void;
  onSaveEdit: (id: string) => void;
  onCancelEdit: () => void;
  onSetEditName: (name: string) => void;
  onToggleVisibility: (id: string, currentVisibility: boolean) => void;
}

const SortablePageItem = ({
  page,
  index,
  editingId,
  editName,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onSetEditName,
  onToggleVisibility,
}: SortablePageItemProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: page.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    animationDelay: `${index * 30}ms`,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center justify-between px-5 py-4 bg-card rounded-xl transition-all duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 animate-[premium-fade-up_0.4s_ease-out_both]"
    >
      <div className="flex items-center gap-4 flex-1 min-w-0">
        <div
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing touch-none flex-shrink-0"
        >
          <GripVertical className="h-4 w-4 text-muted-foreground/30" />
        </div>

        <div className="flex-shrink-0">
          {page.is_visible ? (
            <Eye className="h-4 w-4 text-primary/70" />
          ) : (
            <EyeOff className="h-4 w-4 text-muted-foreground/30" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          {editingId === page.id ? (
            <div className="flex items-center gap-2">
              <Input
                value={editName}
                onChange={(e) => onSetEditName(e.target.value)}
                className="max-w-xs h-8 text-sm bg-secondary border-none rounded-lg"
                placeholder="Nome da página"
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter") onSaveEdit(page.id);
                  if (e.key === "Escape") onCancelEdit();
                }}
              />
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 rounded-lg"
                onClick={() => onSaveEdit(page.id)}
              >
                <Check className="h-3.5 w-3.5" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 rounded-lg"
                onClick={onCancelEdit}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">
                  {page.display_name}
                </p>
                <p className="text-[11px] text-muted-foreground/30 truncate">
                  /{page.page_key === "dashboard" ? "" : page.page_key}
                </p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                onClick={() => onStartEdit(page.id, page.display_name)}
              >
                <Pencil className="h-3 w-3 text-muted-foreground/50" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center flex-shrink-0 ml-4">
        <Switch
          checked={page.is_visible}
          onCheckedChange={() => onToggleVisibility(page.id, page.is_visible)}
        />
      </div>
    </div>
  );
};

export const PageSettingsManager = () => {
  const { data: pages, isLoading } = usePageSettings();
  const updatePageSetting = useUpdatePageSetting();
  const syncMissingPages = useSyncMissingPages();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [sortedPages, setSortedPages] = useState<PageSetting[]>([]);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    if (pages) {
      setSortedPages([...pages].sort((a, b) => a.display_order - b.display_order));
    }
  }, [pages]);

  const handleSyncPages = async () => {
    try {
      const result = await syncMissingPages.mutateAsync(DEFAULT_SYSTEM_PAGES);
      if (result && result.length > 0) {
        toast.success(`${result.length} página(s) adicionada(s) com sucesso!`);
      } else {
        toast.info('Todas as páginas já estão sincronizadas!');
      }
    } catch (error) {
      console.error('Erro ao sincronizar páginas:', error);
    }
  };

  const handleToggleVisibility = (id: string, currentVisibility: boolean) => {
    updatePageSetting.mutate({ id, is_visible: !currentVisibility });
  };

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const handleSaveEdit = (id: string) => {
    if (editName.trim()) {
      updatePageSetting.mutate(
        { id, display_name: editName.trim() },
        {
          onSuccess: () => {
            setEditingId(null);
            setEditName("");
          },
        }
      );
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedPages.findIndex((p) => p.id === active.id);
      const newIndex = sortedPages.findIndex((p) => p.id === over.id);

      const newOrder = arrayMove(sortedPages, oldIndex, newIndex);
      setSortedPages(newOrder);

      // Atualizar as ordens no banco
      try {
        await Promise.all(
          newOrder.map((page, index) =>
            updatePageSetting.mutateAsync({
              id: page.id,
              display_order: index + 1,
            })
          )
        );
      } catch (error) {
        console.error('Erro ao atualizar ordem:', error);
        setSortedPages(pages || []);
      }
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleSyncPages}
          disabled={syncMissingPages.isPending}
          className="text-xs text-muted-foreground/60 hover:text-foreground rounded-lg h-8 px-3"
        >
          <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${syncMissingPages.isPending ? 'animate-spin' : ''}`} />
          Sincronizar
        </Button>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={sortedPages.map((p) => p.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-2">
            {sortedPages.map((page, index) => (
              <div key={page.id} className="group">
                <SortablePageItem
                  page={page}
                  index={index}
                  editingId={editingId}
                  editName={editName}
                  onStartEdit={handleStartEdit}
                  onSaveEdit={handleSaveEdit}
                  onCancelEdit={handleCancelEdit}
                  onSetEditName={setEditName}
                  onToggleVisibility={handleToggleVisibility}
                />
              </div>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
};
