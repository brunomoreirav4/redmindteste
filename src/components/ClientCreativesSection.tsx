import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Upload, Link, Image, Video, Loader2, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useClientCreatives, useCreateClientCreative, useDeleteClientCreative, uploadCreativeFile } from "@/hooks/useClientCreatives";
import { MediaType, SourceType } from "@/types/creative";
import { toast } from "sonner";

interface ClientCreativesSectionProps {
  clientId: string;
}

export function ClientCreativesSection({ clientId }: ClientCreativesSectionProps) {
  const { data: creatives = [], isLoading } = useClientCreatives(clientId);
  const createCreative = useCreateClientCreative();
  const deleteCreative = useDeleteClientCreative();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [sourceType, setSourceType] = useState<SourceType>('link');
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const resetForm = () => {
    setTitle('');
    setUrl('');
    setDescription('');
    setSourceType('link');
    setMediaType('image');
    setSelectedFile(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      // Detectar tipo de mídia pelo arquivo
      if (file.type.startsWith('video/')) {
        setMediaType('video');
      } else {
        setMediaType('image');
      }
    }
  };

  const handleSubmit = async () => {
    if (!title.trim()) {
      toast.error("Título é obrigatório");
      return;
    }

    if (sourceType === 'link' && !url.trim()) {
      toast.error("URL é obrigatória");
      return;
    }

    if (sourceType === 'upload' && !selectedFile) {
      toast.error("Selecione um arquivo");
      return;
    }

    try {
      setUploading(true);
      
      let finalUrl = url;
      
      if (sourceType === 'upload' && selectedFile) {
        finalUrl = await uploadCreativeFile(selectedFile, clientId);
      }

      await createCreative.mutateAsync({
        client_id: clientId,
        title: title.trim(),
        media_type: mediaType,
        source_type: sourceType,
        url: finalUrl,
        description: description.trim() || undefined,
      });

      toast.success("Criativo adicionado com sucesso!");
      resetForm();
      setIsAddOpen(false);
    } catch (error) {
      console.error('Erro ao adicionar criativo:', error);
      toast.error("Erro ao adicionar criativo");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja excluir este criativo?")) return;
    
    try {
      await deleteCreative.mutateAsync({ id, clientId });
      toast.success("Criativo excluído!");
    } catch (error) {
      toast.error("Erro ao excluir criativo");
    }
  };

  const imageCreatives = creatives.filter(c => c.media_type === 'image');
  const videoCreatives = creatives.filter(c => c.media_type === 'video');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Registre os melhores criativos do cliente para referência
        </p>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              Adicionar Criativo
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Novo Criativo Vencedor</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Título *</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Carrossel Black Friday"
                />
              </div>

              <div>
                <Label>Tipo de Mídia</Label>
                <Select value={mediaType} onValueChange={(v) => setMediaType(v as MediaType)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="image">
                      <span className="flex items-center gap-2">
                        <Image className="h-4 w-4" /> Imagem
                      </span>
                    </SelectItem>
                    <SelectItem value="video">
                      <span className="flex items-center gap-2">
                        <Video className="h-4 w-4" /> Vídeo
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Tabs value={sourceType} onValueChange={(v) => setSourceType(v as SourceType)}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="link" className="gap-2">
                    <Link className="h-4 w-4" /> Link
                  </TabsTrigger>
                  <TabsTrigger value="upload" className="gap-2">
                    <Upload className="h-4 w-4" /> Upload
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="link" className="mt-4">
                  <div>
                    <Label>URL do criativo *</Label>
                    <Input
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </TabsContent>
                <TabsContent value="upload" className="mt-4">
                  <div>
                    <Label>Arquivo *</Label>
                    <Input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileChange}
                    />
                    {selectedFile && (
                      <p className="text-sm text-muted-foreground mt-1">
                        {selectedFile.name}
                      </p>
                    )}
                  </div>
                </TabsContent>
              </Tabs>

              <div>
                <Label>Descrição (opcional)</Label>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Contexto, resultados, por que funcionou..."
                  rows={3}
                />
              </div>

              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={() => setIsAddOpen(false)}>
                  Cancelar
                </Button>
                <Button onClick={handleSubmit} disabled={uploading}>
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Salvando...
                    </>
                  ) : (
                    "Salvar"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : creatives.length === 0 ? (
        <div className="text-center py-8 text-muted-foreground">
          <Image className="h-12 w-12 mx-auto mb-2 opacity-50" />
          <p>Nenhum criativo registrado ainda</p>
        </div>
      ) : (
        <Tabs defaultValue="all" className="w-full">
          <TabsList>
            <TabsTrigger value="all">Todos ({creatives.length})</TabsTrigger>
            <TabsTrigger value="images">Imagens ({imageCreatives.length})</TabsTrigger>
            <TabsTrigger value="videos">Vídeos ({videoCreatives.length})</TabsTrigger>
          </TabsList>
          
          <TabsContent value="all" className="mt-4">
            <CreativeGrid creatives={creatives} onDelete={handleDelete} />
          </TabsContent>
          <TabsContent value="images" className="mt-4">
            <CreativeGrid creatives={imageCreatives} onDelete={handleDelete} />
          </TabsContent>
          <TabsContent value="videos" className="mt-4">
            <CreativeGrid creatives={videoCreatives} onDelete={handleDelete} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function CreativeGrid({ creatives, onDelete }: { creatives: any[]; onDelete: (id: string) => void }) {
  if (creatives.length === 0) {
    return (
      <div className="text-center py-6 text-muted-foreground">
        Nenhum criativo nesta categoria
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {creatives.map((creative) => (
        <Card key={creative.id} className="overflow-hidden group">
          <div className="aspect-video relative bg-muted">
            {creative.media_type === 'video' ? (
              <video
                src={creative.url}
                className="w-full h-full object-cover"
                controls
                preload="metadata"
              />
            ) : (
              <img
                src={creative.url}
                alt={creative.title}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/placeholder.svg';
                }}
              />
            )}
            <div className="absolute top-2 left-2 flex gap-1">
              <Badge variant="secondary" className="text-xs">
                {creative.media_type === 'video' ? (
                  <><Video className="h-3 w-3 mr-1" /> Vídeo</>
                ) : (
                  <><Image className="h-3 w-3 mr-1" /> Imagem</>
                )}
              </Badge>
              <Badge variant="outline" className="text-xs bg-background/80">
                {creative.source_type === 'upload' ? 'Upload' : 'Link'}
              </Badge>
            </div>
          </div>
          <CardContent className="p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 min-w-0">
                <h4 className="font-medium truncate">{creative.title}</h4>
                {creative.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">
                    {creative.description}
                  </p>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => window.open(creative.url, '_blank')}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => onDelete(creative.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
