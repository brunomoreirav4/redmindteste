import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { Trash2, Upload, ExternalLink, MessageCircle, Linkedin, Folder, Link as LinkIcon } from "lucide-react";
import type { RecruitmentLead } from "@/types/recruitment";
import { useUpdateLead, useDeleteLead, useLeadFiles, useUploadFile, useDeleteFile, useCustomFields } from "@/hooks/useRecruitment";
import { Card, CardContent } from "@/components/ui/card";

interface RecruitmentDetailModalProps {
  lead: RecruitmentLead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function RecruitmentDetailModal({ lead, open, onOpenChange }: RecruitmentDetailModalProps) {
  const [formData, setFormData] = useState<Partial<RecruitmentLead>>({});
  const updateLead = useUpdateLead();
  const deleteLead = useDeleteLead();
  const uploadFile = useUploadFile();
  const deleteFile = useDeleteFile();
  const { data: files } = useLeadFiles(lead?.id || "");
  const { data: customFields } = useCustomFields();

  useEffect(() => {
    if (lead) {
      setFormData(lead);
    }
  }, [lead]);

  if (!lead) return null;

  const handleSave = () => {
    updateLead.mutate(
      { id: lead.id, updates: formData },
      {
        onSuccess: () => {
          onOpenChange(false);
        },
      }
    );
  };

  const handleDelete = () => {
    if (confirm("Tem certeza que deseja excluir este candidato?")) {
      deleteLead.mutate(lead.id, {
        onSuccess: () => {
          onOpenChange(false);
        },
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile.mutate({ leadId: lead.id, file });
    }
  };

  const openWhatsApp = () => {
    if (lead.phone) {
      const cleanPhone = lead.phone.replace(/\D/g, '');
      window.open(`https://wa.me/55${cleanPhone}`, '_blank');
    }
  };

  const handleCustomFieldChange = (fieldName: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      custom_data: {
        ...prev.custom_data,
        [fieldName]: value,
      },
    }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span>Detalhes do Candidato</span>
            <div className="flex gap-2">
              {lead.phone && (
                <Button size="sm" variant="outline" onClick={openWhatsApp}>
                  <MessageCircle className="w-4 h-4 mr-2" />
                  WhatsApp
                </Button>
              )}
              <Button size="sm" variant="destructive" onClick={handleDelete}>
                <Trash2 className="w-4 h-4 mr-2" />
                Excluir
              </Button>
            </div>
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="info">Informações</TabsTrigger>
            <TabsTrigger value="custom">Campos Personalizados</TabsTrigger>
            <TabsTrigger value="links">Links</TabsTrigger>
            <TabsTrigger value="files">Arquivos</TabsTrigger>
          </TabsList>

          <TabsContent value="info" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Nome</Label>
                <Input
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>Cargo Pretendido</Label>
                <Input
                  value={formData.position || ""}
                  onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                />
              </div>
              <div>
                <Label>Pretensão Salarial</Label>
                <Input
                  type="number"
                  value={formData.salary_expectation || ""}
                  onChange={(e) => setFormData({ ...formData, salary_expectation: Number(e.target.value) })}
                />
              </div>
            </div>

            <div>
              <Label>Observações</Label>
              <Textarea
                rows={5}
                value={formData.notes || ""}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Anotações sobre conversas, entrevistas, etc..."
              />
            </div>

            <Button onClick={handleSave}>Salvar Alterações</Button>
          </TabsContent>

          <TabsContent value="custom" className="space-y-4">
            {customFields && customFields.length > 0 ? (
              <>
                {customFields.map((field) => (
                  <div key={field.id}>
                    <Label>{field.field_name}</Label>
                    {field.field_type === 'textarea' ? (
                      <Textarea
                        value={formData.custom_data?.[field.field_name] || ""}
                        onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
                      />
                    ) : field.field_type === 'number' ? (
                      <Input
                        type="number"
                        value={formData.custom_data?.[field.field_name] || ""}
                        onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
                      />
                    ) : field.field_type === 'date' ? (
                      <Input
                        type="date"
                        value={formData.custom_data?.[field.field_name] || ""}
                        onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
                      />
                    ) : (
                      <Input
                        value={formData.custom_data?.[field.field_name] || ""}
                        onChange={(e) => handleCustomFieldChange(field.field_name, e.target.value)}
                      />
                    )}
                  </div>
                ))}
                <Button onClick={handleSave}>Salvar Campos Personalizados</Button>
              </>
            ) : (
              <p className="text-muted-foreground text-sm">Nenhum campo personalizado configurado</p>
            )}
          </TabsContent>

          <TabsContent value="links" className="space-y-4">
            <div className="space-y-4">
              <div>
                <Label className="flex items-center gap-2">
                  <Linkedin className="w-4 h-4" />
                  LinkedIn
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={formData.linkedin_url || ""}
                    onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                    placeholder="https://linkedin.com/in/..."
                  />
                  {formData.linkedin_url && (
                    <Button size="icon" variant="outline" onClick={() => window.open(formData.linkedin_url, '_blank')}>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <Folder className="w-4 h-4" />
                  Portfólio
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={formData.portfolio_url || ""}
                    onChange={(e) => setFormData({ ...formData, portfolio_url: e.target.value })}
                    placeholder="https://..."
                  />
                  {formData.portfolio_url && (
                    <Button size="icon" variant="outline" onClick={() => window.open(formData.portfolio_url, '_blank')}>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>

              <div>
                <Label className="flex items-center gap-2">
                  <LinkIcon className="w-4 h-4" />
                  Google Drive
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={formData.drive_url || ""}
                    onChange={(e) => setFormData({ ...formData, drive_url: e.target.value })}
                    placeholder="https://drive.google.com/..."
                  />
                  {formData.drive_url && (
                    <Button size="icon" variant="outline" onClick={() => window.open(formData.drive_url, '_blank')}>
                      <ExternalLink className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>

              <Button onClick={handleSave}>Salvar Links</Button>
            </div>
          </TabsContent>

          <TabsContent value="files" className="space-y-4">
            <div>
              <Label htmlFor="file-upload" className="cursor-pointer">
                <div className="border-2 border-dashed rounded-lg p-8 text-center hover:bg-muted/50 transition-colors">
                  <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Clique para fazer upload</p>
                </div>
              </Label>
              <Input
                id="file-upload"
                type="file"
                className="hidden"
                onChange={handleFileUpload}
              />
            </div>

            <div className="space-y-2">
              {files?.map((file) => (
                <Card key={file.id}>
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <LinkIcon className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="font-medium text-sm">{file.file_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {file.file_size ? `${(file.file_size / 1024).toFixed(2)} KB` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="icon"
                        variant="outline"
                        onClick={() => window.open(file.file_url, '_blank')}
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="destructive"
                        onClick={() => deleteFile.mutate({ id: file.id, fileUrl: file.file_url, leadId: lead.id })}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
