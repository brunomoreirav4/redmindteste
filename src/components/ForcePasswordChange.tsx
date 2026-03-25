import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, ShieldAlert } from "lucide-react";

interface ForcePasswordChangeProps {
  userId: string;
  mustChange: boolean;
  onPasswordChanged: () => void;
}

export const ForcePasswordChange = ({ userId, mustChange, onPasswordChanged }: ForcePasswordChangeProps) => {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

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
      const { error } = await supabase.functions.invoke('change-user-password', {
        body: { newPassword }
      });

      if (error) throw error;

      // Mark must_change_password as false
      await (supabase as any)
        .from('profiles')
        .update({ must_change_password: false })
        .eq('user_id', userId);

      toast.success("Senha alterada com sucesso!");
      setNewPassword("");
      setConfirmPassword("");
      onPasswordChanged();
    } catch (error: any) {
      console.error('Erro ao alterar senha:', error);
      toast.error(error.message || "Erro ao alterar senha");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={mustChange} onOpenChange={() => {}}>
      <DialogContent className="sm:max-w-md" onPointerDownOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-destructive" />
            <DialogTitle>Redefinição de Senha Obrigatória</DialogTitle>
          </div>
          <DialogDescription>
            Sua senha foi redefinida pelo administrador. Por segurança, você precisa criar uma nova senha antes de continuar.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="force-new-password">Nova Senha</Label>
            <Input
              id="force-new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              disabled={loading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="force-confirm-password">Confirmar Nova Senha</Label>
            <Input
              id="force-confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirme a nova senha"
              required
              disabled={loading}
            />
          </div>

          <DialogFooter>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Alterando...
                </>
              ) : (
                "Definir Nova Senha"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
