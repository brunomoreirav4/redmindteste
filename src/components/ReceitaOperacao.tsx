import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, TrendingUp, RefreshCw, Calendar, Download, UserMinus, SlidersHorizontal, DollarSign, Users as UsersIcon } from "lucide-react";
import { format, addMonths } from "date-fns";
import { ptBR } from "date-fns/locale";
import * as XLSX from 'xlsx';
import { useSales } from "@/hooks/useSales";
import { useMonetizacaoDeals } from "@/hooks/useMonetizacaoDeals";
import { useChurnRecords } from "@/hooks/useChurnRecords";
import { useClients } from "@/hooks/useClients";

const formatBRL = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

interface TeamMember {
  id: string;
  name: string;
}

interface OperacaoPeriodData {
  label: string;
  key: string;
  fullLabel: string;
  receitaRecorrente: number;
  numClientes: number;
  ticketMedio: number;
  monetizacaoTotal: number;
  monetizacaoRecorrente: number;
  monetizacaoStackDigital: number;
  monetizacaoVariavel: number;
  monetizacaoEscopoFechado: number;
  monetizacaoCount: number;
  churnTotal: number;
  churnRecorrente: number;
  churnM0: number;
  churnReembolso: number;
  churnLogoCount: number;
  churnLogoTaxa: number;
  downsellTotal: number;
  downsellCount: number;
}

type ViewGranularity = 'monthly' | 'quarterly' | 'yearly';

