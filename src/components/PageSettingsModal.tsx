import { useEffect, useState } from "react";
import {
  DEFAULT_SYSTEM_PAGES,
  usePageSettings,
  useSyncMissingPages,
  useUpdatePageSetting,
} from "@/hooks/usePageSettings";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Eye, EyeOff, Edit2, Check, X } from "lucide-react";

interface PageSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const PageSettingsModal = ({ open, onOpenChange }: PageSettingsModalProps) => {
  const { data: pages, isLoading } = usePageSettings();
  const updatePage = useUpdatePageSetting();
  const syncMissingPages = useSyncMissingPages();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [hasAutoSynced, setHasAutoSynced] = useState(false);

  useEffect(() => {
    if (!open) {
      setHasAutoSynced(false);
      return;
    }

    if (!hasAutoSynced && !isLoading && (pages?.length ?? 0) === 0) {
      setHasAutoSynced(true);
      syncMissingPages.mutate(DEFAULT_SYSTEM_PAGES);
    }
  }, [open, hasAutoSynced, isLoading, pages, syncMissingPages]);

  const handleToggleVisibility = (id: string, currentVisibility: boolean) => {
    updatePage.mutate({ id, is_visible: !currentVisibility });
  };

  const handleStartEdit = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const handleSaveEdit = (id: string) => {
    if (editName.trim()) {
      updatePage.mutate({ id, display_name: editName });
      setEditingId(null);
      setEditName("");
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Gerenciar Páginas do Sistema</DialogTitle>
          <DialogDescription>
            Configure a visibilidade e os nomes das páginas que aparecem no menu de navegação.
          </DialogDescription>
        </DialogHeader>

        {isLoading || syncMissingPages.isPending ? (
          <div className="text-center py-8">Carregando...</div>
        ) : pages && pages.length > 0 ? (
          <div className="space-y-4">
            {pages.map((page) => (
              <Card key={page.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      {editingId === page.id ? (
                        <div className="flex items-center gap-2">
                          <Input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="max-w-xs"
                            autoFocus
                          />
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSaveEdit(page.id)}
                          >
                            <Check className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={handleCancelEdit}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <CardTitle className="text-lg">{page.display_name}</CardTitle>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleStartEdit(page.id, page.display_name)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                      <CardDescription className="text-xs mt-1">
                        Chave: {page.page_key}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label htmlFor={`visible-${page.id}`} className="text-sm">
                        {page.is_visible ? (
                          <Eye className="h-4 w-4 text-primary" />
                        ) : (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Label>
                      <Switch
                        id={`visible-${page.id}`}
                        checked={page.is_visible}
                        onCheckedChange={() => handleToggleVisibility(page.id, page.is_visible)}
                      />
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-muted-foreground">Nenhuma página cadastrada ainda.</p>
            <Button
              variant="outline"
              onClick={() => syncMissingPages.mutate(DEFAULT_SYSTEM_PAGES)}
            >
              Criar páginas padrão
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
