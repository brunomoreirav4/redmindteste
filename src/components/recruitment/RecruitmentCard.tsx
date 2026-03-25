import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { User, Briefcase, DollarSign } from "lucide-react";
import type { RecruitmentLead } from "@/types/recruitment";

interface RecruitmentCardProps {
  lead: RecruitmentLead;
  onClick: () => void;
}

export function RecruitmentCard({ lead, onClick }: RecruitmentCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: lead.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <Card 
        className="cursor-pointer bento-card border-0 bg-secondary/40 dark:bg-secondary/30"
        onClick={onClick}
      >
        <CardContent className="p-4 space-y-2.5">
          {/* Name row */}
          <div className="flex items-center gap-2 min-w-0">
            <User className="w-4 h-4 text-primary flex-shrink-0" />
            <h4 className="font-semibold text-sm truncate flex-1 min-w-0">{lead.name}</h4>
          </div>

          {/* Details */}
          {lead.position && (
            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="w-3 h-3 text-muted-foreground/50 flex-shrink-0" />
              <span className="text-xs text-muted-foreground truncate">{lead.position}</span>
            </div>
          )}

          {lead.salary_expectation && (
            <div className="flex items-center gap-2 min-w-0">
              <DollarSign className="w-3 h-3 text-muted-foreground/50 flex-shrink-0" />
              <span className="text-xs text-muted-foreground">R$ {lead.salary_expectation.toLocaleString()}</span>
            </div>
          )}

          {lead.phone && (
            <Badge variant="outline" className="text-[10px]">
              {lead.phone}
            </Badge>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
