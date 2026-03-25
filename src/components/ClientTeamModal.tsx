import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Client } from "@/types/client";
import { useUsers } from "@/hooks/useUsers";
import { useSquads } from "@/hooks/useSquads";
import { Users } from "lucide-react";

interface ClientTeamModalProps {
  client: Client;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export function ClientTeamModal({ client, open, onOpenChange, onUpdate }: ClientTeamModalProps) {
  const { toast } = useToast();
  const { data: users = [] } = useUsers();
  const { squads } = useSquads();
  const [isLoading, setIsLoading] = useState(false);

  const [squadId, setSquadId] = useState(client.squad_id || "");
  const [managerId, setManagerId] = useState(client.manager || "");
  const [trafficManagerId, setTrafficManagerId] = useState(client.traffic_manager_id || "");
  const [coordenadorId, setCoordenadorId] = useState(client.coordenador_id || "");
  const [designId, setDesignId] = useState(client.design_id || "");
  const [socialMediaId, setSocialMediaId] = useState(client.social_media_id || "");
  const [techId, setTechId] = useState(client.tech_id || "");

  useEffect(() => {
    if (open) {
      setSquadId(client.squad_id || "");
      setManagerId(client.manager || "");
      setTrafficManagerId(client.traffic_manager_id || "");
      setCoordenadorId(client.coordenador_id || "");
      setDesignId(client.design_id || "");
      setSocialMediaId(client.social_media_id || "");
      setTechId(client.tech_id || "");
    }
  }, [open, client]);

  const handleSave = async () => {
    setIsLoading(true);
    try {
      // Buscar dados dos usuários selecionados
      const trafficManager = users.find(u => u.user_id === trafficManagerId);
      const coordenador = users.find(u => u.user_id === coordenadorId);
      const design = users.find(u => u.user_id === designId);
      const socialMedia = users.find(u => u.user_id === socialMediaId);
      const tech = users.find(u => u.user_id === techId);

      const { error } = await (supabase as any)
        .from("clients")
        .update({
          squad_id: squadId === "none" ? null : squadId || null,
          manager: managerId === "none" ? null : managerId || null,
          traffic_manager_id: trafficManagerId === "none" ? null : trafficManagerId || null,
          traffic_manager_name: trafficManagerId === "none" ? null : trafficManager?.name || null,
          traffic_manager_email: trafficManagerId === "none" ? null : trafficManager?.email || null,
          coordenador_id: coordenadorId === "none" ? null : coordenadorId || null,
          coordenador_name: coordenadorId === "none" ? null : coordenador?.name || null,
          coordenador_email: coordenadorId === "none" ? null : coordenador?.email || null,
          design_id: designId === "none" ? null : designId || null,
          design_name: designId === "none" ? null : design?.name || null,
          design_email: designId === "none" ? null : design?.email || null,
          social_media_id: socialMediaId === "none" ? null : socialMediaId || null,
          social_media_name: socialMediaId === "none" ? null : socialMedia?.name || null,
          social_media_email: socialMediaId === "none" ? null : socialMedia?.email || null,
          tech_id: techId === "none" ? null : techId || null,
          tech_name: techId === "none" ? null : tech?.name || null,
          tech_email: techId === "none" ? null : tech?.email || null,
        })
        .eq("id", client.id);

      if (error) throw error;

      toast({
        title: "Equipe atualizada",
        description: "Os responsáveis do cliente foram atualizados com sucesso.",
      });

      onUpdate();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating team:", error);
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Equipe do Cliente: {client.name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Squad */}
          <div className="space-y-2">
            <Label htmlFor="squad" className="font-semibold">
              Squad
            </Label>
            <Select value={squadId || "none"} onValueChange={setSquadId}>
              <SelectTrigger id="squad">
                <SelectValue placeholder="Selecione o squad" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {squads?.map((squad) => (
                  <SelectItem key={squad.id} value={squad.id}>
                    {squad.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Gestor de Projeto */}
          <div className="space-y-2">
            <Label htmlFor="manager" className="font-semibold">
              Gestor de Projeto
            </Label>
            <Select value={managerId || "none"} onValueChange={setManagerId}>
              <SelectTrigger id="manager">
                <SelectValue placeholder="Selecione o gestor de projeto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={user.name}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Gestor de Tráfego */}
          <div className="space-y-2">
            <Label htmlFor="traffic-manager" className="font-semibold">
              Gestor de Tráfego
            </Label>
            <Select value={trafficManagerId || "none"} onValueChange={setTrafficManagerId}>
              <SelectTrigger id="traffic-manager">
                <SelectValue placeholder="Selecione o gestor de tráfego" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={user.user_id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Coordenador */}
          <div className="space-y-2">
            <Label htmlFor="coordenador" className="font-semibold">
              Coordenador
            </Label>
            <Select value={coordenadorId || "none"} onValueChange={setCoordenadorId}>
              <SelectTrigger id="coordenador">
                <SelectValue placeholder="Selecione o coordenador" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={user.user_id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Design */}
          <div className="space-y-2">
            <Label htmlFor="design" className="font-semibold">
              Design
            </Label>
            <Select value={designId || "none"} onValueChange={setDesignId}>
              <SelectTrigger id="design">
                <SelectValue placeholder="Selecione o designer" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={user.user_id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Social Media */}
          <div className="space-y-2">
            <Label htmlFor="social-media" className="font-semibold">
              Social Media
            </Label>
            <Select value={socialMediaId || "none"} onValueChange={setSocialMediaId}>
              <SelectTrigger id="social-media">
                <SelectValue placeholder="Selecione o social media" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={user.user_id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Tech */}
          <div className="space-y-2">
            <Label htmlFor="tech" className="font-semibold">
              Tech
            </Label>
            <Select value={techId || "none"} onValueChange={setTechId}>
              <SelectTrigger id="tech">
                <SelectValue placeholder="Selecione o tech" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Nenhum</SelectItem>
                {users.map((user) => (
                  <SelectItem key={user.user_id} value={user.user_id}>
                    {user.name} ({user.email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
