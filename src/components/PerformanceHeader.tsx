import { useState } from 'react';
import { format, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarDays, GitCompareArrows, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';

type DatePreset = 'today' | 'week' | 'month' | 'year' | 'custom';

interface PerformanceHeaderProps {
  squadFilter: string;
  setSquadFilter: (v: string) => void;
  squads: { id: string; name: string }[];
  dateStart: string;
  dateEnd: string;
  onDateRangeChange: (start: string, end: string) => void;
  isComparing: boolean;
  onToggleCompare: () => void;
  isUsingMockData: boolean;
  lastSync: string | null;
  isSyncing: boolean;
  isSyncLoading: boolean;
  isTestingConnection: boolean;
  syncNow: () => void;
  testConnection: () => void;
}

const formatD = (d: Date) => format(d, 'yyyy-MM-dd');

const PRESET_LABELS: Record<DatePreset, string> = {
  today: 'Dia',
  week: 'Semana',
  month: 'Mês',
  year: 'Ano',
  custom: 'Personalizado',
};

export default function PerformanceHeader({
  squadFilter, setSquadFilter, squads,
  dateStart, dateEnd, onDateRangeChange,
  isComparing, onToggleCompare,
  isUsingMockData, lastSync, isSyncing, isSyncLoading, isTestingConnection, syncNow, testConnection,
}: PerformanceHeaderProps) {
  const [activePreset, setActivePreset] = useState<DatePreset>('month');
  const [customOpen, setCustomOpen] = useState(false);
  const [customRange, setCustomRange] = useState<{ from: Date | undefined; to: Date | undefined }>({
    from: undefined,
    to: undefined,
  });

  const handlePreset = (preset: DatePreset) => {
    const now = new Date();
    setActivePreset(preset);

    switch (preset) {
      case 'today': {
        const d = formatD(now);
        onDateRangeChange(d, d);
        break;
      }
      case 'week': {
        onDateRangeChange(formatD(startOfWeek(now, { locale: ptBR })), formatD(endOfWeek(now, { locale: ptBR })));
        break;
      }
      case 'month': {
        onDateRangeChange(formatD(startOfMonth(now)), formatD(endOfMonth(now)));
        break;
      }
      case 'year': {
        onDateRangeChange(formatD(startOfYear(now)), formatD(endOfYear(now)));
        break;
      }
      case 'custom':
        setCustomOpen(true);
        break;
    }
  };

  const handleCustomSelect = (range: { from: Date | undefined; to: Date | undefined } | undefined) => {
    if (!range) return;
    setCustomRange(range);
    if (range.from && range.to) {
      onDateRangeChange(formatD(range.from), formatD(range.to));
      setActivePreset('custom');
      setTimeout(() => setCustomOpen(false), 300);
    }
  };

  const formatLastSync = (iso: string | null) => {
    if (!iso) return 'Nunca';
    const d = new Date(iso);
    return d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  };

  const displayRange = (() => {
    if (activePreset !== 'custom') return PRESET_LABELS[activePreset];
    if (dateStart && dateEnd) {
      return `${format(new Date(dateStart + 'T12:00:00'), 'dd/MM', { locale: ptBR })} — ${format(new Date(dateEnd + 'T12:00:00'), 'dd/MM', { locale: ptBR })}`;
    }
    return 'Personalizado';
  })();

  return (
    <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 mb-2 bg-background/50 backdrop-blur-xl border-b border-border/10 supports-[backdrop-filter]:bg-background/30">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Title + Squad */}
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold tracking-tight text-foreground whitespace-nowrap">
            Análise de Performance
          </h1>
          <div className="hidden sm:block h-5 w-px bg-border/20" />
          <Select value={squadFilter} onValueChange={setSquadFilter}>
            <SelectTrigger className="w-[170px] h-8 text-xs bg-card/50 border-border/10 rounded-xl">
              <SelectValue placeholder="Todos os Squads" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Squads</SelectItem>
              {squads.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {/* Right: Date presets + Compare + Sync */}
        <div className="flex items-center gap-2 flex-wrap">
        {/* Date Presets + Date Range */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center rounded-xl bg-muted/30 p-0.5 gap-0.5">
              {(['today', 'week', 'month', 'year'] as DatePreset[]).map(preset => (
                <button
                  key={preset}
                  onClick={() => handlePreset(preset)}
                  className={cn(
                    'px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all duration-200',
                    activePreset === preset
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {PRESET_LABELS[preset]}
                </button>
              ))}

              <Popover open={customOpen} onOpenChange={setCustomOpen}>
                <PopoverTrigger asChild>
                  <button
                    onClick={() => handlePreset('custom')}
                    className={cn(
                      'flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-lg transition-all duration-200',
                      activePreset === 'custom'
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                    )}
                  >
                    <CalendarDays className="h-3 w-3" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end" sideOffset={8}>
                  <Calendar
                    mode="range"
                    selected={customRange}
                    onSelect={handleCustomSelect as any}
                    numberOfMonths={2}
                    locale={ptBR}
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            {/* Editable date inputs */}
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dateStart}
                onChange={(e) => {
                  if (e.target.value) {
                    onDateRangeChange(e.target.value, dateEnd);
                    setActivePreset('custom');
                  }
                }}
                className="h-8 px-2 text-[11px] rounded-lg border border-border/20 bg-muted/20 text-foreground focus:outline-none focus:ring-1 focus:ring-ring/40 focus:border-primary/50 transition-all duration-200"
              />
              <span className="text-[10px] text-muted-foreground">—</span>
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => {
                  if (e.target.value) {
                    onDateRangeChange(dateStart, e.target.value);
                    setActivePreset('custom');
                  }
                }}
                className="h-8 px-2 text-[11px] rounded-lg border border-border/20 bg-muted/20 text-foreground focus:outline-none focus:ring-1 focus:ring-ring/40 focus:border-primary/50 transition-all duration-200"
              />
            </div>
          </div>

          {/* Compare */}
          <Button
            variant={isComparing ? 'default' : 'outline'}
            size="sm"
            onClick={onToggleCompare}
            className={cn(
              'gap-1.5 text-[11px] h-8 rounded-xl transition-all duration-200 border-border/10',
              isComparing && 'shadow-sm'
            )}
          >
            <GitCompareArrows className="h-3.5 w-3.5" />
            Comparar
          </Button>

          <div className="hidden lg:block h-5 w-px bg-border/15" />

          {/* Sync */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-[9px] text-muted-foreground/60">
              {isUsingMockData ? (
                <><WifiOff className="h-3 w-3" /><span>Demo</span></>
              ) : (
                <><Wifi className="h-3 w-3 text-primary/60" /><span>{formatLastSync(lastSync)}</span></>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={syncNow}
              disabled={isSyncing || isSyncLoading}
              className="h-7 w-7 rounded-lg"
              title="Sincronizar agora"
            >
              <RefreshCw className={cn("h-3 w-3", (isSyncing || isSyncLoading) && "animate-spin")} />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function calcVariation(current: number, previous: number): number | null {
  if (previous === 0) return current > 0 ? 100 : null;
  return Math.round(((current - previous) / previous) * 100);
}

export function VariationBadge({ value, inverted = false }: { value: number | null; inverted?: boolean }) {
  if (value === null) return null;
  const isPositive = inverted ? value < 0 : value > 0;
  const isNeutral = value === 0;

  return (
    <Badge
      variant="outline"
      className={cn(
        'text-[9px] font-semibold px-1.5 py-0 h-4 tabular-nums border-border/20',
        isNeutral && 'text-muted-foreground',
        isPositive && 'text-primary border-primary/20 bg-primary/5',
        !isPositive && !isNeutral && 'text-destructive border-destructive/20 bg-destructive/5',
      )}
    >
      {value > 0 ? '+' : ''}{value}%
    </Badge>
  );
}
