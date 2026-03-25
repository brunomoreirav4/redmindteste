import { useClientNodeDetails } from '@/hooks/useClientNodes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ClientNodeViewerProps {
  nodeId: string | null;
  onBack: () => void;
}

export const ClientNodeViewer = ({ nodeId, onBack }: ClientNodeViewerProps) => {
  const { data: node, isLoading } = useClientNodeDetails(nodeId);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-64" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4 mb-2" />
          <Skeleton className="h-4 w-5/6" />
        </CardContent>
      </Card>
    );
  }

  if (!node) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground">Nó não encontrado</p>
          <Button onClick={onBack} variant="outline" className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button onClick={onBack} variant="ghost" size="sm">
              <ArrowLeft className="w-4 h-4" />
            </Button>
            {node.icon && <span className="text-2xl">{node.icon}</span>}
            <CardTitle>{node.title}</CardTitle>
          </div>
          {node.node_type === 'link' && node.content?.url && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open(node.content.url, '_blank')}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Abrir Link
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {node.node_type === 'pagina' && (
          <div className="prose prose-sm max-w-none">
            {node.content?.text ? (
              <div className="whitespace-pre-wrap">{node.content.text}</div>
            ) : (
              <p className="text-muted-foreground italic">
                Nenhum conteúdo disponível
              </p>
            )}
          </div>
        )}
        {node.node_type === 'link' && (
          <div className="space-y-2">
            {node.content?.url ? (
              <div className="flex items-center gap-2 p-4 bg-muted rounded-lg">
                <ExternalLink className="w-5 h-5 text-muted-foreground" />
                <a
                  href={node.content.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline break-all"
                >
                  {node.content.url}
                </a>
              </div>
            ) : (
              <p className="text-muted-foreground italic">Link não configurado</p>
            )}
            {node.content?.description && (
              <p className="text-sm text-muted-foreground mt-2">
                {node.content.description}
              </p>
            )}
          </div>
        )}
        {node.node_type === 'pasta' && (
          <p className="text-muted-foreground italic">
            Esta é uma pasta. Use a árvore de navegação para ver seu conteúdo.
          </p>
        )}
      </CardContent>
    </Card>
  );
};
