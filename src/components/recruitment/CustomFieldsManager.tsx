import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { useCustomFields, useCreateCustomField, useDeleteCustomField } from "@/hooks/useRecruitment";

interface CustomFieldsManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CustomFieldsManager({ open, onOpenChange }: CustomFieldsManagerProps) {
  const [fieldName, setFieldName] = useState("");
  const [fieldType, setFieldType] = useState<string>("text");
  const { data: customFields } = useCustomFields();
  const createField = useCreateCustomField();
  const deleteField = useDeleteCustomField();

  const handleCreate = () => {
    if (fieldName.trim()) {
      createField.mutate(
        {
          field_name: fieldName,
          field_type: fieldType as any,
          order_index: (customFields?.length || 0) + 1,
          is_active: true,
        },
        {
          onSuccess: () => {
            setFieldName("");
            setFieldType("text");
          },
        }
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Gerenciar Campos Personalizados</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Nome do Campo</Label>
              <Input
                value={fieldName}
                onChange={(e) => setFieldName(e.target.value)}
                placeholder="Ex: Experiência, Habilidades..."
              />
            </div>

            <div>
              <Label>Tipo do Campo</Label>
              <Select value={fieldType} onValueChange={setFieldType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Texto</SelectItem>
                  <SelectItem value="textarea">Texto Longo</SelectItem>
                  <SelectItem value="number">Número</SelectItem>
                  <SelectItem value="date">Data</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={handleCreate} className="w-full">
            Adicionar Campo
          </Button>

          <div className="space-y-2">
            <Label>Campos Configurados</Label>
            {customFields && customFields.length > 0 ? (
              customFields.map((field) => (
                <Card key={field.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-medium">{field.field_name}</p>
                      <p className="text-sm text-muted-foreground">
                        Tipo: {field.field_type}
                      </p>
                    </div>
                    <Button
                      size="icon"
                      variant="destructive"
                      onClick={() => {
                        if (confirm("Excluir este campo?")) {
                          deleteField.mutate(field.id);
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </CardContent>
                </Card>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">Nenhum campo personalizado configurado</p>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
