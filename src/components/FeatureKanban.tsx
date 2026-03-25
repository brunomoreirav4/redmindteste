import { useState } from "react";
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, closestCenter, useDroppable } from "@dnd-kit/core";
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Code, AlertCircle, CheckCircle, Rocket, TrendingUp, Bug, GripVertical, Trash2 } from "lucide-react";
import { Features } from "@/hooks/useFeatures";

interface FeatureKanbanProps {
  features: Features[];
  onStatusUpdate: (featureId: string, newStatus: string) => void;
  onFeatureClick: (feature: Features) => void;
  onDeleteFeature?: (featureId: string) => void;
  canDelete?: boolean;
}

const statusConfig = {
  em_analise: {
    title: "EM ANÁLISE",
    icon: Clock,
    color: "bg-yellow-500"
  },
  em_desenvolvimento: {
    title: "EM DESENVOLVIMENTO", 
    icon: Code,
    color: "bg-blue-500"
  },
  testando: {
    title: "TESTANDO",
    icon: AlertCircle,
    color: "bg-orange-500"
  },
  lancado: {
    title: "LANÇADO",
    icon: CheckCircle,
    color: "bg-green-500"
  }
};

function FeatureCard({ 
  feature, 
  onFeatureClick, 
  onDeleteFeature, 
  canDelete 
}: { 
  feature: Features; 
  onFeatureClick: (feature: Features) => void;
  onDeleteFeature?: (featureId: string) => void;
  canDelete?: boolean;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: feature.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'feature': return <Rocket className="h-4 w-4" />;
      case 'melhoria': return <TrendingUp className="h-4 w-4" />;
      case 'bugfix': return <Bug className="h-4 w-4" />;
      default: return <Rocket className="h-4 w-4" />;
    }
  };

  const getPrioridadeVariant = (prioridade: string) => {
    switch (prioridade) {
      case 'critica': return 'destructive' as const;
      case 'alta': return 'default' as const;
      case 'media': return 'secondary' as const;
      case 'baixa': return 'outline' as const;
      default: return 'secondary' as const;
    }
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`cursor-pointer transition-all duration-300 ${isDragging ? 'opacity-50' : ''}`}
    >
      <Card className="mb-2 bento-card border-0 bg-secondary/40 dark:bg-secondary/30">
        <CardContent className="p-4 space-y-3">
          {/* Header row: grip + title + type icon + delete */}
          <div className="flex items-center gap-2 min-w-0">
            <div {...listeners} className="cursor-grab flex-shrink-0">
              <GripVertical className="h-4 w-4 text-muted-foreground/40" />
            </div>
            <h4 
              className="font-medium text-sm flex-1 min-w-0 truncate hover:text-primary transition-colors"
              onClick={() => onFeatureClick(feature)}
            >
              {feature.titulo}
            </h4>
            <div className="flex items-center gap-1 flex-shrink-0">
              {getTipoIcon(feature.tipo)}
              {canDelete && onDeleteFeature && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 rounded-lg hover:bg-destructive hover:text-destructive-foreground flex-shrink-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteFeature(feature.id);
                  }}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              )}
            </div>
          </div>
          
          {feature.descricao && (
            <p className="text-xs text-muted-foreground/60 line-clamp-2 leading-relaxed">
              {feature.descricao}
            </p>
          )}
          
          {/* Footer: badge + version */}
          <div className="flex items-center justify-between gap-2">
            <Badge variant={getPrioridadeVariant(feature.prioridade)}>
              {feature.prioridade}
            </Badge>
            {feature.versao && (
              <span className="text-[10px] text-muted-foreground/50 flex-shrink-0">
                v{feature.versao}
              </span>
            )}
          </div>
          
          {/* Meta info */}
          {(feature.responsavel || (feature as any).created_by_profile?.name) && (
            <div className="space-y-0.5 pt-1 border-t border-border/20">
              {feature.responsavel && (
                <p className="text-[10px] text-muted-foreground/50 truncate">
                  Responsável: {feature.responsavel}
                </p>
              )}
              {(feature as any).created_by_profile?.name && (
                <p className="text-[10px] text-muted-foreground/50 truncate">
                  Criado por: {(feature as any).created_by_profile.name}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function StatusColumn({ 
  status, 
  config, 
  features, 
  onFeatureClick, 
  onDeleteFeature, 
  canDelete 
}: { 
  status: string;
  config: any;
  features: Features[];
  onFeatureClick: (feature: Features) => void;
  onDeleteFeature?: (featureId: string) => void;
  canDelete?: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: status,
  });

  return (
    <div ref={setNodeRef} className="h-full">
      <SortableContext
        items={features.map(f => f.id)}
        strategy={verticalListSortingStrategy}
      >
        <Card 
          className={`h-full min-h-[400px] transition-all duration-200 ${isOver ? 'ring-2 ring-primary shadow-lg' : ''}`}
          style={{ 
            backgroundColor: `hsl(var(--card))`,
            borderTop: `3px solid ${config.color}`
          }}
        >
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-sm">
              <config.icon className="h-4 w-4" />
              {config.title}
              <Badge variant="secondary">{features.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="space-y-3 min-h-[300px]">
              {features.map((feature) => (
                <FeatureCard
                  key={feature.id}
                  feature={feature}
                  onFeatureClick={onFeatureClick}
                  onDeleteFeature={onDeleteFeature}
                  canDelete={canDelete}
                />
              ))}
              {features.length === 0 && (
                <div className="flex items-center justify-center h-[300px]">
                  <p className="text-sm text-muted-foreground text-center">
                    Arraste features para cá
                  </p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </SortableContext>
    </div>
  );
}

export function FeatureKanban({ features, onStatusUpdate, onFeatureClick, onDeleteFeature, canDelete }: FeatureKanbanProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const getFeaturesByStatus = (status: string) => {
    return features.filter(f => f.status === status);
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    
    setActiveId(null);
    
    if (!over) return;
    
    const activeFeature = features.find(f => f.id === active.id);
    if (!activeFeature) return;
    
    const overId = over.id as string;
    
    // Verifica se foi solto sobre uma coluna (status) diretamente
    if (Object.keys(statusConfig).includes(overId)) {
      const newStatus = overId;
      if (activeFeature.status !== newStatus) {
        console.log(`Atualizando feature ${activeFeature.id} de ${activeFeature.status} para ${newStatus}`);
        onStatusUpdate(activeFeature.id, newStatus);
      }
      return;
    }
    
    // Se foi solto sobre outra feature, pega o status da coluna dessa feature
    const overFeature = features.find(f => f.id === overId);
    if (overFeature && overFeature.status !== activeFeature.status) {
      console.log(`Atualizando feature ${activeFeature.id} de ${activeFeature.status} para ${overFeature.status}`);
      onStatusUpdate(activeFeature.id, overFeature.status);
    }
  };

  const activeFeature = activeId ? features.find(f => f.id === activeId) : null;

  return (
    <DndContext
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-6">
        {Object.entries(statusConfig).map(([status, config]) => {
          const statusFeatures = getFeaturesByStatus(status);
          
          return (
            <StatusColumn 
              key={status}
              status={status}
              config={config}
              features={statusFeatures}
              onFeatureClick={onFeatureClick}
              onDeleteFeature={onDeleteFeature}
              canDelete={canDelete}
            />
          );
        })}
      </div>
      
      <DragOverlay>
        {activeFeature ? (
          <FeatureCard 
            feature={activeFeature} 
            onFeatureClick={() => {}} 
            onDeleteFeature={onDeleteFeature}
            canDelete={canDelete}
          />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}