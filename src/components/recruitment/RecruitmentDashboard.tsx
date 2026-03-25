import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, CalendarDays, Trophy } from "lucide-react";
import type { RecruitmentLead, RecruitmentColumn } from "@/types/recruitment";

interface RecruitmentDashboardProps {
  leads: RecruitmentLead[];
  columns: RecruitmentColumn[];
}

export function RecruitmentDashboard({ leads, columns }: RecruitmentDashboardProps) {
  const getLeadsByColumn = (columnName: string) => {
    const column = columns.find(c => c.name === columnName);
    return column ? leads.filter(l => l.column_id === column.id).length : 0;
  };

  const cadastro = getLeadsByColumn("Cadastro");
  const conexao = getLeadsByColumn("Conexão");
  const entrevista = getLeadsByColumn("Entrevista");
  const ganho = getLeadsByColumn("Ganho");

  const conversionRate = cadastro > 0 ? ((ganho / cadastro) * 100).toFixed(1) : "0.0";

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total de Candidatos</CardTitle>
          <Users className="h-4 w-4 text-emerald-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{cadastro}</div>
          <p className="text-xs text-muted-foreground">Cadastrados no sistema</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Em Conexão</CardTitle>
          <UserCheck className="h-4 w-4 text-orange-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{conexao}</div>
          <p className="text-xs text-muted-foreground">Aguardando contato</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Em Entrevista</CardTitle>
          <CalendarDays className="h-4 w-4 text-purple-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{entrevista}</div>
          <p className="text-xs text-muted-foreground">Processo de seleção</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Contratados</CardTitle>
          <Trophy className="h-4 w-4 text-emerald-600" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{ganho}</div>
          <p className="text-xs text-muted-foreground">Taxa: {conversionRate}%</p>
        </CardContent>
      </Card>
    </div>
  );
}
