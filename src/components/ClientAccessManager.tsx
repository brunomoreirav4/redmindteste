import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Check, Key, Mail, Loader2, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ClientAccessManagerProps {
  clientId: string;
  clientName: string;
  currentLoginEmail?: string | null;
}

export const ClientAccessManager = ({ 
  clientId, 
  clientName, 
  currentLoginEmail 
}: ClientAccessManagerProps) => {
  const [loginEmail, setLoginEmail] = useState(currentLoginEmail || '');
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);
  const [accessUserEmail, setAccessUserEmail] = useState<string | null>(null);

  useEffect(() => {
    checkClientAccess();
  }, [clientId]);

  const checkClientAccess = async () => {
    setCheckingAccess(true);
    try {
      // Verificar se existe um usuário vinculado a este cliente
      const { data: clientUser } = await (supabase as any)
        .from('client_users')
        .select(`
          user_id,
          profiles:user_id (
            email
          )
        `)
        .eq('client_id', clientId)
        .single();

      if (clientUser) {
        setHasAccess(true);
        setAccessUserEmail((clientUser as any).profiles?.email || null);
      } else {
        setHasAccess(false);
        setAccessUserEmail(null);
      }
    } catch (error) {
      setHasAccess(false);
      setAccessUserEmail(null);
    } finally {
      setCheckingAccess(false);
    }
  };

  const handleUpdateEmail = async () => {
    if (!loginEmail || !loginEmail.trim()) {
      toast.error("Por favor, insira um email válido");
      return;
    }

    setLoading(true);
    try {
      const { error } = await (supabase as any)
        .from('clients')
        .update({ login_email: loginEmail.trim().toLowerCase() })
        .eq('id', clientId);

      if (error) throw error;

      toast.success("Email de login atualizado!");
    } catch (error: any) {
      console.error('Erro ao atualizar email:', error);
      toast.error(error.message || "Erro ao atualizar email");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAccess = async () => {
    if (!loginEmail || !loginEmail.trim()) {
      toast.error("Por favor, configure o email de login primeiro");
      return;
    }

    setLoading(true);
    try {
      // Senha padrão para todos os clientes
      const defaultPassword = 'Cliente@123';
      
      // Criar usuário via edge function
      const { data, error } = await supabase.functions.invoke('create-user', {
        body: {
          email: loginEmail.trim().toLowerCase(),
          password: defaultPassword,
          name: clientName,
          role: 'cliente',
          clientId
        }
      });

      if (error) throw error;

      // Mostrar a senha padrão
      toast.success(
        `Acesso criado com sucesso!`,
        { 
          duration: 10000,
          description: `Senha padrão: ${defaultPassword} - O cliente poderá alterá-la após o primeiro login.`
        }
      );
      
      await checkClientAccess();
    } catch (error: any) {
      console.error('Erro ao criar acesso:', error);
      toast.error(error.message || "Erro ao criar acesso do cliente");
    } finally {
      setLoading(false);
    }
  };

  if (checkingAccess) {
    return (
      <Card>
        <CardContent className="py-6 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {hasAccess && (
        <Badge className="bg-green-600">
          <Check className="h-3 w-3 mr-1" />
          Acesso Ativo
        </Badge>
      )}
      {hasAccess ? (
        <div className="space-y-3">
          <div className="p-4 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
            <div className="flex items-start gap-3">
              <Check className="h-5 w-5 text-green-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  Cliente possui acesso à plataforma
                </p>
                {accessUserEmail && (
                  <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                    Email: {accessUserEmail}
                  </p>
                )}
                <p className="text-xs text-green-600 dark:text-green-400 mt-2">
                  O cliente pode fazer login e aprovar criativos de social media
                </p>
              </div>
            </div>
          </div>

          {loginEmail && loginEmail !== accessUserEmail && (
            <div className="p-3 bg-yellow-50 dark:bg-yellow-950 border border-yellow-200 dark:border-yellow-800 rounded-lg">
              <p className="text-sm text-yellow-800 dark:text-yellow-200">
                ⚠️ Email de login configurado ({loginEmail}) é diferente do email do acesso atual
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="login-email" className="flex items-center gap-2">
              <Mail className="h-4 w-4" />
              Email de Login
            </Label>
            <div className="flex gap-2">
              <Input
                id="login-email"
                type="email"
                placeholder="cliente@empresa.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                disabled={loading}
              />
              <Button
                variant="outline"
                onClick={handleUpdateEmail}
                disabled={loading || loginEmail === currentLoginEmail}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Salvar"
                )}
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Email que o cliente usará para fazer login
            </p>
          </div>

          <Button
            onClick={handleCreateAccess}
            disabled={loading || !loginEmail}
            className="w-full"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <UserPlus className="h-4 w-4 mr-2" />
            )}
            Criar Acesso para Cliente
          </Button>

          <div className="p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
            <p className="text-sm text-blue-900 dark:text-blue-100 font-medium mb-1">
              ℹ️ Senha padrão para todos os clientes
            </p>
            <p className="text-sm text-blue-800 dark:text-blue-200">
              Ao criar o acesso, a senha padrão <strong>Cliente@123</strong> será definida. 
              O cliente poderá alterá-la no primeiro acesso.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
