import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Pencil, Trash2, Users } from "lucide-react";
import { useSquads } from "@/hooks/useSquads";
import { SquadModal } from "@/components/SquadModal";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { SquadWithMembers } from "@/types/squad";

export function SquadsManagement() {
  const { squadsWithMembers, isLoading, createSquad, updateSquad, deleteSquad } = useSquads();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSquad, setSelectedSquad] = useState<SquadWithMembers | undefined>();
  const [squadToDelete, setSquadToDelete] = useState<string | null>(null);

  const handleCreate = () => {
    setSelectedSquad(undefined);
    setIsModalOpen(true);
  };

  const handleEdit = (squad: SquadWithMembers) => {
    setSelectedSquad(squad);
    setIsModalOpen(true);
  };

  const handleSave = async (data: { name: string; description?: string; member_ids: string[] }) => {
    if (selectedSquad) {
      await updateSquad.mutateAsync({
        id: selectedSquad.id,
        data,
      });
    } else {
      await createSquad.mutateAsync(data);
    }
  };

  const handleDelete = async () => {
    if (squadToDelete) {
      await deleteSquad.mutateAsync(squadToDelete);
      setSquadToDelete(null);
    }
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground">Carregando squads...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Squads</h2>
          <p className="text-muted-foreground">
            Gerencie os squads e seus membros
          </p>
        </div>
        <Button onClick={handleCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Novo Squad
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {squadsWithMembers?.map((squad) => (
          <Card key={squad.id}>
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    {squad.name}
                  </CardTitle>
                  {squad.description && (
                    <CardDescription className="mt-2">
                      {squad.description}
                    </CardDescription>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleEdit(squad)}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setSquadToDelete(squad.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Membros:</span>
                  <Badge variant="secondary">{squad.members.length}</Badge>
                </div>
                {squad.members.length > 0 && (
                  <div className="space-y-1 mt-3">
                    {squad.members.map((member) => (
                      <div
                        key={member.user_id}
                        className="text-xs text-muted-foreground p-2 bg-muted/50 rounded"
                      >
                        {member.name}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}

        {(!squadsWithMembers || squadsWithMembers.length === 0) && (
          <Card className="col-span-full">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Users className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">
                Nenhum squad cadastrado ainda.
                <br />
                Clique em "Novo Squad" para começar.
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      <SquadModal
        squad={selectedSquad}
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onSave={handleSave}
      />

      <AlertDialog open={!!squadToDelete} onOpenChange={() => setSquadToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deletar Squad</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja deletar este squad? Esta ação não pode ser desfeita.
              Os membros não serão deletados, apenas a vinculação ao squad.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>
              Deletar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
