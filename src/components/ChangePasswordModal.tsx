import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

interface ChangePasswordModalProps {
  // Novo formato (para clientes)
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  // Formato antigo (para admins e usuários)
  isOpen?: boolean;
  onClose?: () => void;
  userId?: string;
  userName?: string;
  isAdminChangingUserPassword?: boolean;
}

export const ChangePasswordModal = ({ 
  open, 
  onOpenChange,
  isOpen,
  onClose,
  userId,
  userName,
  isAdminChangingUserPassword = false
}: ChangePasswordModalProps) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Suportar ambos os formatos de props
  const modalOpen = open ?? isOpen ?? false;
  const handleOpenChange = (value: boolean) => {
    if (onOpenChange) onOpenChange(value);
    if (onClose && !value) onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error("As senhas não coincidem");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("A nova senha deve ter pelo menos 6 caracteres");
      return;
    }

    setLoading(true);
    try {
      // Chamar a edge function para alterar a senha
      const { error } = await supabase.functions.invoke('change-user-password', {
        body: {
          userId: isAdminChangingUserPassword ? userId : undefined,
          newPassword
        }
      });

      if (error) throw error;

      const successMessage = isAdminChangingUserPassword 
        ? `Senha de ${userName} alterada com sucesso!`
        : "Senha alterada com sucesso!";
      
      toast.success(successMessage);
      handleOpenChange(false);
      
      // Limpar os campos
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      toast.error(error.message || "Erro ao alterar senha");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={modalOpen} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isAdminChangingUserPassword ? `Alterar Senha de ${userName}` : "Alterar Senha"}
          </DialogTitle>
          <DialogDescription>
            {isAdminChangingUserPassword 
              ? `Defina uma nova senha para ${userName}`
              : "Digite sua nova senha abaixo"
            }
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="new-password">Nova Senha</Label>
            <Input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Digite a nova senha"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirmar Nova Senha</Label>
            <Input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirme a nova senha"
              required
              disabled={loading}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Alterando...
                </>
              ) : (
                "Alterar Senha"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
