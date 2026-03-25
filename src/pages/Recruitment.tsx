import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Plus, Settings2, Columns } from "lucide-react";
import { RecruitmentKanban } from "@/components/recruitment/RecruitmentKanban";
import { RecruitmentDashboard } from "@/components/recruitment/RecruitmentDashboard";
import { RecruitmentFilters } from "@/components/recruitment/RecruitmentFilters";
import { RecruitmentDetailModal } from "@/components/recruitment/RecruitmentDetailModal";
import { CreateLeadModal } from "@/components/recruitment/CreateLeadModal";
import { CustomFieldsManager } from "@/components/recruitment/CustomFieldsManager";
import { ColumnManager } from "@/components/recruitment/ColumnManager";
import { useRecruitmentColumns, useRecruitmentLeads } from "@/hooks/useRecruitment";
import type { RecruitmentLead } from "@/types/recruitment";

export default function Recruitment() {
  const { data: columns = [] } = useRecruitmentColumns();
  const { data: leads = [] } = useRecruitmentLeads();
  const [selectedLead, setSelectedLead] = useState<RecruitmentLead | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showFieldsManager, setShowFieldsManager] = useState(false);
  const [showColumnManager, setShowColumnManager] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [positionFilter, setPositionFilter] = useState("");

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const matchesSearch = lead.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesPosition = !positionFilter || lead.position?.toLowerCase().includes(positionFilter.toLowerCase());
      return matchesSearch && matchesPosition;
    });
  }, [leads, searchTerm, positionFilter]);

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Pessoas</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Aquisição de <span className="text-primary">Talentos</span></h1>
          <p className="text-sm text-muted-foreground/60 font-normal">Gerencie candidatos e o processo de recrutamento</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowColumnManager(true)}>
            <Columns className="w-4 h-4 mr-2" />
            Gerenciar Colunas
          </Button>
          <Button variant="outline" onClick={() => setShowFieldsManager(true)}>
            <Settings2 className="w-4 h-4 mr-2" />
            Campos Personalizados
          </Button>
          <Button onClick={() => setShowCreateModal(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Novo Candidato
          </Button>
        </div>
      </div>

      <RecruitmentDashboard leads={leads} columns={columns} />

      <RecruitmentFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        positionFilter={positionFilter}
        onPositionFilterChange={setPositionFilter}
      />

      <RecruitmentKanban
        columns={columns}
        leads={filteredLeads}
        onLeadClick={setSelectedLead}
      />

      <RecruitmentDetailModal
        lead={selectedLead}
        open={!!selectedLead}
        onOpenChange={(open) => !open && setSelectedLead(null)}
      />

      <CreateLeadModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
      />

      <CustomFieldsManager
        open={showFieldsManager}
        onOpenChange={setShowFieldsManager}
      />

      <ColumnManager
        open={showColumnManager}
        onOpenChange={setShowColumnManager}
      />
    </div>
  );
}