export function ReceitaOperacao() {
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(`${currentYear}-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12`);
  const [viewGranularity, setViewGranularity] = useState<ViewGranularity>('monthly');
  const [selectedMember, setSelectedMember] = useState<string>('all');
  const [expandedRows, setExpandedRows] = useState<string[]>(['retencao', 'churn']);
  const [showFilters, setShowFilters] = useState(true);

  const { data: sales = [] } = useSales({});
  const { deals } = useMonetizacaoDeals();
  const { churnRecords } = useChurnRecords();
  const { data: clients = [] } = useClients();

  const clientsMap = useMemo(() => {
    const map = new Map<string, string>();
    clients.forEach(c => map.set(c.id, c.name));
    return map;
  }, [clients]);

  // Build team members list from coordinators
  const teamMembers = useMemo(() => {
    const membersMap = new Map<string, string>();
    clients.forEach(c => {
      if (c.coordenador_id && c.coordenador_name) {
        membersMap.set(c.coordenador_id, c.coordenador_name);
      }
    });
    const members: TeamMember[] = Array.from(membersMap.entries()).map(([id, name]) => ({ id, name }));
    members.sort((a, b) => a.name.localeCompare(b.name));
    return members;
  }, [clients]);

  // Filter clients by selected team member
  const filteredClientIds = useMemo(() => {
    if (selectedMember === 'all') return new Set(clients.map(c => c.id));
    return new Set(clients.filter(c => c.coordenador_id === selectedMember).map(c => c.id));
  }, [clients, selectedMember]);

  const earliestDate = useMemo(() => {
    const dates: string[] = [];
    sales.forEach(s => {
      const d = s.sale_date || s.created_at;
      if (d) dates.push(d.substring(0, 7));
    });
    deals.forEach(d => {
      if (d.data_ganho) dates.push(d.data_ganho.substring(0, 7));
    });
    churnRecords.forEach(c => {
      if (c.data_solicitacao) dates.push(c.data_solicitacao.substring(0, 7));
    });
    if (dates.length === 0) return `${currentYear - 2}-01`;
    dates.sort();
    return dates[0];
  }, [sales, deals, churnRecords, currentYear]);

  const allMonths = useMemo(() => {
    const months: { key: string; label: string; fullLabel: string }[] = [];
    const [startYear, startMonth] = startDate.split('-').map(Number);
    const [endYear, endMonth] = endDate.split('-').map(Number);
    let currentDate = new Date(startYear, startMonth - 1, 1);
    const endDateObj = new Date(endYear, endMonth - 1, 1);
    while (currentDate <= endDateObj) {
      months.push({
        key: format(currentDate, 'yyyy-MM'),
        label: format(currentDate, 'MMM', { locale: ptBR }),
        fullLabel: format(currentDate, 'MMMM yyyy', { locale: ptBR }),
      });
      currentDate = addMonths(currentDate, 1);
    }
    return months;
  }, [startDate, endDate]);

  const extractYearMonth = (dateStr: string | null | undefined): string | null => {
    if (!dateStr) return null;
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        return `${year}-${month.padStart(2, '0')}`;
      }
    }
    return dateStr.substring(0, 7);
  };

  // Compute data per person
  const monthlyData = useMemo(() => {
    const currentMonth = format(new Date(), 'yyyy-MM');

    const data: OperacaoPeriodData[] = allMonths.map(m => ({
      label: m.label,
      key: m.key,
      fullLabel: m.fullLabel,
      receitaRecorrente: 0,
      numClientes: 0,
      ticketMedio: 0,
      monetizacaoTotal: 0,
      monetizacaoRecorrente: 0,
      monetizacaoStackDigital: 0,
      monetizacaoVariavel: 0,
      monetizacaoEscopoFechado: 0,
      monetizacaoCount: 0,
      churnTotal: 0,
      churnRecorrente: 0,
      churnM0: 0,
      churnReembolso: 0,
      churnLogoCount: 0,
      churnLogoTaxa: 0,
      downsellTotal: 0,
      downsellCount: 0,
    }));

    // Build client recurring revenue map (only for filtered clients)
    const clientRecurringRevenue = new Map<string, Map<string, { startMonth: string; value: number; endMonth?: string; isMA?: boolean }>>();

    // Get churn end months
    const clientLastPayment = new Map<string, string>();
    churnRecords.forEach(churn => {
      const tipoTerminaContrato = churn.tipo === 'churn' || churn.tipo === 'churn_m0' || churn.tipo === 'reembolso';
      if (tipoTerminaContrato && churn.status === 'realizado' && churn.client_id && churn.data_ultimo_pagamento) {
        const lastPaymentMonth = extractYearMonth(churn.data_ultimo_pagamento);
        if (lastPaymentMonth) {
          const existing = clientLastPayment.get(churn.client_id);
          if (!existing || lastPaymentMonth < existing) {
            clientLastPayment.set(churn.client_id, lastPaymentMonth);
          }
        }
      }
    });

    // Process sales for recurring revenue (filtered clients only)
    sales.forEach(sale => {
      if (!sale.client_id || !filteredClientIds.has(sale.client_id)) return;
      const saleDate = sale.sale_date || sale.created_at;
      if (!saleDate) return;
      const feeValue = sale.fee_value || 0;
      if (feeValue <= 0) return;
      const saleMonth = saleDate.substring(0, 7);
      const isMA = (sale.lead_origin || '').toLowerCase() === 'm&a';

      if (!clientRecurringRevenue.has(sale.client_id)) {
        clientRecurringRevenue.set(sale.client_id, new Map());
      }
      const endMonth = clientLastPayment.get(sale.client_id) || undefined;
      clientRecurringRevenue.get(sale.client_id)!.set(`sale_${sale.id}`, {
        startMonth: saleMonth,
        value: feeValue,
        endMonth,
        isMA,
      });
    });

    // Process monetization deals
    const wonDeals = deals.filter(d => d.status?.toLowerCase() === 'ganho');
    wonDeals.forEach(deal => {
      if (!deal.client_id || !filteredClientIds.has(deal.client_id)) return;
      const dealDate = deal.data_ganho || deal.created_at;
      if (!dealDate) return;
      const dealMonth = dealDate.substring(0, 7);
      const feeValue = deal.fee_value || 0;
      const otValue = deal.ot_value || 0;
      const totalValue = feeValue + otValue;
      const tipo = deal.tipo_monetizacao || '';

      const monthIndex = data.findIndex(d => d.key === dealMonth);
      if (monthIndex !== -1) {
        data[monthIndex].monetizacaoTotal += totalValue;
        data[monthIndex].monetizacaoCount += 1;
        switch (tipo) {
          case 'Recorrente': data[monthIndex].monetizacaoRecorrente += totalValue; break;
          case 'Stack Digital': data[monthIndex].monetizacaoStackDigital += totalValue; break;
          case 'Variável': data[monthIndex].monetizacaoVariavel += totalValue; break;
          default: data[monthIndex].monetizacaoEscopoFechado += totalValue; break;
        }
      }

      // Add recurring deals
      if (tipo === 'Recorrente' && feeValue > 0) {
        if (!clientRecurringRevenue.has(deal.client_id)) {
          clientRecurringRevenue.set(deal.client_id, new Map());
        }
        const endMonth = clientLastPayment.get(deal.client_id) || undefined;
        clientRecurringRevenue.get(deal.client_id)!.set(`deal_${deal.id}`, {
          startMonth: dealMonth,
          value: feeValue,
          endMonth,
        });
      }
    });

    // Process churn records
    const churnClientsByMonth = new Map<string, Set<string>>();

    churnRecords.forEach(churn => {
      if (!churn.client_id || !filteredClientIds.has(churn.client_id)) return;
      const lastPaymentDate = churn.data_ultimo_pagamento || churn.data_solicitacao;
      if (!lastPaymentDate) return;

      const isChurnM0 = churn.tipo === 'churn_m0';
      const isReembolso = churn.tipo === 'reembolso';
      let churnMonth: string;

      if (isChurnM0 || isReembolso) {
        churnMonth = extractYearMonth(churn.data_solicitacao) || extractYearMonth(lastPaymentDate) || '';
      } else {
        const lastPaymentMonth = extractYearMonth(lastPaymentDate);
        if (lastPaymentMonth) {
          const [year, month] = lastPaymentMonth.split('-').map(Number);
          churnMonth = format(new Date(year, month, 1), 'yyyy-MM');
        } else {
          churnMonth = format(addMonths(new Date(lastPaymentDate), 1), 'yyyy-MM');
        }
      }

      const monthIndex = data.findIndex(d => d.key === churnMonth);
      if (monthIndex !== -1) {
        const valor = churn.valor || 0;
        switch (churn.tipo) {
          case 'churn':
            data[monthIndex].churnRecorrente += valor;
            data[monthIndex].churnTotal += valor;
            if (churn.status === 'realizado') {
              if (!churnClientsByMonth.has(churnMonth)) churnClientsByMonth.set(churnMonth, new Set());
              churnClientsByMonth.get(churnMonth)!.add(churn.client_id);
            }
            break;
          case 'downsell':
            data[monthIndex].downsellTotal += valor;
            data[monthIndex].downsellCount += 1;
            data[monthIndex].churnTotal += valor;
            break;
          case 'churn_m0':
            data[monthIndex].churnM0 += valor;
            data[monthIndex].churnTotal += valor;
            if (churn.status === 'realizado') {
              if (!churnClientsByMonth.has(churnMonth)) churnClientsByMonth.set(churnMonth, new Set());
              churnClientsByMonth.get(churnMonth)!.add(churn.client_id);
            }
            break;
          case 'reembolso':
            data[monthIndex].churnReembolso += valor;
            data[monthIndex].churnTotal += valor;
            if (churn.status === 'realizado') {
              if (!churnClientsByMonth.has(churnMonth)) churnClientsByMonth.set(churnMonth, new Set());
              churnClientsByMonth.get(churnMonth)!.add(churn.client_id);
            }
            break;
        }
      }
    });

    churnClientsByMonth.forEach((clientSet, month) => {
      const monthIndex = data.findIndex(d => d.key === month);
      if (monthIndex !== -1) data[monthIndex].churnLogoCount = clientSet.size;
    });

    // Calculate recurring revenue per month
    data.forEach((monthData, monthIndex) => {
      let totalRecurring = 0;
      const clientsWithFee = new Set<string>();

      clientRecurringRevenue.forEach((entriesMap, clientId) => {
        let clientTotal = 0;
        let hadFee = false;

        entriesMap.forEach(entry => {
          if (entry.value <= 0) return;
          const endMonth = entry.endMonth || currentMonth;
          if (endMonth < monthData.key) return;
          if (entry.isMA) { if (entry.startMonth > monthData.key) return; }
          else { if (entry.startMonth >= monthData.key) return; }
          clientTotal += entry.value;
          hadFee = true;
        });

        // Apply downsells
        const clientDownsells = churnRecords.filter(c =>
          c.tipo === 'downsell' && c.client_id === clientId
        );
        let totalDownsell = 0;
        clientDownsells.forEach(ds => {
          const lpDate = ds.data_ultimo_pagamento || ds.data_solicitacao;
          if (!lpDate) return;
          const dsMonth = format(addMonths(new Date(lpDate), 1), 'yyyy-MM');
          if (monthData.key >= dsMonth) totalDownsell += ds.valor || 0;
        });
        clientTotal = Math.max(0, clientTotal - totalDownsell);

        if (clientTotal > 0) {
          totalRecurring += clientTotal;
          clientsWithFee.add(clientId);
        } else if (hadFee) {
          // Check for variable deals
          const hasVariable = deals.some(d =>
            d.client_id === clientId && d.status?.toLowerCase() === 'ganho' && d.tipo_monetizacao === 'Variável'
          );
          if (hasVariable) clientsWithFee.add(clientId);
        }
      });

      monthData.receitaRecorrente = totalRecurring;
      monthData.numClientes = clientsWithFee.size;

      if (monthIndex > 0) {
        const prevClients = data[monthIndex - 1].numClientes;
        if (prevClients > 0) monthData.churnLogoTaxa = (monthData.churnLogoCount / prevClients) * 100;
      }

      if (monthData.numClientes > 0) monthData.ticketMedio = monthData.receitaRecorrente / monthData.numClientes;
    });

    return data;
  }, [allMonths, sales, deals, churnRecords, clients, filteredClientIds]);

  // Aggregate by granularity
  const displayData = useMemo(() => {
    if (viewGranularity === 'monthly') return monthlyData;

    const createEmpty = (label: string, key: string, fullLabel: string): OperacaoPeriodData => ({
      label, key, fullLabel,
      receitaRecorrente: 0, numClientes: 0, ticketMedio: 0,
      monetizacaoTotal: 0, monetizacaoRecorrente: 0, monetizacaoStackDigital: 0,
      monetizacaoVariavel: 0, monetizacaoEscopoFechado: 0, monetizacaoCount: 0,
      churnTotal: 0, churnRecorrente: 0, churnM0: 0, churnReembolso: 0,
      churnLogoCount: 0, churnLogoTaxa: 0, downsellTotal: 0, downsellCount: 0,
    });

    const groups = new Map<string, { data: OperacaoPeriodData; months: OperacaoPeriodData[] }>();

    monthlyData.forEach(month => {
      const [year, monthNum] = month.key.split('-');
      let groupKey: string, label: string, fullLabel: string;

      if (viewGranularity === 'quarterly') {
        const q = Math.ceil(parseInt(monthNum) / 3);
        groupKey = `${year}-Q${q}`;
        label = `Q${q}`;
        fullLabel = `${q}º Trimestre ${year}`;
      } else {
        groupKey = year;
        label = year;
        fullLabel = `Ano ${year}`;
      }

      if (!groups.has(groupKey)) {
        groups.set(groupKey, { data: createEmpty(label, groupKey, fullLabel), months: [] });
      }
      const g = groups.get(groupKey)!;
      g.months.push(month);
      g.data.receitaRecorrente += month.receitaRecorrente;
      g.data.numClientes = Math.max(g.data.numClientes, month.numClientes);
      g.data.monetizacaoTotal += month.monetizacaoTotal;
      g.data.monetizacaoRecorrente += month.monetizacaoRecorrente;
      g.data.monetizacaoStackDigital += month.monetizacaoStackDigital;
      g.data.monetizacaoVariavel += month.monetizacaoVariavel;
      g.data.monetizacaoEscopoFechado += month.monetizacaoEscopoFechado;
      g.data.monetizacaoCount += month.monetizacaoCount;
      g.data.churnTotal += month.churnTotal;
      g.data.churnRecorrente += month.churnRecorrente;
      g.data.churnM0 += month.churnM0;
      g.data.churnReembolso += month.churnReembolso;
      g.data.churnLogoCount += month.churnLogoCount;
      g.data.downsellTotal += month.downsellTotal;
      g.data.downsellCount += month.downsellCount;
    });

    groups.forEach(g => {
      g.data.ticketMedio = g.data.numClientes > 0 ? g.data.receitaRecorrente / g.data.numClientes : 0;
      const validTaxas = g.months.filter(m => m.churnLogoTaxa > 0);
      g.data.churnLogoTaxa = validTaxas.length > 0 ? validTaxas.reduce((sum, m) => sum + m.churnLogoTaxa, 0) / validTaxas.length : 0;
    });

    return Array.from(groups.values()).map(g => g.data).sort((a, b) => a.key.localeCompare(b.key));
  }, [monthlyData, viewGranularity]);

  const totals = useMemo(() => {
    return monthlyData.reduce((acc, m) => ({
      receitaRecorrente: acc.receitaRecorrente + m.receitaRecorrente,
      numClientes: Math.max(acc.numClientes, m.numClientes),
      monetizacaoTotal: acc.monetizacaoTotal + m.monetizacaoTotal,
      monetizacaoRecorrente: acc.monetizacaoRecorrente + m.monetizacaoRecorrente,
      monetizacaoStackDigital: acc.monetizacaoStackDigital + m.monetizacaoStackDigital,
      monetizacaoVariavel: acc.monetizacaoVariavel + m.monetizacaoVariavel,
      monetizacaoEscopoFechado: acc.monetizacaoEscopoFechado + m.monetizacaoEscopoFechado,
      monetizacaoCount: acc.monetizacaoCount + m.monetizacaoCount,
      churnTotal: acc.churnTotal + m.churnTotal,
      churnRecorrente: acc.churnRecorrente + m.churnRecorrente,
      churnM0: acc.churnM0 + m.churnM0,
      churnReembolso: acc.churnReembolso + m.churnReembolso,
      churnLogoCount: acc.churnLogoCount + m.churnLogoCount,
      downsellTotal: acc.downsellTotal + m.downsellTotal,
      downsellCount: acc.downsellCount + m.downsellCount,
    }), {
      receitaRecorrente: 0, numClientes: 0,
      monetizacaoTotal: 0, monetizacaoRecorrente: 0, monetizacaoStackDigital: 0,
      monetizacaoVariavel: 0, monetizacaoEscopoFechado: 0, monetizacaoCount: 0,
      churnTotal: 0, churnRecorrente: 0, churnM0: 0, churnReembolso: 0,
      churnLogoCount: 0, downsellTotal: 0, downsellCount: 0,
    });
  }, [monthlyData]);

  const toggleRow = (key: string) => {
    setExpandedRows(prev => prev.includes(key) ? prev.filter(r => r !== key) : [...prev, key]);
  };

  const churnPercentData = useMemo(() => {
    return displayData.map((period, index) => {
      if (index === 0) return null;
      const prevRecurring = displayData[index - 1].receitaRecorrente;
      if (prevRecurring === 0) return null;
      return (period.churnRecorrente / prevRecurring) * 100;
    });
  }, [displayData]);

  const handleDownload = () => {
    const rows = [
      { metric: 'MRR', ...Object.fromEntries(displayData.map(d => [d.label, d.receitaRecorrente])), Total: totals.receitaRecorrente },
      { metric: 'Nº Clientes', ...Object.fromEntries(displayData.map(d => [d.label, d.numClientes])), Total: totals.numClientes },
      { metric: 'Monetização', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoTotal])), Total: totals.monetizacaoTotal },
      { metric: 'Churn', ...Object.fromEntries(displayData.map(d => [d.label, d.churnTotal])), Total: totals.churnTotal },
    ];
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Operação");
    XLSX.writeFile(wb, `operacao_${startDate}_${endDate}.xlsx`);
  };

  const renderRow = (
    label: string, key: string, values: number[], total: number,
    isExpandable = false, isSubRow = false, indent = 0, icon?: React.ReactNode
  ) => {
    const isExpanded = expandedRows.includes(key);
    return (
      <TableRow
        key={key}
        className={`${isSubRow ? 'bg-muted/30' : 'hover:bg-muted/50'} ${isExpandable ? 'cursor-pointer' : ''}`}
        onClick={isExpandable ? () => toggleRow(key) : undefined}
      >
        <TableCell className={`font-medium sticky left-0 bg-background ${isSubRow ? 'text-muted-foreground' : ''}`} style={{ paddingLeft: `${(isSubRow ? 32 : 0) + indent * 16}px` }}>
          <div className="flex items-center gap-2">
            {isExpandable && (isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />)}
            {!isExpandable && isSubRow && <span className="w-4" />}
            {icon}
            {label}
          </div>
        </TableCell>
        {values.map((value, i) => (
          <TableCell key={i} className={`text-right ${value < 0 ? 'text-destructive' : ''}`}>
            {formatBRL(value)}
          </TableCell>
        ))}
        <TableCell className={`text-right font-bold ${total < 0 ? 'text-destructive' : ''}`}>
          {formatBRL(total)}
        </TableCell>
      </TableRow>
    );
  };

  const renderCountRow = (label: string, key: string, values: number[], total: number, indent = 0) => (
    <TableRow key={key} className="bg-muted/30">
      <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: `${32 + indent * 16}px` }}>
        <div className="flex items-center gap-2"><span className="w-4" />{label}</div>
      </TableCell>
      {values.map((v, i) => <TableCell key={i} className="text-right">{v}</TableCell>)}
      <TableCell className="text-right font-bold">{total}</TableCell>
    </TableRow>
  );

  const renderPercentRow = (label: string, key: string, values: (number | null)[], thresholds?: { warning: number; danger: number }, indent = 0) => (
    <TableRow key={key} className="bg-muted/30">
      <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: `${32 + indent * 16}px` }}>
        <div className="flex items-center gap-2"><span className="w-4" />{label}</div>
      </TableCell>
      {values.map((p, i) => (
        <TableCell key={i} className={`text-right text-sm ${
          p === null ? 'text-muted-foreground' :
          thresholds && p > thresholds.danger ? 'text-destructive' :
          thresholds && p > thresholds.warning ? 'text-amber-600' : ''
        }`}>
          {p === null ? '-' : `${p.toFixed(1)}%`}
        </TableCell>
      ))}
      <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
    </TableRow>
  );

  // Current MRR
  const currentMRR = useMemo(() => {
    const now = format(new Date(), 'yyyy-MM');
    const current = monthlyData.find(d => d.key === now);
    if (current) return { mrr: current.receitaRecorrente, clients: current.numClientes };
    const past = monthlyData.filter(d => d.key <= now);
    if (past.length > 0) return { mrr: past[past.length - 1].receitaRecorrente, clients: past[past.length - 1].numClientes };
    return { mrr: 0, clients: 0 };
  }, [monthlyData]);

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Select value={selectedMember} onValueChange={setSelectedMember}>
              <SelectTrigger className="w-64 h-9">
                <UsersIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                <SelectValue placeholder="Todos os coordenadores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os coordenadores</SelectItem>
                {teamMembers.map(m => (
                  <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleDownload} size="sm">
              <Download className="h-4 w-4 mr-1" />
              Baixar
            </Button>
            <Button variant={showFilters ? "default" : "outline"} size="sm" onClick={() => setShowFilters(!showFilters)}>
              <SlidersHorizontal className="h-4 w-4 mr-1" />
              {showFilters ? 'Ocultar filtros' : 'Filtros'}
            </Button>
          </div>
        </div>

        {showFilters && (
          <Card className="border-border/50">
            <CardContent className="pt-4 pb-4 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Período:</span>
                {[
                  { label: 'Período total', start: earliestDate, end: format(new Date(), 'yyyy-MM') },
                  { label: 'Ano atual', start: `${currentYear}-01`, end: `${currentYear}-12` },
                  { label: 'Último ano', start: `${currentYear - 1}-01`, end: `${currentYear - 1}-12` },
                  { label: 'Últimos 6m', start: format(addMonths(new Date(), -5), 'yyyy-MM'), end: format(new Date(), 'yyyy-MM') },
                  { label: 'Últimos 12m', start: format(addMonths(new Date(), -11), 'yyyy-MM'), end: format(new Date(), 'yyyy-MM') },
                ].map(preset => {
                  const isActive = startDate === preset.start && endDate === preset.end;
                  return (
                    <Badge key={preset.label} variant={isActive ? 'default' : 'outline'}
                      className="cursor-pointer text-xs px-3 py-1.5 hover:opacity-80 transition-opacity"
                      onClick={() => { setStartDate(preset.start); setEndDate(preset.end); }}>
                      {preset.label}
                    </Badge>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/50">
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">De:</Label>
                  <Select value={startDate} onValueChange={setStartDate}>
                    <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 5 }, (_, yi) => {
                        const y = currentYear - 2 + yi;
                        return Array.from({ length: 12 }, (_, mi) => {
                          const v = `${y}-${(mi + 1).toString().padStart(2, '0')}`;
                          return <SelectItem key={v} value={v}>{format(new Date(y, mi), 'MMM yyyy', { locale: ptBR })}</SelectItem>;
                        });
                      }).flat()}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Até:</Label>
                  <Select value={endDate} onValueChange={setEndDate}>
                    <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 5 }, (_, yi) => {
                        const y = currentYear - 2 + yi;
                        return Array.from({ length: 12 }, (_, mi) => {
                          const v = `${y}-${(mi + 1).toString().padStart(2, '0')}`;
                          return <SelectItem key={v} value={v}>{format(new Date(y, mi), 'MMM yyyy', { locale: ptBR })}</SelectItem>;
                        });
                      }).flat()}
                    </SelectContent>
                  </Select>
                </div>
                <div className="h-6 w-px bg-border/50" />
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Visualização:</Label>
                  <Select value={viewGranularity} onValueChange={(v) => setViewGranularity(v as ViewGranularity)}>
                    <SelectTrigger className="w-28 h-8 text-xs">
                      <Calendar className="h-3 w-3 mr-1" /><SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Mensal</SelectItem>
                      <SelectItem value="quarterly">Trimestral</SelectItem>
                      <SelectItem value="yearly">Anual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              MRR Atual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatBRL(currentMRR.mrr)}</p>
            <p className="text-xs text-muted-foreground">{currentMRR.clients} clientes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Monetização
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatBRL(totals.monetizacaoTotal)}</p>
            <p className="text-xs text-muted-foreground">{totals.monetizacaoCount} deals</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <UserMinus className="h-4 w-4 text-destructive" />
              Logo Churn
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">{totals.churnLogoCount}</p>
            <p className="text-xs text-muted-foreground">clientes perdidos</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-destructive" />
              Churn (R$)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-destructive">{formatBRL(totals.churnTotal)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table */}
      <Card>
        <CardContent className="p-0">
          <ScrollArea className="w-full">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky left-0 bg-background min-w-[200px]">Métrica</TableHead>
                  {displayData.map(m => (
                    <TableHead key={m.key} className="text-right min-w-[100px]">{m.label}</TableHead>
                  ))}
                  <TableHead className="text-right min-w-[120px] font-bold">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* MRR */}
                {renderRow('MRR', 'mrr', displayData.map(m => m.receitaRecorrente), totals.receitaRecorrente, true, false, 0, <RefreshCw className="h-4 w-4 text-primary" />)}
                {expandedRows.includes('mrr') && (
                  <>
                    {renderCountRow('Nº Clientes', 'mrr-clientes', displayData.map(m => m.numClientes), totals.numClientes)}
                    <TableRow className="bg-muted/30">
                      <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground pl-8">
                        <div className="flex items-center gap-2"><span className="w-4" />Ticket Médio</div>
                      </TableCell>
                      {displayData.map((m, i) => (
                        <TableCell key={i} className="text-right">{m.ticketMedio > 0 ? formatBRL(m.ticketMedio) : '-'}</TableCell>
                      ))}
                      <TableCell className="text-right font-bold">
                        {totals.numClientes > 0 ? formatBRL(totals.receitaRecorrente / totals.numClientes) : '-'}
                      </TableCell>
                    </TableRow>
                  </>
                )}

                {/* Retenção */}
                <TableRow
                  className="bg-primary/10 border-t-2 border-primary/30 cursor-pointer hover:bg-primary/15 font-bold"
                  onClick={() => toggleRow('retencao')}
                >
                  <TableCell className="font-bold sticky left-0 bg-background">
                    <div className="flex items-center gap-2">
                      {expandedRows.includes('retencao') ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      <RefreshCw className="h-4 w-4 text-primary" />
                      Retenção
                    </div>
                  </TableCell>
                  {displayData.map((m, i) => {
                    const retencao = m.monetizacaoTotal - m.churnTotal;
                    return (
                      <TableCell key={i} className={`text-right font-bold ${retencao >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                        {formatBRL(retencao)}
                      </TableCell>
                    );
                  })}
                  <TableCell className={`text-right font-bold ${(totals.monetizacaoTotal - totals.churnTotal) >= 0 ? 'text-green-600' : 'text-destructive'}`}>
                    {formatBRL(totals.monetizacaoTotal - totals.churnTotal)}
                  </TableCell>
                </TableRow>

                {expandedRows.includes('retencao') && (
                  <>
                    {/* NRR */}
                    <TableRow className="bg-primary/5">
                      <TableCell className="font-semibold sticky left-0 bg-background" style={{ paddingLeft: '16px' }}>
                        <div className="flex items-center gap-2">
                          <TrendingUp className="h-3 w-3 text-primary" />
                          NRR Geral (%)
                        </div>
                      </TableCell>
                      {displayData.map((m, i) => {
                        const rec = m.receitaRecorrente;
                        if (!rec || rec <= 0) return <TableCell key={i} className="text-right text-muted-foreground">-</TableCell>;
                        const nrr = ((rec + m.monetizacaoTotal - m.churnTotal) / rec) * 100;
                        return (
                          <TableCell key={i} className={`text-right font-semibold ${nrr >= 100 ? 'text-green-600' : 'text-destructive'}`}>
                            {nrr.toFixed(1)}%
                          </TableCell>
                        );
                      })}
                      <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
                    </TableRow>

                    {/* Monetização */}
                    {renderRow('Monetização', 'monetizacao', displayData.map(m => m.monetizacaoTotal), totals.monetizacaoTotal, true, false, 1, <TrendingUp className="h-4 w-4 text-green-600" />)}
                    {expandedRows.includes('monetizacao') && (
                      <>
                        {renderCountRow('Nº Deals', 'mon-count', displayData.map(m => m.monetizacaoCount), totals.monetizacaoCount, 2)}
                        {renderRow('Recorrente', 'mon-rec', displayData.map(m => m.monetizacaoRecorrente), totals.monetizacaoRecorrente, false, true, 2)}
                        {renderRow('Stack Digital', 'mon-stack', displayData.map(m => m.monetizacaoStackDigital), totals.monetizacaoStackDigital, false, true, 2)}
                        {renderRow('Variável', 'mon-var', displayData.map(m => m.monetizacaoVariavel), totals.monetizacaoVariavel, false, true, 2)}
                        {renderRow('Escopo Fechado', 'mon-esc', displayData.map(m => m.monetizacaoEscopoFechado), totals.monetizacaoEscopoFechado, false, true, 2)}
                      </>
                    )}

                    {/* Churn */}
                    {renderRow('Churn', 'churn', displayData.map(m => -m.churnTotal), -totals.churnTotal, true, false, 1, <UserMinus className="h-4 w-4 text-destructive" />)}
                    {expandedRows.includes('churn') && (
                      <>
                        {renderCountRow('Logo Churn (Qtd)', 'ch-logo', displayData.map(m => m.churnLogoCount), totals.churnLogoCount, 2)}
                        {renderPercentRow('Taxa Churn Logo', 'ch-logo-taxa', displayData.map(m => m.churnLogoTaxa > 0 ? m.churnLogoTaxa : null), { warning: 3, danger: 5 }, 2)}
                        {renderRow('Churn Recorrente', 'ch-rec', displayData.map(m => -m.churnRecorrente), -totals.churnRecorrente, false, true, 2)}
                        {renderPercentRow('% Churn (R$)', 'ch-pct', churnPercentData, { warning: 3, danger: 5 }, 2)}
                        {renderRow('Churn M0', 'ch-m0', displayData.map(m => -m.churnM0), -totals.churnM0, false, true, 2)}
                        {renderRow('Reembolso', 'ch-reemb', displayData.map(m => -m.churnReembolso), -totals.churnReembolso, false, true, 2)}
                        {renderRow('Downsell', 'ch-ds', displayData.map(m => -m.downsellTotal), -totals.downsellTotal, false, true, 2)}
                        {renderCountRow('Nº Downsells', 'ch-ds-count', displayData.map(m => m.downsellCount), totals.downsellCount, 2)}
                      </>
                    )}
                  </>
                )}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
