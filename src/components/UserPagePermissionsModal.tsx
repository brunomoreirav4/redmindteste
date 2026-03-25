import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Lock, Unlock, ShieldCheck, Loader2 } from "lucide-react";
import { usePageSettings } from "@/hooks/usePageSettings";
import { useUserPagePermission, useUpdateUserPagePermission } from "@/hooks/useUserPagePermissions";

interface UserPagePermissionsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  user: {
    user_id: string;
    name: string;
    email: string;
    isAdmin?: boolean;
  } | null;
}

export const UserPagePermissionsModal = ({
  open,
  onOpenChange,
  user,
}: UserPagePermissionsModalProps) => {
  const { data: pages, isLoading: pagesLoading } = usePageSettings();
  const {
    data: permission,
    isLoading: permissionLoading,
    error: permissionError,
  } = useUserPagePermission(user?.user_id);
  const updatePermission = useUpdateUserPagePermission();

  const [hasAllPagesAccess, setHasAllPagesAccess] = useState(true);
  const [selectedPages, setSelectedPages] = useState<string[]>([]);

  // Initialize state when permission data loads
  useEffect(() => {
    if (permission) {
      setHasAllPagesAccess(permission.has_all_pages_access);
      setSelectedPages(permission.allowed_pages || []);
    } else if (!permissionLoading && user) {
      // Default to all access for new users
      setHasAllPagesAccess(true);
      setSelectedPages([]);
    }
  }, [permission, permissionLoading, user]);

  const handlePageToggle = (pageKey: string) => {
    setSelectedPages((prev) =>
      prev.includes(pageKey) ? prev.filter((p) => p !== pageKey) : [...prev, pageKey]
    );
  };

  const handleSelectAll = () => {
    if (pages) {
      setSelectedPages(pages.map((p) => p.page_key));
    }
  };

  const handleDeselectAll = () => {
    setSelectedPages([]);
  };

  const handleSave = async () => {
    if (!user) return;

    await updatePermission.mutateAsync({
      userId: user.user_id,
      hasAllPagesAccess,
      allowedPages: hasAllPagesAccess ? [] : selectedPages,
    });

    onOpenChange(false);
  };

  const isMissingTable =
    typeof permissionError === "object" &&
    permissionError !== null &&
    "code" in permissionError &&
    (permissionError as any).code === "PGRST205";

  const isLoading = pagesLoading || permissionLoading;
  const visiblePages = pages?.filter((p) => p.is_visible) || [];

  // Group pages by category (based on first word or custom logic)
  const groupedPages = visiblePages.reduce((acc, page) => {
    const category = "Todas as Páginas"; // Could be enhanced to group by actual categories
    if (!acc[category]) acc[category] = [];
    acc[category].push(page);
    return acc;
  }, {} as Record<string, typeof visiblePages>);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-primary" />
            Permissões de Páginas
          </DialogTitle>
          <DialogDescription>
            {user ? (
              <>
                Configure quais páginas <span className="font-medium">{user.name}</span> pode acessar
              </>
            ) : (
              "Selecione um usuário"
            )}
          </DialogDescription>
        </DialogHeader>

        {isMissingTable && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-sm">
            Este recurso não está ativo porque a tabela <code className="font-mono">user_page_permissions</code> ainda
            não existe no seu backend externo.
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden flex flex-col gap-4">
            {/* Admin Notice */}
            {user?.isAdmin && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-500" />
                <span className="text-sm text-amber-700 dark:text-amber-400">
                  Administradores têm acesso a todas as páginas por padrão.
                </span>
              </div>
            )}

            {/* All Pages Access Toggle */}
            <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center gap-3">
                {hasAllPagesAccess ? (
                  <Unlock className="h-5 w-5 text-green-500" />
                ) : (
                  <Lock className="h-5 w-5 text-orange-500" />
                )}
                <div>
                  <Label className="text-base font-medium">Acesso a Todas as Páginas</Label>
                  <p className="text-sm text-muted-foreground">
                    {hasAllPagesAccess
                      ? "Usuário tem acesso irrestrito a todas as páginas"
                      : "Usuário tem acesso restrito às páginas selecionadas"}
                  </p>
                </div>
              </div>
              <Switch checked={hasAllPagesAccess} onCheckedChange={setHasAllPagesAccess} disabled={user?.isAdmin} />
            </div>

            {/* Pages Selection */}
            {!hasAllPagesAccess && (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {selectedPages.length} de {visiblePages.length} páginas selecionadas
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={handleSelectAll}>
                      Selecionar Todas
                    </Button>
                    <Button variant="outline" size="sm" onClick={handleDeselectAll}>
                      Desmarcar Todas
                    </Button>
                  </div>
                </div>

                <Separator />

                <ScrollArea className="h-[300px] pr-4">
                  <div className="space-y-4">
                    {Object.entries(groupedPages).map(([category, categoryPages]) => (
                      <div key={category}>
                        <h4 className="font-medium text-sm text-muted-foreground mb-3">{category}</h4>
                        <div className="grid grid-cols-2 gap-2">
                          {categoryPages.map((page) => (
                            <label
                              key={page.id}
                              className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                                selectedPages.includes(page.page_key)
                                  ? "bg-primary/5 border-primary/30"
                                  : "bg-card hover:bg-muted/50 border-border"
                              }`}
                            >
                              <Checkbox
                                checked={selectedPages.includes(page.page_key)}
                                onCheckedChange={() => handlePageToggle(page.page_key)}
                              />
                              <div className="flex-1 min-w-0">
                                <span className="text-sm font-medium truncate block">{page.display_name}</span>
                                <span className="text-xs text-muted-foreground truncate block">/{page.page_key}</span>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </>
            )}

            {/* Summary */}
            {!hasAllPagesAccess && selectedPages.length > 0 && (
              <div className="border-t pt-3">
                <p className="text-xs text-muted-foreground mb-2">Páginas com acesso:</p>
                <div className="flex flex-wrap gap-1">
                  {selectedPages.slice(0, 10).map((pageKey) => {
                    const page = pages?.find((p) => p.page_key === pageKey);
                    return (
                      <Badge key={pageKey} variant="secondary" className="text-xs">
                        {page?.display_name || pageKey}
                      </Badge>
                    );
                  })}
                  {selectedPages.length > 10 && (
                    <Badge variant="outline" className="text-xs">
                      +{selectedPages.length - 10} mais
                    </Badge>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={updatePermission.isPending || isLoading || isMissingTable}>
            {updatePermission.isPending ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar Permissões"
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
