import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePresets } from "./DatePresets";
import { Combobox } from "@/components/ui/combobox";
import { useMemo, useState } from "react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

interface LeadFiltersProps {
  filters: {
    origem: string[];
    empresa: string;
    nome: string;
    status: string[];
    dataInicio: string;
    dataFim: string;
    sdr: string;
    bdr: string;
    closer: string;
    responsavelCompra: string;
  };
  onFiltersChange: (filters: any) => void;
  leads?: any[];
}

const ORIGENS = [
  { value: "Atribuição", label: "Atribuição" },
  { value: "Broker", label: "Broker" },
  { value: "Deal broker", label: "Deal broker" },
  { value: "Colab", label: "Colab" },
  { value: "Recomendação", label: "Recomendação" },
  { value: "Indicação", label: "Indicação" },
  { value: "Outbound", label: "Outbound" },
  { value: "Eventos", label: "Eventos" },
  { value: "Recuperação Matriz", label: "Recuperação Matriz" },
  { value: "Portal", label: "Portal" },
];

const STATUS_OPTIONS = [
  { value: "Comprado/ Cadastrado", label: "Comprado/ Cadastrado" },
  { value: "Tentativa de Contato", label: "Tentativa de Contato" },
  { value: "Conexão", label: "Conexão" },
  { value: "Lead Perdido - SDR", label: "Lead Perdido - SDR" },
  { value: "Lead Perdido - SDR - Sem Contato", label: "Lead Perdido - SDR - Sem Contato" },
  { value: "Reunião Agendada", label: "Reunião Agendada" },
  { value: "NoShow", label: "NoShow" },
  { value: "Reunião Realizada", label: "Reunião Realizada" },
  { value: "Proposta Enviada", label: "Proposta Enviada" },
  { value: "Lead Perdido", label: "Lead Perdido" },
  { value: "Ganho", label: "Ganho" },
];

