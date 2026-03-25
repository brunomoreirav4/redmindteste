import { useNavigate } from "react-router-dom";
import { useClientAuth } from "@/hooks/useClientAuth";
import { Calendar, GraduationCap, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";
import { useState } from "react";

export default function ClientPortal() {
  const navigate = useNavigate();
  const { clientData } = useClientAuth();
  const [showChangePassword, setShowChangePassword] = useState(false);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success("Logout realizado com sucesso");
    navigate("/auth");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto py-8 px-4">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div className="flex items-center gap-4">
            {clientData?.client?.logo_url && (
              <img 
                src={clientData.client.logo_url} 
                alt={clientData.client.name}
                className="h-16 w-16 object-contain rounded-lg bg-white p-2"
              />
            )}
            <div>
              <h1 className="text-3xl font-bold">Portal do Cliente</h1>
              <p className="text-muted-foreground">{clientData?.client?.name}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setShowChangePassword(true)}>
              Alterar Senha
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>

        {/* Cards de Acesso */}
        <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <Card 
            className="cursor-pointer hover:shadow-lg transition-all hover:scale-105 border-2 hover:border-primary"
            onClick={() => navigate("/social-media")}
          >
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <Calendar className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-2xl">Social Media</CardTitle>
                  <CardDescription>
                    Acompanhe o calendário e aprove posts
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Visualize e gerencie suas publicações em redes sociais
              </p>
            </CardContent>
          </Card>

          <Card 
            className="cursor-pointer hover:shadow-lg transition-all hover:scale-105 border-2 hover:border-primary"
            onClick={() => navigate("/courses")}
          >
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <GraduationCap className="h-8 w-8 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-2xl">Cursos</CardTitle>
                  <CardDescription>
                    Acesse seus cursos disponíveis
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Continue seu aprendizado nos cursos disponibilizados
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      <ChangePasswordModal 
        open={showChangePassword}
        onOpenChange={setShowChangePassword}
      />
    </div>
  );
}
