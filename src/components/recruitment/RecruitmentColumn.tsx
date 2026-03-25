import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { RecruitmentCard } from "./RecruitmentCard";
import type { RecruitmentLead, RecruitmentColumn } from "@/types/recruitment";

interface RecruitmentColumnProps {
  column: RecruitmentColumn;
  leads: RecruitmentLead[];
  onLeadClick: (lead: RecruitmentLead) => void;
}

export function RecruitmentColumn({ column, leads, onLeadClick }: RecruitmentColumnProps) {
  const { setNodeRef } = useDroppable({
    id: column.id,
  });

  return (
    <div className="flex flex-col min-w-[320px] w-80 h-full max-h-full">
      <div 
        className="p-3 rounded-xl mb-3 font-semibold text-white"
        style={{ backgroundColor: column.color }}
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-white text-sm truncate">{column.name}</h3>
          <span className="text-[10px] text-white/70 flex-shrink-0 tabular-nums">{leads.length} candidatos</span>
        </div>
      </div>

      <div
        ref={setNodeRef}
        className="flex-1 overflow-y-auto overflow-x-hidden space-y-2 p-2 bg-secondary/20 rounded-xl kanban-scroll min-h-[100px]"
      >
        <SortableContext
          items={leads.map(lead => lead.id)}
          strategy={verticalListSortingStrategy}
        >
          {leads.map(lead => (
            <RecruitmentCard
              key={lead.id}
              lead={lead}
              onClick={() => onLeadClick(lead)}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
}