export function LeadFilters({ filters, onFiltersChange, leads = [] }: LeadFiltersProps) {
  const [isOpen, setIsOpen] = useState(true);

  const handleFilterChange = (key: string, value: string | string[]) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const toggleArrayValue = (key: string, value: string, currentValues: string[]) => {
    const newValues = currentValues.includes(value)
      ? currentValues.filter((v) => v !== value)
      : [...currentValues, value];
    handleFilterChange(key, newValues);
  };

  const getSelectedLabel = (values: string[], options: { value: string; label: string }[], placeholder: string) => {
    if (values.length === 0) return placeholder;
    if (values.length === 1) return options.find((o) => o.value === values[0])?.label || values[0];
    return `${values.length} selecionados`;
  };

  const empresaOptions = useMemo(() => {
    const empresas = [...new Set(leads.map(l => l.empresa).filter(Boolean))].sort();
    return [
      { value: '', label: 'Todas as empresas' },
      ...empresas.map(e => ({ value: e, label: e }))
    ];
  }, [leads]);

  const sdrOptions = useMemo(() => {
    const sdrs = [...new Set(leads.map(l => l.sdr).filter(Boolean))].sort();
    return [
      { value: '', label: 'Todos os SDRs' },
      ...sdrs.map(s => ({ value: s, label: s }))
    ];
  }, [leads]);

  const bdrOptions = useMemo(() => {
    const bdrs = [...new Set(leads.map(l => l.bdr).filter(Boolean))].sort();
    return [
      { value: '', label: 'Todos os BDRs' },
      ...bdrs.map(b => ({ value: b, label: b }))
    ];
  }, [leads]);

  const closerOptions = useMemo(() => {
    const closers = [...new Set(leads.map(l => l.closer).filter(Boolean))].sort();
    return [
      { value: '', label: 'Todos os Closers' },
      ...closers.map(c => ({ value: c, label: c }))
    ];
  }, [leads]);

  const responsavelOptions = useMemo(() => {
    const responsaveis = [...new Set(leads.map(l => l.responsavel_compra).filter(Boolean))].sort();
    return [
      { value: '', label: 'Todos os Responsáveis' },
      ...responsaveis.map(r => ({ value: r, label: r }))
    ];
  }, [leads]);

  // Count active filters
  const activeFilterCount = [
    filters.origem.length > 0,
    !!filters.empresa,
    !!filters.nome,
    filters.status.length > 0,
    !!filters.sdr,
    !!filters.bdr,
    !!filters.closer,
    !!filters.responsavelCompra,
    !!filters.dataInicio,
    !!filters.dataFim,
  ].filter(Boolean).length;

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <Card>
        <CollapsibleTrigger asChild>
          <div className="flex items-center justify-between px-6 py-4 cursor-pointer hover:bg-muted/20 transition-colors duration-200 rounded-t-[1.25rem]">
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="h-4 w-4 text-muted-foreground/60" />
              <span className="text-sm font-medium text-foreground">Filtros</span>
              {activeFilterCount > 0 && (
                <span className="text-[11px] font-semibold bg-primary/10 text-primary px-2 py-0.5 rounded-lg tracking-[0.02em]">
                  {activeFilterCount} ativo{activeFilterCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <ChevronDown className={`h-4 w-4 text-muted-foreground/40 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <CardContent className="pt-0 pb-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Origem - Multi-select */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Origem</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal rounded-xl border-border/40 bg-muted/20 hover:bg-muted/40 transition-colors duration-200"
                    >
                      <span className="text-sm truncate">{getSelectedLabel(filters.origem, ORIGENS, "Todas as origens")}</span>
                      <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full min-w-[200px] p-2 bg-popover rounded-xl" align="start">
                    <div className="space-y-0.5">
                      {ORIGENS.map((option) => (
                        <div
                          key={option.value}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors duration-150"
                          onClick={() => toggleArrayValue("origem", option.value, filters.origem)}
                        >
                          <Checkbox
                            checked={filters.origem.includes(option.value)}
                            className="pointer-events-none"
                          />
                          <span className="text-sm">{option.label}</span>
                        </div>
                      ))}
                      {filters.origem.length > 0 && (
                        <>
                          <div className="border-t border-border/30 my-2" />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full text-muted-foreground/60 text-xs rounded-lg"
                            onClick={() => handleFilterChange("origem", [])}
                          >
                            Limpar seleção
                          </Button>
                        </>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              {/* Empresa - Combobox */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Empresa</Label>
                <Combobox
                  options={empresaOptions}
                  value={filters.empresa}
                  onValueChange={(value) => handleFilterChange('empresa', value)}
                  placeholder="Todas as empresas"
                  searchPlaceholder="Buscar empresa..."
                  emptyText="Nenhuma empresa encontrada"
                  allowCustom={false}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Nome do Responsável</Label>
                <Input
                  placeholder="Buscar nome..."
                  value={filters.nome}
                  onChange={(e) => handleFilterChange('nome', e.target.value)}
                  className="rounded-xl border-border/40 bg-muted/20"
                />
              </div>

              {/* Status - Multi-select */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Status</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      className="w-full justify-between font-normal rounded-xl border-border/40 bg-muted/20 hover:bg-muted/40 transition-colors duration-200"
                    >
                      <span className="text-sm truncate">{getSelectedLabel(filters.status, STATUS_OPTIONS, "Todos os status")}</span>
                      <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-full min-w-[250px] p-2 bg-popover rounded-xl" align="start">
                    <div className="space-y-0.5 max-h-[300px] overflow-y-auto">
                      {STATUS_OPTIONS.map((option) => (
                        <div
                          key={option.value}
                          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-accent/50 cursor-pointer transition-colors duration-150"
                          onClick={() => toggleArrayValue("status", option.value, filters.status)}
                        >
                          <Checkbox
                            checked={filters.status.includes(option.value)}
                            className="pointer-events-none"
                          />
                          <span className="text-sm">{option.label}</span>
                        </div>
                      ))}
                      {filters.status.length > 0 && (
                        <>
                          <div className="border-t border-border/30 my-2" />
                          <Button
                            variant="ghost"
                            size="sm"
                            className="w-full text-muted-foreground/60 text-xs rounded-lg"
                            onClick={() => handleFilterChange("status", [])}
                          >
                            Limpar seleção
                          </Button>
                        </>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              </div>

              {/* SDR - Combobox */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">SDR</Label>
                <Combobox
                  options={sdrOptions}
                  value={filters.sdr}
                  onValueChange={(value) => handleFilterChange('sdr', value)}
                  placeholder="Todos os SDRs"
                  searchPlaceholder="Buscar SDR..."
                  emptyText="Nenhum SDR encontrado"
                  allowCustom={false}
                />
              </div>

              {/* BDR - Combobox */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">BDR</Label>
                <Combobox
                  options={bdrOptions}
                  value={filters.bdr}
                  onValueChange={(value) => handleFilterChange('bdr', value)}
                  placeholder="Todos os BDRs"
                  searchPlaceholder="Buscar BDR..."
                  emptyText="Nenhum BDR encontrado"
                  allowCustom={false}
                />
              </div>

              {/* Closer - Combobox */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Closer</Label>
                <Combobox
                  options={closerOptions}
                  value={filters.closer}
                  onValueChange={(value) => handleFilterChange('closer', value)}
                  placeholder="Todos os Closers"
                  searchPlaceholder="Buscar closer..."
                  emptyText="Nenhum closer encontrado"
                  allowCustom={false}
                />
              </div>

              {/* Responsável pela Compra - Combobox */}
              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Responsável pela Compra</Label>
                <Combobox
                  options={responsavelOptions}
                  value={filters.responsavelCompra}
                  onValueChange={(value) => handleFilterChange('responsavelCompra', value)}
                  placeholder="Todos os Responsáveis"
                  searchPlaceholder="Buscar responsável..."
                  emptyText="Nenhum responsável encontrado"
                  allowCustom={false}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Data Início</Label>
                <Input
                  type="date"
                  value={filters.dataInicio}
                  onChange={(e) => handleFilterChange('dataInicio', e.target.value)}
                  className="rounded-xl border-border/40 bg-muted/20"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">Data Fim</Label>
                <Input
                  type="date"
                  value={filters.dataFim}
                  onChange={(e) => handleFilterChange('dataFim', e.target.value)}
                  className="rounded-xl border-border/40 bg-muted/20"
                />
              </div>
            </div>

            {/* Predefinições de Data */}
            <div className="mt-5">
              <Label className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em] mb-2 block">Predefinições de Data</Label>
              <DatePresets
                onSelect={(startDate, endDate) => {
                  onFiltersChange({ ...filters, dataInicio: startDate, dataFim: endDate });
                }}
              />
            </div>
          </CardContent>
        </CollapsibleContent>
      </Card>
    </Collapsible>
  );
}
