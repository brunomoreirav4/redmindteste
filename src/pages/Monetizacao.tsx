import { useState, useMemo } from 'react';
import { DndContext, DragEndEvent, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors, useDroppable, DragStartEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, horizontalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useMonetizacaoDeals, type MonetizacaoDealWithRelations } from '@/hooks/useMonetizacaoDeals';
import type { Database } from '@/integrations/supabase/types';
import { Plus, Trash2, Edit, Check, X, ChevronDown, ChevronRight, GripVertical, Eye, EyeOff, BarChart3, Table as TableIcon, DollarSign } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { DealModal } from '@/components/DealModal';
import { MonetizacaoFilters, type MonetizacaoFiltersState } from '@/components/MonetizacaoFilters';
import { MonetizacaoMetrics } from '@/components/MonetizacaoMetrics';
import { MonetizacaoRevenue } from '@/components/MonetizacaoRevenue';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isValidUuid = (value?: string | null): value is string => Boolean(value && UUID_PATTERN.test(value));

interface DealCardProps {
  deal: MonetizacaoDealWithRelations;
  onEdit: (deal: MonetizacaoDealWithRelations) => void;
  onDelete: (id: string) => void;
}

const DealCard = ({ deal, onEdit, onDelete }: DealCardProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: deal.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <Card
      ref={setNodeRef}
      style={style}
      className="cursor-pointer hover:shadow-md transition-shadow"
      onClick={() => onEdit(deal)}
    >
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2 flex-1">
            <span 
              className="cursor-grab active:cursor-grabbing text-muted-foreground" 
              aria-label="Arrastar" 
              {...attributes} 
              {...listeners}
              onClick={(e) => e.stopPropagation()}
            >
              <GripVertical className="h-4 w-4" />
            </span>
            <div className="font-semibold text-sm flex-1">
              {deal.nome}
            </div>
          </div>
          <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onEdit(deal)}
            >
              <Edit className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onDelete(deal.id)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <div className="text-xs text-foreground space-y-1">
          {deal.client?.name && <div className="font-bold text-primary text-sm">{deal.client.name}</div>}
          {deal.responsavel?.name && <div className="text-muted-foreground">Responsável: {deal.responsavel.name}</div>}
          {deal.step && (
            <div className="inline-block bg-secondary text-secondary-foreground px-2 py-1 rounded text-xs font-medium">
              {deal.step}
            </div>
          )}
          {(() => {
            const total = (deal.fee_value || 0) + (deal.ot_value || 0);
            return total > 0 ? <div className="text-foreground font-medium">Total: R$ {total.toFixed(2)}</div> : null;
          })()}
          {deal.variavel_percent !== null && deal.variavel_percent > 0 && <div className="text-muted-foreground">Variável: {deal.variavel_percent}%</div>}
          {deal.produtos && deal.produtos.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {deal.produtos.map((produto, idx) => (
                <span key={idx} className="bg-primary text-primary-foreground px-2 py-0.5 rounded text-xs font-medium">
                  {produto}
                </span>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

// Droppable wrapper for columns
const Droppable = ({ id, children }: { id: string; children: React.ReactNode }) => {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={`flex flex-col h-full min-h-0 ${isOver ? 'ring-2 ring-primary/40' : ''}`}>
      {children}
    </div>
  );
};

// Sortable Column wrapper — Nível 2: flex flex-col w-80 max-h-full flex-shrink-0
const SortableColumn = ({ column, header, body }: { column: any; header: React.ReactNode; body: React.ReactNode }) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: column.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className="flex flex-col w-80 h-full bg-muted/50 rounded-lg flex-shrink-0">
      <Droppable id={column.id}>
        {/* Nível 3: Header fixo */}
        <div className="flex-shrink-0 p-4 pb-2">
          <div className="flex items-center gap-2">
            <span className="cursor-grab active:cursor-grabbing text-muted-foreground" {...attributes} {...listeners}>
              <GripVertical className="h-4 w-4" />
            </span>
            <div className="flex-1 min-w-0">
              {header}
            </div>
          </div>
        </div>
        {/* Nível 4+5: Scroll area + card list */}
        {body}
      </Droppable>
    </div>
  );
};

const MonetizacaoCRM = () => {
  const {
    columns: initialColumns,
    deals,
    loading,
    createColumn,
    deleteColumn,
    updateColumn,
    createDeal,
    updateDeal,
    deleteDeal,
    moveDealToColumn,
    getDealsByColumn,
    dealMappings,
  } = useMonetizacaoDeals();

  const [columns, setColumns] = useState(initialColumns);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeDragType, setActiveDragType] = useState<'column' | 'deal' | null>(null);
  const [isColumnDialogOpen, setIsColumnDialogOpen] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState('');
  const [deleteColumnId, setDeleteColumnId] = useState<string | null>(null);
  const [isDealModalOpen, setIsDealModalOpen] = useState(false);
  const [selectedColumnForDeal, setSelectedColumnForDeal] = useState<string>('');
  const [editingDeal, setEditingDeal] = useState<MonetizacaoDealWithRelations | null>(null);
  const [filters, setFilters] = useState<MonetizacaoFiltersState>({
    statusFilter: initialColumns.map(c => c.title)
  });
  const [viewMode, setViewMode] = useState<'kanban' | 'list' | 'table' | 'metrics' | 'revenue'>('kanban');
  const [editingColumnId, setEditingColumnId] = useState<string | null>(null);
  const [editingColumnTitle, setEditingColumnTitle] = useState('');
  const [expandedClients, setExpandedClients] = useState<Set<string>>(new Set());
  const [hiddenColumns, setHiddenColumns] = useState<Set<string>>(new Set());
  const { isAdmin, isEditor } = useAuth();

  // Sincronizar colunas quando mudam
  useMemo(() => {
    setColumns(initialColumns);
    // Update status filter when columns change
    if (filters.statusFilter.length === 0) {
      setFilters(prev => ({ ...prev, statusFilter: initialColumns.map(c => c.title) }));
    }
  }, [initialColumns]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  // Map stage names to column titles for cascading filter
  const stageColumnMap = useMemo(() => {
    const map: { [key: string]: string } = {
      'Account Planning': 'data_account_planning',
      'Mão Levantada': 'data_mao_levantada',
      'Proposta Enviada': 'data_proposta_enviada',
      'Na Rua': 'data_deadline',
      'Ganho': 'data_ganho',
    };
    return map;
  }, []);

  // Filtrar deals baseado nos filtros ativos com lógica de cascata
  const filteredDeals = useMemo(() => {
    return deals.filter(deal => {
      // Cascading filter logic: if filtering by a later stage (e.g., Ganho),
      // only show deals that have reached that stage
      const hasGanhoFilter = filters.startGanho || filters.endGanho;
      const hasDeadlineFilter = filters.startDeadline || filters.endDeadline;
      const hasMaoLevantadaFilter = filters.startMaoLevantada || filters.endMaoLevantada;
      const hasAccountPlanningFilter = filters.startAccountPlanning || filters.endAccountPlanning;

      // If filtering by Ganho, deal must have data_ganho
      if (hasGanhoFilter && !deal.data_ganho) return false;
      
      // If filtering by Deadline (Na Rua), deal must have data_deadline
      if (hasDeadlineFilter && !hasGanhoFilter && !deal.data_deadline) return false;
      
      // If filtering by Mão Levantada, deal must have data_mao_levantada
      if (hasMaoLevantadaFilter && !hasDeadlineFilter && !hasGanhoFilter && !deal.data_mao_levantada) return false;

      // Date range filters
      if (filters.startAccountPlanning && deal.data_account_planning && deal.data_account_planning < filters.startAccountPlanning) return false;
      if (filters.endAccountPlanning && deal.data_account_planning && deal.data_account_planning > filters.endAccountPlanning) return false;
      
      if (filters.startMaoLevantada && deal.data_mao_levantada && deal.data_mao_levantada < filters.startMaoLevantada) return false;
      if (filters.endMaoLevantada && deal.data_mao_levantada && deal.data_mao_levantada > filters.endMaoLevantada) return false;
      
      if (filters.startDeadline && deal.data_deadline && deal.data_deadline < filters.startDeadline) return false;
      if (filters.endDeadline && deal.data_deadline && deal.data_deadline > filters.endDeadline) return false;
      
      if (filters.startGanho && deal.data_ganho && deal.data_ganho < filters.startGanho) return false;
      if (filters.endGanho && deal.data_ganho && deal.data_ganho > filters.endGanho) return false;
      
      // Responsavel and Client filters
      if (filters.responsavel_id && deal.responsavel_id !== filters.responsavel_id) return false;
      if (filters.client_id && deal.client_id !== filters.client_id) return false;
      
      // Status filter (usando campo status diretamente)
      if (deal.status && !filters.statusFilter.includes(deal.status)) {
        return false;
      }
      
      return true;
    });
  }, [deals, filters, columns]);

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    setActiveId(active.id as string);
    
    // Determinar se é coluna ou deal
    const isColumn = columns.some(col => col.id === active.id);
    setActiveDragType(isColumn ? 'column' : 'deal');
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    setActiveDragType(null);

    if (!over) return;

    // Se for coluna
    if (activeDragType === 'column') {
      const oldIndex = columns.findIndex(col => col.id === active.id);
      const newIndex = columns.findIndex(col => col.id === over.id);

      if (oldIndex !== newIndex) {
        const newColumns = arrayMove(columns, oldIndex, newIndex);
        setColumns(newColumns);
        
        // Atualizar ordem no backend
        newColumns.forEach((col, index) => {
          updateColumn(col.id, { order_index: index });
        });
      }
      return;
    }

    // Se for deal
    const dealId = active.id as string;
    const overId = over.id as string;

    let targetColumnId = overId;
    const isColumn = columns.some(col => col.id === overId);
    if (!isColumn) {
      const mapping = dealMappings.find(m => m.deal_id === overId);
      if (mapping) {
        targetColumnId = mapping.column_id;
      } else {
        console.error('Não foi possível determinar a coluna de destino para:', overId);
        return;
      }
    }

    // Garantir existência
    const columnExists = columns.some(col => col.id === targetColumnId);
    if (!columnExists) {
      console.error('Coluna não encontrada:', targetColumnId);
      return;
    }

    moveDealToColumn(dealId, targetColumnId);
  };

  const toggleClientExpanded = (clientName: string) => {
    const newExpanded = new Set(expandedClients);
    if (newExpanded.has(clientName)) {
      newExpanded.delete(clientName);
    } else {
      newExpanded.add(clientName);
    }
    setExpandedClients(newExpanded);
  };

  const toggleColumnVisibility = (columnId: string) => {
    const newHidden = new Set(hiddenColumns);
    if (newHidden.has(columnId)) {
      newHidden.delete(columnId);
    } else {
      newHidden.add(columnId);
    }
    setHiddenColumns(newHidden);
  };

  const handleCreateColumn = () => {
    if (newColumnTitle.trim()) {
      const maxOrder = Math.max(...columns.map(c => c.order_index), -1);
      createColumn({
        title: newColumnTitle,
        order_index: maxOrder + 1,
      });
      setNewColumnTitle('');
      setIsColumnDialogOpen(false);
    }
  };

  const handleDeleteColumn = () => {
    if (deleteColumnId) {
      deleteColumn(deleteColumnId);
      setDeleteColumnId(null);
    }
  };

  const handleSaveDeal = async (dealData: Partial<MonetizacaoDealWithRelations>, columnId?: string) => {
    const targetColumnId = columnId || selectedColumnForDeal || columns[0]?.id;
    
    let success = false;
    if (editingDeal) {
      success = await updateDeal(editingDeal.id, dealData, targetColumnId);
    } else {
      if (targetColumnId) {
        success = await createDeal(dealData, targetColumnId);
      }
    }
    if (success) {
      setEditingDeal(null);
      setSelectedColumnForDeal('');
      setIsDealModalOpen(false);
    }
  };

  const handleEditDeal = (deal: MonetizacaoDealWithRelations) => {
    setEditingDeal(deal);
    setIsDealModalOpen(true);
  };

  const handleDeleteDeal = (id: string) => {
    deleteDeal(id);
  };

  const handleAddDeal = (columnId?: string) => {
    setSelectedColumnForDeal(columnId || '');
    setEditingDeal(null);
    setIsDealModalOpen(true);
  };

  const getFilteredDealsByColumn = (columnId: string) => {
    const columnDeals = getDealsByColumn(columnId);
    console.log(`Coluna ${columnId}: ${columnDeals.length} deals antes do filtro`);
    const filtered = columnDeals.filter(deal => filteredDeals.includes(deal));
    console.log(`Coluna ${columnId}: ${filtered.length} deals após filtro`);
    return filtered;
  };

  const calculateColumnTotals = (columnId: string) => {
    const columnDeals = getFilteredDealsByColumn(columnId);
    return columnDeals.reduce((totals, deal) => {
      return {
        fee: totals.fee + (deal.fee_value || 0),
        ot: totals.ot + (deal.ot_value || 0),
        variavel: totals.variavel + (deal.variavel_percent || 0),
      };
    }, { fee: 0, ot: 0, variavel: 0 });
  };

  const handleEditColumn = (columnId: string, currentTitle: string) => {
    setEditingColumnId(columnId);
    setEditingColumnTitle(currentTitle);
  };

  const handleSaveColumnTitle = () => {
    if (editingColumnId && editingColumnTitle.trim()) {
      updateColumn(editingColumnId, { title: editingColumnTitle });
      setEditingColumnId(null);
      setEditingColumnTitle('');
    }
  };

  const handleCancelEditColumn = () => {
    setEditingColumnId(null);
    setEditingColumnTitle('');
  };

  // Filtrar apenas deals com status válido (para Kanban e Tabela)
  const dealsWithStatus = useMemo(() => {
    return filteredDeals.filter(deal => deal.status);
  }, [filteredDeals]);

  // Agrupar deals por cliente para visualização em lista
  const dealsByClient = useMemo(() => {
    const grouped: { [key: string]: MonetizacaoDealWithRelations[] } = {};
    dealsWithStatus.forEach(deal => {
      const clientName = deal.client?.name || 'Sem Cliente';
      if (!grouped[clientName]) {
        grouped[clientName] = [];
      }
      grouped[clientName].push(deal);
    });
    return grouped;
  }, [dealsWithStatus]);

  // Calcular totais por cliente
  const calculateClientTotals = (deals: MonetizacaoDealWithRelations[]) => {
    return deals.reduce((totals, deal) => {
      return {
        total: totals.total + (deal.fee_value || 0) + (deal.ot_value || 0),
        variavel: totals.variavel + (deal.variavel_percent || 0),
      };
    }, { total: 0, variavel: 0 });
  };

  if (loading) {
    return <div className="p-8">Carregando...</div>;
  }

  return (
    <div className="flex flex-col h-screen">
      {/* Header fixo - NUNCA rola */}
      <div className="flex-shrink-0 bg-background border-b border-border p-8 pb-6">
        <div className="space-y-1 mb-4">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Comercial</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Oportunidades</h1>
        </div>
        
        <div className="flex gap-2 flex-wrap items-center mb-4">
          <Button 
            variant={viewMode === 'kanban' ? 'default' : 'outline'}
            onClick={() => setViewMode('kanban')}
          >
            Kanban
          </Button>
          <Button 
            variant={viewMode === 'list' ? 'default' : 'outline'}
            onClick={() => setViewMode('list')}
          >
            Lista
          </Button>
          <Button 
            variant={viewMode === 'table' ? 'default' : 'outline'}
            onClick={() => setViewMode('table')}
          >
            <TableIcon className="h-4 w-4 mr-2" />
            Tabela
          </Button>
          <Button 
            variant={viewMode === 'metrics' ? 'default' : 'outline'}
            onClick={() => setViewMode('metrics')}
          >
            <BarChart3 className="h-4 w-4 mr-2" />
            Oportunidades
          </Button>
          <Button 
            variant={viewMode === 'revenue' ? 'default' : 'outline'}
            onClick={() => setViewMode('revenue')}
          >
            <DollarSign className="h-4 w-4 mr-2" />
            Monetização
          </Button>
        </div>

        {viewMode !== 'metrics' && viewMode !== 'revenue' && (
          <div className="mt-4">
            <MonetizacaoFilters 
              filters={filters} 
              onFiltersChange={setFilters} 
              columns={columns}
            />
          </div>
        )}
      </div>

      {/* Área de conteúdo - scroll apenas aqui */}
      <div className="flex-1 overflow-hidden min-h-0">
        {viewMode === 'revenue' ? (
          <div className="h-full overflow-y-auto p-8">
            <MonetizacaoRevenue deals={deals} />
          </div>
        ) : viewMode === 'metrics' ? (
          <div className="h-full overflow-y-auto p-8">
            <MonetizacaoMetrics 
              deals={filteredDeals} 
              columns={columns}
              filters={filters}
              onFiltersChange={setFilters}
            />
          </div>
        ) : viewMode === 'kanban' ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={columns.map(c => c.id)} strategy={horizontalListSortingStrategy}>
            {/* Nível 1: Board wrapper — altura cravada */}
            <div className="flex h-full w-full overflow-x-auto overflow-y-hidden items-stretch gap-4 px-8 pt-4 pb-4">
            {columns.map((column) => {
              const columnDeals = getFilteredDealsByColumn(column.id);
              const totals = calculateColumnTotals(column.id);
              const isHidden = hiddenColumns.has(column.id);
              
              return (
                <SortableColumn
                  key={column.id}
                  column={column}
                  header={
                    editingColumnId === column.id ? (
                      <div className="flex items-center gap-2 flex-1">
                        <Input
                          value={editingColumnTitle}
                          onChange={(e) => setEditingColumnTitle(e.target.value)}
                          className="h-8"
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveColumnTitle();
                            if (e.key === 'Escape') handleCancelEditColumn();
                          }}
                        />
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleSaveColumnTitle}>
                          <Check className="h-4 w-4 text-green-600" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCancelEditColumn}>
                          <X className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex justify-between items-center w-full">
                        <h3 className="font-semibold">
                          {column.title} ({columnDeals.length})
                        </h3>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toggleColumnVisibility(column.id)} title={isHidden ? 'Mostrar oportunidades' : 'Esconder oportunidades'}>
                            {isHidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                          </Button>
                          {(isAdmin || isEditor) && (
                            <>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEditColumn(column.id, column.title)}>
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleAddDeal(column.id)}>
                                <Plus className="h-4 w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setDeleteColumnId(column.id)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    )
                  }
                  body={
                    !isHidden ? (
                      <>
                        {/* Nível 3 cont.: Totais fixos */}
                        <div className="flex-shrink-0 px-4 pb-2">
                          <div className="text-xs text-foreground space-y-1 p-2 bg-muted/50 rounded">
                            <div className="flex justify-between border-t border-border pt-1">
                              <span className="font-semibold">Total (Fee + OT):</span>
                              <span className="font-semibold text-primary">R$ {(totals.fee + totals.ot).toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Variável Total:</span>
                              <span className="font-semibold">{totals.variavel.toFixed(2)}%</span>
                            </div>
                          </div>
                        </div>

                        {/* Nível 4: Área de scroll */}
                        <div className="flex-1 overflow-y-auto min-h-0 px-4 pb-4 kanban-scroll">
                          <SortableContext
                            items={columnDeals.map(d => d.id)}
                            strategy={verticalListSortingStrategy}
                            id={column.id}
                          >
                            {/* Nível 5: Lista interna */}
                            <div className="flex flex-col gap-3">
                              {columnDeals.map((deal) => (
                                <DealCard
                                  key={deal.id}
                                  deal={deal}
                                  onEdit={handleEditDeal}
                                  onDelete={handleDeleteDeal}
                                />
                              ))}
                            </div>
                          </SortableContext>
                        </div>
                      </>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <EyeOff className="h-8 w-8 mx-auto mb-2 opacity-50" />
                        <p className="text-sm">Oportunidades ocultas</p>
                        <Button variant="link" size="sm" onClick={() => toggleColumnVisibility(column.id)} className="mt-2">
                          Mostrar oportunidades
                        </Button>
                      </div>
                    )
                  }
                />
              );
            })}
            </div>
          </SortableContext>

          <DragOverlay>
            {activeId ? (
              <Card className="w-80 opacity-80">
                <CardContent className="p-4">
                  Movendo...
                </CardContent>
              </Card>
            ) : null}
          </DragOverlay>
        </DndContext>
      ) : viewMode === 'table' ? (
        <div className="h-full overflow-auto p-8">
          <div className="mb-4 flex justify-end">
            {(isAdmin || isEditor) && (
              <Button onClick={() => handleAddDeal()}>
                <Plus className="h-4 w-4 mr-2" />
                Adicionar Oportunidade
              </Button>
            )}
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Responsável</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tipo de Monetização</TableHead>
                  <TableHead>Produtos</TableHead>
                  <TableHead className="text-right">Fee Value</TableHead>
                  <TableHead className="text-right">OT Value</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Variável %</TableHead>
                  {(isAdmin || isEditor) && <TableHead className="text-right">Ações</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {dealsWithStatus.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={(isAdmin || isEditor) ? 11 : 10} className="text-center py-8 text-muted-foreground">
                      Nenhuma oportunidade encontrada
                    </TableCell>
                  </TableRow>
                ) : (
                  dealsWithStatus.map((deal) => (
                    <TableRow 
                      key={deal.id} 
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleEditDeal(deal)}
                    >
                      <TableCell className="font-medium">{deal.nome}</TableCell>
                      <TableCell>{deal.client?.name || '-'}</TableCell>
                      <TableCell>{deal.responsavel?.name || '-'}</TableCell>
                      <TableCell>
                        {deal.status && (
                          <span className="inline-block bg-secondary text-secondary-foreground px-2 py-1 rounded text-xs font-medium">
                            {deal.status}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {deal.tipo_monetizacao && (
                          <span className="inline-block bg-accent text-accent-foreground px-2 py-1 rounded text-xs font-medium">
                            {deal.tipo_monetizacao}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {deal.produtos && deal.produtos.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {deal.produtos.map((produto, idx) => (
                              <span key={idx} className="bg-primary text-primary-foreground px-2 py-0.5 rounded text-xs font-medium">
                                {produto}
                              </span>
                            ))}
                          </div>
                        ) : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        {deal.fee_value ? `R$ ${deal.fee_value.toFixed(2)}` : '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        {deal.ot_value ? `R$ ${deal.ot_value.toFixed(2)}` : '-'}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        R$ {((deal.fee_value || 0) + (deal.ot_value || 0)).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {deal.variavel_percent ? `${deal.variavel_percent}%` : '-'}
                      </TableCell>
                      {(isAdmin || isEditor) && (
                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="flex gap-1 justify-end">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleEditDeal(deal)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => handleDeleteDeal(deal.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      ) : (
        <div className="h-full overflow-y-auto p-8">
          <div className="space-y-6">
            {Object.entries(dealsByClient).map(([clientName, deals]) => {
            const isExpanded = expandedClients.has(clientName);
            const totals = calculateClientTotals(deals);
            
            return (
              <div key={clientName} className="bg-muted/50 rounded-lg p-4">
                <div 
                  className="flex justify-between items-center cursor-pointer mb-4"
                  onClick={() => toggleClientExpanded(clientName)}
                >
                  <div className="flex items-center gap-2">
                    {isExpanded ? (
                      <ChevronDown className="h-5 w-5" />
                    ) : (
                      <ChevronRight className="h-5 w-5" />
                    )}
                    <h3 className="font-semibold text-lg">{clientName} ({deals.length})</h3>
                  </div>
                  <div className="text-sm text-muted-foreground flex gap-4">
                    {totals.total > 0 && (
                      <span className="font-semibold">Total: R$ {totals.total.toFixed(2)}</span>
                    )}
                    {totals.variavel > 0 && (
                      <span>Variável: {totals.variavel.toFixed(2)}%</span>
                    )}
                  </div>
                </div>
                {isExpanded && (
                  <div className="grid gap-3">
                    {deals.map((deal) => (
                      <Card 
                        key={deal.id} 
                        className="hover:shadow-md transition-shadow cursor-pointer"
                        onClick={() => handleEditDeal(deal)}
                      >
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <div className="font-semibold mb-2">{deal.nome}</div>
                              <div className="text-xs text-white space-y-1">
                                {deal.responsavel?.name && <div>Responsável: {deal.responsavel.name}</div>}
                                {deal.step && (
                                  <div className="inline-block bg-secondary text-secondary-foreground px-2 py-1 rounded text-xs font-medium mb-1">
                                    {deal.step}
                                  </div>
                                )}
                                {(() => {
                                  const total = (deal.fee_value || 0) + (deal.ot_value || 0);
                                  return total > 0 ? <div>Total: R$ {total.toFixed(2)}</div> : null;
                                })()}
                                {deal.variavel_percent !== null && deal.variavel_percent > 0 && <div>Variável: {deal.variavel_percent}%</div>}
                                {deal.produtos && deal.produtos.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-2">
                                    {deal.produtos.map((produto, idx) => (
                                      <span key={idx} className="bg-primary text-primary-foreground px-2 py-0.5 rounded text-xs font-medium">
                                        {produto}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                            {(isAdmin || isEditor) && (
                              <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => handleEditDeal(deal)}
                                >
                                  <Edit className="h-3 w-3" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6"
                                  onClick={() => handleDeleteDeal(deal.id)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          </div>
        </div>
      )}
      </div>

      <DealModal
        open={isDealModalOpen}
        onClose={() => {
          setIsDealModalOpen(false);
          setEditingDeal(null);
          setSelectedColumnForDeal('');
        }}
        onSave={handleSaveDeal}
        deal={editingDeal as any}
        columns={columns}
        selectedColumnId={selectedColumnForDeal}
      />

      <AlertDialog open={!!deleteColumnId} onOpenChange={() => setDeleteColumnId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar exclusão</AlertDialogTitle>
            <AlertDialogDescription>
              Tem certeza que deseja excluir esta coluna? Esta ação não pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteColumn}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default MonetizacaoCRM;
