import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, closestCorners, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useState } from "react";
import { RecruitmentCard } from "./RecruitmentCard";
import { RecruitmentColumn } from "./RecruitmentColumn";
import type { RecruitmentLead, RecruitmentColumn as ColumnType } from "@/types/recruitment";
import { useUpdateLead } from "@/hooks/useRecruitment";

interface RecruitmentKanbanProps {
  columns: ColumnType[];
  leads: RecruitmentLead[];
  onLeadClick: (lead: RecruitmentLead) => void;
}

export function RecruitmentKanban({ columns, leads, onLeadClick }: RecruitmentKanbanProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const updateLead = useUpdateLead();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );
  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) {
      setActiveId(null);
      return;
    }
    const leadId = String(active.id);
    // Prefer the containerId from the sortable metadata (column id)
    const containerId = (over.data?.current as any)?.sortable?.containerId as string | undefined;
    let targetColumnId: string | undefined = containerId;
    // If containerId is not available, only accept over.id if it's a known column id
    if (!targetColumnId && over.id) {
      const overId = String(over.id);
      if (columns.some(c => c.id === overId)) {
        targetColumnId = overId;
      }
    }
    if (!targetColumnId) {
      setActiveId(null);
      return;
    }
    const currentLead = leads.find((l) => l.id === leadId);
    if (currentLead && currentLead.column_id !== targetColumnId) {
      updateLead.mutate({ id: leadId, updates: { column_id: targetColumnId } });
    }
    setActiveId(null);
  };

  const getLeadsByColumn = (columnId: string) => {
    return leads.filter(lead => lead.column_id === columnId);
  };

  const activeLead = activeId ? leads.find(lead => lead.id === activeId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="h-[calc(100vh-280px)] overflow-x-auto overflow-y-hidden pb-2">
        <div className="flex gap-4 min-w-max h-full">
          {columns.map(column => (
            <RecruitmentColumn
              key={column.id}
              column={column}
              leads={getLeadsByColumn(column.id)}
              onLeadClick={onLeadClick}
            />
          ))}
        </div>
      </div>

      <DragOverlay>
        {activeLead && (
          <div className="opacity-50">
            <RecruitmentCard lead={activeLead} onClick={() => {}} />
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
