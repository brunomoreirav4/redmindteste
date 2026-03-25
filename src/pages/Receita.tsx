import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { Label } from "@/components/ui/label";
import { ChevronDown, ChevronRight, TrendingUp, TrendingDown, DollarSign, RefreshCw, Calendar, Download, Users, UserMinus, SlidersHorizontal, X } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import * as XLSX from 'xlsx';
import { format, addMonths } from "date-fns";
import { ReceitaOperacao } from "@/components/ReceitaOperacao";
import { ptBR } from "date-fns/locale";
import { useSales } from "@/hooks/useSales";
import { useMonetizacaoDeals } from "@/hooks/useMonetizacaoDeals";
import { useChurnRecords } from "@/hooks/useChurnRecords";
import { useClients } from "@/hooks/useClients";
import { useLeads } from "@/hooks/useLeads";

const formatBRL = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatPercent = (value: number) => {
  if (!isFinite(value) || isNaN(value)) return '-';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
};

type ViewGranularity = 'monthly' | 'quarterly' | 'yearly';

interface BreakdownItem {
  count: number;
  value: number;
}

interface PeriodData {
  label: string;
  key: string;
  fullLabel: string;
  receitaTotal: number;
  receitaRecorrente: number;
  numClientes: number;
  ticketMedio: number;
  // Aquisição
  aquisicaoTotal: number;
  aquisicaoRecorrente: number;
  aquisicaoEscopoFechado: number;
  aquisicaoFeeEscopo: number; // fee + escopo (sem multiplicador de contrato)
  aquisicaoCount: number;
  aquisicaoByOrigin: Record<string, BreakdownItem>;
  aquisicaoByTipo: Record<string, BreakdownItem>;
  // Monetização
  monetizacaoTotal: number;
  monetizacaoRecorrente: number;
  monetizacaoStackDigital: number;
  monetizacaoVariavel: number;
  monetizacaoEscopoFechado: number;
  monetizacaoCount: number;
  // Churn
  churnTotal: number;
  churnRecorrente: number;
  churnEscopoFechado: number;
  churnM0: number;
  churnReembolso: number;
  churnLogoCount: number;
  churnLogoTaxa: number;
  churnLogoRecorrenteCount: number;
  churnLogoRecorrenteTaxa: number;
  downsellTotal: number;
  downsellCount: number;
  // Broker
  brokerInvestimento: number;
  brokerReceita: number;
  brokerVendas: number;
  brokerLeads: number;
  brokerCMQL: number;
  brokerRoas: number;
  brokerConversionRate: number;
  monthKeys?: string[];
}

interface DrillDownData {
  type: string;
  items: Array<{
    id: string;
    name: string;
    client: string;
    value: number;
    date: string;
    subtype?: string;
  }>;
}

const ORIGINS_NORMALIZED: Record<string, string> = {
  'broker': 'Broker',
  'deal broker': 'Broker',
  'portal': 'Broker',
  'recomendação': 'Indicação',
  'indicação': 'Indicação',
  'indicacao': 'Indicação',
  'recuperação matriz': 'Indicação',
  'atribuição': 'Atribuição',
  'outbound': 'Outbound',
  'eventos': 'Eventos',
  'colab': 'Colab',
  'anuncio': 'Anúncio',
  'organico': 'Orgânico',
  'm&a': 'M&A',
};

const normalizeOrigin = (origin: string | null | undefined): string => {
  if (!origin) return 'Outros';
  const normalized = ORIGINS_NORMALIZED[origin.toLowerCase()];
  return normalized || origin;
};

const PRODUCT_TYPES = ['Saber', 'Ter', 'Executar', 'Potencializar'];
const BASE_ORIGIN_TYPES = ['Broker', 'Indicação', 'Outbound', 'Atribuição', 'Eventos', 'Colab', 'Anúncio', 'Orgânico', 'M&A', 'Recomendação', 'Deal broker', 'Portal', 'Recuperação Matriz', 'Outros'];

export default function Receita() {
  const currentYear = new Date().getFullYear();
  const [startDate, setStartDate] = useState(`${currentYear}-01`);
  const [endDate, setEndDate] = useState(`${currentYear}-12`);
  const [viewGranularity, setViewGranularity] = useState<ViewGranularity>('monthly');
  const [expandedRows, setExpandedRows] = useState<string[]>(['receita', 'retencao', 'aquisicao', 'churn']);
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [drillDownData, setDrillDownData] = useState<DrillDownData | null>(null);
  const [drillDownMonth, setDrillDownMonth] = useState<string>("");
  const [showFilters, setShowFilters] = useState(true);

  const { data: sales = [], isLoading: loadingSales } = useSales({});
  const { deals, loading: loadingDeals } = useMonetizacaoDeals();
  const { churnRecords, isLoading: loadingChurn } = useChurnRecords();
  const { data: clients = [] } = useClients();
  const { leads, loading: loadingLeads } = useLeads();

  const clientsMap = useMemo(() => {
    const map = new Map<string, string>();
    clients.forEach(c => map.set(c.id, c.name));
    return map;
  }, [clients]);

  // Compute earliest available date from all data sources
  const earliestDate = useMemo(() => {
    const dates: string[] = [];
    sales.forEach(s => {
      const d = s.sale_date || s.created_at;
      if (d) dates.push(d.substring(0, 7));
    });
    deals.forEach(d => {
      if (d.data_ganho) dates.push(d.data_ganho.substring(0, 7));
      if (d.data_mao_levantada) dates.push(d.data_mao_levantada.substring(0, 7));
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

  // Helper function to extract YYYY-MM from a date string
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

  // Create a map of client last payment month (from churn records)
  const { clientLastPaymentById, clientLastPaymentByName } = useMemo(() => {
    const byId = new Map<string, string>();
    const byName = new Map<string, string>();
    
    churnRecords.forEach(churn => {
      const tipoTerminaContrato = churn.tipo === 'churn' || churn.tipo === 'churn_m0' || churn.tipo === 'reembolso';
      const statusRealizado = churn.status === 'realizado';
      
      if (tipoTerminaContrato && statusRealizado && churn.client_id && churn.data_ultimo_pagamento) {
        const lastPaymentMonth = extractYearMonth(churn.data_ultimo_pagamento);
        if (!lastPaymentMonth) return;
        
        const existingById = byId.get(churn.client_id);
        if (!existingById || lastPaymentMonth < existingById) {
          byId.set(churn.client_id, lastPaymentMonth);
        }
        
        const clientName = (churn as any).client_name?.toLowerCase().trim();
        if (clientName) {
          const existingByName = byName.get(clientName);
          if (!existingByName || lastPaymentMonth < existingByName) {
            byName.set(clientName, lastPaymentMonth);
          }
        }
      }
    });
    
    return { clientLastPaymentById: byId, clientLastPaymentByName: byName };
  }, [churnRecords]);

  const getClientLastPaymentMonth = (clientId: string | null | undefined, clientName: string | null | undefined): string | undefined => {
    if (clientId) {
      const byId = clientLastPaymentById.get(clientId);
      if (byId) return byId;
    }
    if (clientName) {
      const normalizedName = clientName.toLowerCase().trim();
      return clientLastPaymentByName.get(normalizedName);
    }
    return undefined;
  };

  const clientEndDates = useMemo(() => {
    const map = new Map<string, string | null>();
    clients.forEach(c => {
      const churnLastPayment = getClientLastPaymentMonth(c.id, c.name);
      if (churnLastPayment) {
        map.set(c.id, churnLastPayment + '-28');
      } else {
        map.set(c.id, c.client_end_date || null);
      }
    });
    return map;
  }, [clients, clientLastPaymentById, clientLastPaymentByName]);

  // Calculate monthly data
  const monthlyData = useMemo(() => {
    const createEmptyBreakdown = () => ({} as Record<string, BreakdownItem>);
    
    const data: PeriodData[] = allMonths.map(m => ({
      label: m.label,
      key: m.key,
      fullLabel: m.fullLabel,
      receitaTotal: 0,
      receitaRecorrente: 0,
      numClientes: 0,
      ticketMedio: 0,
      aquisicaoTotal: 0,
      aquisicaoRecorrente: 0,
      aquisicaoEscopoFechado: 0,
      aquisicaoFeeEscopo: 0,
      aquisicaoCount: 0,
      aquisicaoByOrigin: createEmptyBreakdown(),
      aquisicaoByTipo: createEmptyBreakdown(),
      monetizacaoTotal: 0,
      monetizacaoRecorrente: 0,
      monetizacaoStackDigital: 0,
      monetizacaoVariavel: 0,
      monetizacaoEscopoFechado: 0,
      monetizacaoCount: 0,
      churnTotal: 0,
      churnRecorrente: 0,
      churnEscopoFechado: 0,
      churnM0: 0,
      churnReembolso: 0,
      churnLogoCount: 0,
      churnLogoTaxa: 0,
      churnLogoRecorrenteCount: 0,
      churnLogoRecorrenteTaxa: 0,
      downsellTotal: 0,
      downsellCount: 0,
      brokerInvestimento: 0,
      brokerReceita: 0,
      brokerVendas: 0,
      brokerLeads: 0,
      brokerCMQL: 0,
      brokerRoas: 0,
      brokerConversionRate: 0,
    }));

    const currentMonth = format(new Date(), 'yyyy-MM');
    const clientRecurringRevenue = new Map<string, Map<string, { startMonth: string; value: number; endMonth?: string; isMA?: boolean }>>();

    // Process sales (acquisition)
    sales.forEach(sale => {
      const saleDate = sale.sale_date || sale.created_at;
      if (!saleDate) return;
      
      const saleMonth = saleDate.substring(0, 7);
      const monthIndex = data.findIndex(d => d.key === saleMonth);
      const feeValue = sale.fee_value || 0;
      const escopoValue = sale.escopo_value || 0;
      const isMA = normalizeOrigin(sale.lead_origin) === 'M&A';
      
      // Calcular valor total de aquisição considerando duração do contrato
      const duracao = (sale as any).duracao_contrato;
      const multiplicador = duracao === 'semestral' ? 6 : duracao === 'anual' ? 12 : 1;
      const feeContratoTotal = feeValue * multiplicador;
      const totalAquisicao = feeContratoTotal + escopoValue;
      
      // Adicionar ao aquisição apenas se estiver no range E não for M&A
      if (monthIndex !== -1 && !isMA) {
        data[monthIndex].aquisicaoRecorrente += feeContratoTotal;
        data[monthIndex].aquisicaoEscopoFechado += escopoValue;
        data[monthIndex].aquisicaoFeeEscopo += feeValue + escopoValue;
        data[monthIndex].aquisicaoTotal += totalAquisicao;
        data[monthIndex].aquisicaoCount += 1;
        
        // By Origin
        const origin = normalizeOrigin(sale.lead_origin);
        if (!data[monthIndex].aquisicaoByOrigin[origin]) {
          data[monthIndex].aquisicaoByOrigin[origin] = { count: 0, value: 0 };
        }
        data[monthIndex].aquisicaoByOrigin[origin].count += 1;
        data[monthIndex].aquisicaoByOrigin[origin].value += totalAquisicao;
        
        // By Product Type
        const tipo = sale.sale_type || 'Outros';
        if (!data[monthIndex].aquisicaoByTipo[tipo]) {
          data[monthIndex].aquisicaoByTipo[tipo] = { count: 0, value: 0 };
        }
        data[monthIndex].aquisicaoByTipo[tipo].count += 1;
        data[monthIndex].aquisicaoByTipo[tipo].value += totalAquisicao;
      }
      
      // SEMPRE adicionar ao clientRecurringRevenue se tiver client_id e fee > 0
      if (sale.client_id && feeValue > 0) {
        if (!clientRecurringRevenue.has(sale.client_id)) {
          clientRecurringRevenue.set(sale.client_id, new Map());
        }
        const churnEndMonth = getClientLastPaymentMonth(sale.client_id, sale.client_name);
        const endMonth = churnEndMonth || undefined;

        const sourceKey = `sale_${sale.id}`;
        clientRecurringRevenue.get(sale.client_id)!.set(sourceKey, {
          startMonth: saleMonth,
          value: feeValue,
          endMonth,
          isMA,
        });
      }
    });


    // Process monetization deals (only won deals)
    const wonDeals = deals.filter(d => d.status?.toLowerCase() === 'ganho');
    wonDeals.forEach(deal => {
      const dealDate = deal.data_ganho || deal.created_at;
      if (!dealDate) return;
      
      const dealMonth = dealDate.substring(0, 7);
      const monthIndex = data.findIndex(d => d.key === dealMonth);
      const feeValue = deal.fee_value || 0;
      const otValue = deal.ot_value || 0;
      const totalValue = feeValue + otValue;
      const tipo = deal.tipo_monetizacao || '';
      
      if (monthIndex !== -1) {
        data[monthIndex].monetizacaoTotal += totalValue;
        data[monthIndex].monetizacaoCount += 1;
        
        switch (tipo) {
          case 'Recorrente':
            data[monthIndex].monetizacaoRecorrente += totalValue;
            break;
          case 'Stack Digital':
            data[monthIndex].monetizacaoStackDigital += totalValue;
            break;
          case 'Variável':
            data[monthIndex].monetizacaoVariavel += totalValue;
            break;
          case 'One Time':
          default:
            data[monthIndex].monetizacaoEscopoFechado += totalValue;
            break;
        }
      }
      
      // SEMPRE adicionar deals recorrentes ao clientRecurringRevenue
      if (tipo === 'Recorrente' && deal.client_id && feeValue > 0) {
        if (!clientRecurringRevenue.has(deal.client_id)) {
          clientRecurringRevenue.set(deal.client_id, new Map());
        }
        const churnEndMonth = getClientLastPaymentMonth(deal.client_id, clientsMap.get(deal.client_id));
        const endMonth = churnEndMonth || undefined;

        const sourceKey = `deal_${deal.id}`;
        clientRecurringRevenue.get(deal.client_id)!.set(sourceKey, {
          startMonth: dealMonth,
          value: feeValue,
          endMonth,
        });
      }
    });

    // Process churn records - count unique clients per month
    const churnClientsByMonth = new Map<string, Set<string>>();
    const churnRecorrenteClientsByMonth = new Map<string, Set<string>>();
    
    churnRecords.forEach(churn => {
      const lastPaymentDate = churn.data_ultimo_pagamento || churn.data_solicitacao;
      if (!lastPaymentDate) return;
      
      const isChurnM0 = churn.tipo === 'churn_m0';
      const isReembolso = churn.tipo === 'reembolso';
      const isDownsell = churn.tipo === 'downsell';
      let churnMonth: string;
      
      if (isChurnM0 || isReembolso) {
        churnMonth = extractYearMonth(churn.data_solicitacao) || extractYearMonth(lastPaymentDate) || '';
      } else {
        const lastPaymentMonth = extractYearMonth(lastPaymentDate);
        if (lastPaymentMonth) {
          const [year, month] = lastPaymentMonth.split('-').map(Number);
          const nextDate = new Date(year, month, 1);
          churnMonth = format(nextDate, 'yyyy-MM');
        } else {
          const baseDate = new Date(lastPaymentDate);
          churnMonth = format(addMonths(baseDate, 1), 'yyyy-MM');
        }
      }
      
      const monthIndex = data.findIndex(d => d.key === churnMonth);
      
      if (monthIndex !== -1) {
        const valor = churn.valor || 0;
        
        switch (churn.tipo) {
          case 'churn':
            data[monthIndex].churnRecorrente += valor;
            data[monthIndex].churnTotal += valor;
            // Count logo churn (unique clients)
            if (churn.client_id && churn.status === 'realizado') {
              if (!churnClientsByMonth.has(churnMonth)) {
                churnClientsByMonth.set(churnMonth, new Set());
              }
              churnClientsByMonth.get(churnMonth)!.add(churn.client_id);
              // Count recurring logo churn separately
              if (!churnRecorrenteClientsByMonth.has(churnMonth)) {
                churnRecorrenteClientsByMonth.set(churnMonth, new Set());
              }
              churnRecorrenteClientsByMonth.get(churnMonth)!.add(churn.client_id);
            }
            if (churn.client_id) {
              const entriesMap = clientRecurringRevenue.get(churn.client_id);
              if (entriesMap && entriesMap.size > 0) {
                const endMonthValue = extractYearMonth(churn.data_ultimo_pagamento) || undefined;
                entriesMap.forEach(entry => {
                  if (!entry.endMonth) {
                    entry.endMonth = endMonthValue;
                  }
                });
              }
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
            // Count logo churn for M0
            if (churn.client_id && churn.status === 'realizado') {
              if (!churnClientsByMonth.has(churnMonth)) {
                churnClientsByMonth.set(churnMonth, new Set());
              }
              churnClientsByMonth.get(churnMonth)!.add(churn.client_id);
            }
            if (churn.client_id) {
              const entriesMap = clientRecurringRevenue.get(churn.client_id);
              if (entriesMap && entriesMap.size > 0) {
                entriesMap.forEach(entry => {
                  const startDate = new Date(entry.startMonth + '-01');
                  const monthBefore = format(addMonths(startDate, -1), 'yyyy-MM');
                  entry.endMonth = monthBefore;
                });
              }
            }
            break;
          case 'reembolso':
            data[monthIndex].churnReembolso += valor;
            data[monthIndex].churnTotal += valor;
            // Count logo churn for reembolso
            if (churn.client_id && churn.status === 'realizado') {
              if (!churnClientsByMonth.has(churnMonth)) {
                churnClientsByMonth.set(churnMonth, new Set());
              }
              churnClientsByMonth.get(churnMonth)!.add(churn.client_id);
            }
            break;
        }
      }
    });

    // Set logo churn count per month
    churnClientsByMonth.forEach((clientSet, month) => {
      const monthIndex = data.findIndex(d => d.key === month);
      if (monthIndex !== -1) {
        data[monthIndex].churnLogoCount = clientSet.size;
      }
    });

    // Set recurring logo churn count per month
    churnRecorrenteClientsByMonth.forEach((clientSet, month) => {
      const monthIndex = data.findIndex(d => d.key === month);
      if (monthIndex !== -1) {
        data[monthIndex].churnLogoRecorrenteCount = clientSet.size;
      }
    });

    // Calculate broker metrics
    const brokerLeads = leads.filter(l => l.origin?.toLowerCase() === 'broker');
    
    brokerLeads.forEach(lead => {
      const leadDate = lead.data_compra || lead.data_recomendacao || lead.created_at;
      if (!leadDate) return;
      
      const leadMonth = leadDate.substring(0, 7);
      const monthIndex = data.findIndex(d => d.key === leadMonth);
      
      if (monthIndex !== -1) {
        data[monthIndex].brokerInvestimento += lead.valor_lead || 0;
        data[monthIndex].brokerLeads += 1;
      }
    });

    // Calculate broker revenue from sales with lead_origin broker
    sales.filter(s => s.lead_origin?.toLowerCase() === 'broker' || s.lead_origin === 'Deal broker').forEach(sale => {
      const saleDate = sale.sale_date || sale.created_at;
      if (!saleDate) return;
      
      const saleMonth = saleDate.substring(0, 7);
      const monthIndex = data.findIndex(d => d.key === saleMonth);
      
      if (monthIndex !== -1) {
        const totalValue = (sale.fee_value || 0) + (sale.escopo_value || 0);
        data[monthIndex].brokerReceita += totalValue;
        data[monthIndex].brokerVendas += 1;
      }
    });

    // Calculate recurring revenue for each month
    data.forEach((monthData, monthIndex) => {
      let totalRecurring = 0;
      const clientsWithRecurringFee = new Set<string>();
      
      clientRecurringRevenue.forEach((entriesMap, clientId) => {
        let clientTotal = 0;
        let clientHadFee = false;
        
        entriesMap.forEach((entry) => {
          if (entry.value <= 0) return;
          
          const startMonth = entry.startMonth;
          const endMonth = entry.endMonth || currentMonth;
          
          if (endMonth < monthData.key) return;
          // M&A: receita recorrente começa no mesmo mês; outros: mês seguinte
          if (entry.isMA) {
            if (startMonth > monthData.key) return;
          } else {
            if (startMonth >= monthData.key) return;
          }
          
          clientTotal += entry.value;
          clientHadFee = true;
        });
        
        // Aplicar downsells
        const clientName = clients.find(c => c.id === clientId)?.name;
        const normalizedClientName = clientName?.toLowerCase().trim();
        
        const clientDownsells = churnRecords.filter(c => {
          if (c.tipo !== 'downsell') return false;
          if (c.client_id === clientId) return true;
          const churnClientName = (c as any).client_name?.toLowerCase().trim();
          if (normalizedClientName && churnClientName && normalizedClientName === churnClientName) return true;
          return false;
        });
        
        let totalDownsellApplied = 0;
        clientDownsells.forEach(downsell => {
          const lastPaymentDate = downsell.data_ultimo_pagamento || downsell.data_solicitacao;
          if (!lastPaymentDate) return;
          const downsellMonth = format(addMonths(new Date(lastPaymentDate), 1), 'yyyy-MM');
          if (monthData.key >= downsellMonth) {
            totalDownsellApplied += downsell.valor || 0;
          }
        });
        
        clientTotal = Math.max(0, clientTotal - totalDownsellApplied);
        
        if (clientTotal > 0) {
          totalRecurring += clientTotal;
        }
        
        if (clientHadFee) {
          const hasActiveVariable = deals.some(d => 
            d.client_id === clientId && 
            d.status?.toLowerCase() === 'ganho' && 
            d.tipo_monetizacao === 'Variável'
          );
          
          if (clientTotal > 0 || hasActiveVariable) {
            clientsWithRecurringFee.add(clientId);
          }
        }
      });
      
      monthData.receitaRecorrente = totalRecurring;
      monthData.numClientes = clientsWithRecurringFee.size;
      
      // Calculate churn logo taxa (based on previous month's client count)
      if (monthIndex > 0) {
        const prevMonthClients = data[monthIndex - 1].numClientes;
        if (prevMonthClients > 0) {
          monthData.churnLogoTaxa = (monthData.churnLogoCount / prevMonthClients) * 100;
          monthData.churnLogoRecorrenteTaxa = (monthData.churnLogoRecorrenteCount / prevMonthClients) * 100;
        }
      }
      
      monthData.receitaTotal = 
        monthData.aquisicaoFeeEscopo + 
        monthData.monetizacaoRecorrente + 
        monthData.receitaRecorrente -
        monthData.churnReembolso -
        monthData.churnM0;
      
      // Calculate broker ROAS and CMQL
      if (monthData.brokerInvestimento > 0) {
        monthData.brokerRoas = monthData.brokerReceita / monthData.brokerInvestimento;
      }
      if (monthData.brokerLeads > 0) {
        monthData.brokerCMQL = monthData.brokerInvestimento / monthData.brokerLeads;
        monthData.brokerConversionRate = (monthData.brokerVendas / monthData.brokerLeads) * 100;
      }
      
      // Calculate ticket médio
      if (monthData.numClientes > 0) {
        monthData.ticketMedio = monthData.receitaRecorrente / monthData.numClientes;
      }
    });

    return data;
  }, [sales, deals, churnRecords, leads, allMonths, clientEndDates, clientsMap]);

  // Aggregate data by granularity
  const displayData = useMemo(() => {
    if (viewGranularity === 'monthly') {
      return monthlyData;
    }

    const aggregateBreakdown = (breakdowns: Record<string, BreakdownItem>[]): Record<string, BreakdownItem> => {
      const result: Record<string, BreakdownItem> = {};
      breakdowns.forEach(b => {
        Object.entries(b).forEach(([key, value]) => {
          if (!result[key]) {
            result[key] = { count: 0, value: 0 };
          }
          result[key].count += value.count;
          result[key].value += value.value;
        });
      });
      return result;
    };

    const aggregated: PeriodData[] = [];
    
    if (viewGranularity === 'quarterly') {
      const quarters = new Map<string, { data: PeriodData; months: PeriodData[] }>();
      
      monthlyData.forEach(month => {
        const [year, monthNum] = month.key.split('-');
        const quarter = Math.ceil(parseInt(monthNum) / 3);
        const quarterKey = `${year}-Q${quarter}`;
        
        if (!quarters.has(quarterKey)) {
          quarters.set(quarterKey, {
            data: {
              label: `Q${quarter}`,
              key: quarterKey,
              fullLabel: `${quarter}º Trimestre ${year}`,
              receitaTotal: 0,
              receitaRecorrente: 0,
              numClientes: 0,
              ticketMedio: 0,
               aquisicaoTotal: 0,
               aquisicaoRecorrente: 0,
               aquisicaoEscopoFechado: 0,
               aquisicaoFeeEscopo: 0,
               aquisicaoCount: 0,
              aquisicaoByOrigin: {},
              aquisicaoByTipo: {},
              monetizacaoTotal: 0,
              monetizacaoRecorrente: 0,
              monetizacaoStackDigital: 0,
              monetizacaoVariavel: 0,
              monetizacaoEscopoFechado: 0,
              monetizacaoCount: 0,
              churnTotal: 0,
              churnRecorrente: 0,
              churnEscopoFechado: 0,
              churnM0: 0,
              churnReembolso: 0,
              churnLogoCount: 0,
              churnLogoTaxa: 0,
              churnLogoRecorrenteCount: 0,
              churnLogoRecorrenteTaxa: 0,
              downsellTotal: 0,
              downsellCount: 0,
              brokerInvestimento: 0,
              brokerReceita: 0,
              brokerVendas: 0,
              brokerLeads: 0,
              brokerCMQL: 0,
              brokerRoas: 0,
              brokerConversionRate: 0,
              monthKeys: [],
            },
            months: [],
          });
        }
        
        const q = quarters.get(quarterKey)!;
        q.months.push(month);
        q.data.receitaTotal += month.receitaTotal;
        q.data.receitaRecorrente += month.receitaRecorrente;
        q.data.numClientes = Math.max(q.data.numClientes, month.numClientes);
        q.data.aquisicaoTotal += month.aquisicaoTotal;
        q.data.aquisicaoRecorrente += month.aquisicaoRecorrente;
        q.data.aquisicaoEscopoFechado += month.aquisicaoEscopoFechado;
        q.data.aquisicaoFeeEscopo += month.aquisicaoFeeEscopo;
        q.data.aquisicaoCount += month.aquisicaoCount;
        q.data.monetizacaoTotal += month.monetizacaoTotal;
        q.data.monetizacaoRecorrente += month.monetizacaoRecorrente;
        q.data.monetizacaoStackDigital += month.monetizacaoStackDigital;
        q.data.monetizacaoVariavel += month.monetizacaoVariavel;
        q.data.monetizacaoEscopoFechado += month.monetizacaoEscopoFechado;
        q.data.monetizacaoCount += month.monetizacaoCount;
        q.data.churnTotal += month.churnTotal;
        q.data.churnRecorrente += month.churnRecorrente;
        q.data.churnEscopoFechado += month.churnEscopoFechado;
        q.data.churnM0 += month.churnM0;
        q.data.churnReembolso += month.churnReembolso;
        q.data.churnLogoCount += month.churnLogoCount;
        q.data.churnLogoRecorrenteCount += month.churnLogoRecorrenteCount;
        q.data.downsellTotal += month.downsellTotal;
        q.data.downsellCount += month.downsellCount;
        q.data.brokerInvestimento += month.brokerInvestimento;
        q.data.brokerReceita += month.brokerReceita;
        q.data.brokerVendas += month.brokerVendas;
        q.data.brokerLeads += month.brokerLeads;
        q.data.monthKeys?.push(month.key);
      });
      
      quarters.forEach(q => {
        q.data.brokerRoas = q.data.brokerInvestimento > 0 ? q.data.brokerReceita / q.data.brokerInvestimento : 0;
        q.data.brokerCMQL = q.data.brokerLeads > 0 ? q.data.brokerInvestimento / q.data.brokerLeads : 0;
        q.data.brokerConversionRate = q.data.brokerLeads > 0 ? (q.data.brokerVendas / q.data.brokerLeads) * 100 : 0;
        q.data.ticketMedio = q.data.numClientes > 0 ? q.data.receitaRecorrente / q.data.numClientes : 0;
        q.data.aquisicaoByOrigin = aggregateBreakdown(q.months.map(m => m.aquisicaoByOrigin));
        q.data.aquisicaoByTipo = aggregateBreakdown(q.months.map(m => m.aquisicaoByTipo));
        // Average churn taxa
        const validTaxas = q.months.filter(m => m.churnLogoTaxa > 0);
        q.data.churnLogoTaxa = validTaxas.length > 0 ? validTaxas.reduce((sum, m) => sum + m.churnLogoTaxa, 0) / validTaxas.length : 0;
        const validTaxasRec = q.months.filter(m => m.churnLogoRecorrenteTaxa > 0);
        q.data.churnLogoRecorrenteTaxa = validTaxasRec.length > 0 ? validTaxasRec.reduce((sum, m) => sum + m.churnLogoRecorrenteTaxa, 0) / validTaxasRec.length : 0;
      });
      
      aggregated.push(...Array.from(quarters.values()).map(q => q.data).sort((a, b) => a.key.localeCompare(b.key)));
    } else if (viewGranularity === 'yearly') {
      const years = new Map<string, { data: PeriodData; months: PeriodData[] }>();
      
      monthlyData.forEach(month => {
        const year = month.key.split('-')[0];
        
        if (!years.has(year)) {
          years.set(year, {
            data: {
              label: year,
              key: year,
              fullLabel: `Ano ${year}`,
              receitaTotal: 0,
              receitaRecorrente: 0,
              numClientes: 0,
              ticketMedio: 0,
               aquisicaoTotal: 0,
               aquisicaoRecorrente: 0,
               aquisicaoEscopoFechado: 0,
               aquisicaoFeeEscopo: 0,
               aquisicaoCount: 0,
              aquisicaoByOrigin: {},
              aquisicaoByTipo: {},
              monetizacaoTotal: 0,
              monetizacaoRecorrente: 0,
              monetizacaoStackDigital: 0,
              monetizacaoVariavel: 0,
              monetizacaoEscopoFechado: 0,
              monetizacaoCount: 0,
              churnTotal: 0,
              churnRecorrente: 0,
              churnEscopoFechado: 0,
              churnM0: 0,
              churnReembolso: 0,
              churnLogoCount: 0,
              churnLogoTaxa: 0,
              churnLogoRecorrenteCount: 0,
              churnLogoRecorrenteTaxa: 0,
              downsellTotal: 0,
              downsellCount: 0,
              brokerInvestimento: 0,
              brokerReceita: 0,
              brokerVendas: 0,
              brokerLeads: 0,
              brokerCMQL: 0,
              brokerRoas: 0,
              brokerConversionRate: 0,
              monthKeys: [],
            },
            months: [],
          });
        }
        
        const y = years.get(year)!;
        y.months.push(month);
        y.data.receitaTotal += month.receitaTotal;
        y.data.receitaRecorrente += month.receitaRecorrente;
        y.data.numClientes = Math.max(y.data.numClientes, month.numClientes);
        y.data.aquisicaoTotal += month.aquisicaoTotal;
        y.data.aquisicaoRecorrente += month.aquisicaoRecorrente;
        y.data.aquisicaoEscopoFechado += month.aquisicaoEscopoFechado;
        y.data.aquisicaoFeeEscopo += month.aquisicaoFeeEscopo;
        y.data.aquisicaoCount += month.aquisicaoCount;
        y.data.monetizacaoTotal += month.monetizacaoTotal;
        y.data.monetizacaoRecorrente += month.monetizacaoRecorrente;
        y.data.monetizacaoStackDigital += month.monetizacaoStackDigital;
        y.data.monetizacaoVariavel += month.monetizacaoVariavel;
        y.data.monetizacaoEscopoFechado += month.monetizacaoEscopoFechado;
        y.data.monetizacaoCount += month.monetizacaoCount;
        y.data.churnTotal += month.churnTotal;
        y.data.churnRecorrente += month.churnRecorrente;
        y.data.churnEscopoFechado += month.churnEscopoFechado;
        y.data.churnM0 += month.churnM0;
        y.data.churnReembolso += month.churnReembolso;
        y.data.churnLogoCount += month.churnLogoCount;
        y.data.churnLogoRecorrenteCount += month.churnLogoRecorrenteCount;
        y.data.downsellTotal += month.downsellTotal;
        y.data.downsellCount += month.downsellCount;
        y.data.brokerInvestimento += month.brokerInvestimento;
        y.data.brokerReceita += month.brokerReceita;
        y.data.brokerVendas += month.brokerVendas;
        y.data.brokerLeads += month.brokerLeads;
        y.data.monthKeys?.push(month.key);
      });
      
      years.forEach(y => {
        y.data.brokerRoas = y.data.brokerInvestimento > 0 ? y.data.brokerReceita / y.data.brokerInvestimento : 0;
        y.data.brokerCMQL = y.data.brokerLeads > 0 ? y.data.brokerInvestimento / y.data.brokerLeads : 0;
        y.data.brokerConversionRate = y.data.brokerLeads > 0 ? (y.data.brokerVendas / y.data.brokerLeads) * 100 : 0;
        y.data.ticketMedio = y.data.numClientes > 0 ? y.data.receitaRecorrente / y.data.numClientes : 0;
        y.data.aquisicaoByOrigin = aggregateBreakdown(y.months.map(m => m.aquisicaoByOrigin));
        y.data.aquisicaoByTipo = aggregateBreakdown(y.months.map(m => m.aquisicaoByTipo));
        // Average churn taxa
        const validTaxas = y.months.filter(m => m.churnLogoTaxa > 0);
        y.data.churnLogoTaxa = validTaxas.length > 0 ? validTaxas.reduce((sum, m) => sum + m.churnLogoTaxa, 0) / validTaxas.length : 0;
        const validTaxasRec = y.months.filter(m => m.churnLogoRecorrenteTaxa > 0);
        y.data.churnLogoRecorrenteTaxa = validTaxasRec.length > 0 ? validTaxasRec.reduce((sum, m) => sum + m.churnLogoRecorrenteTaxa, 0) / validTaxasRec.length : 0;
      });
      
      aggregated.push(...Array.from(years.values()).map(y => y.data).sort((a, b) => a.key.localeCompare(b.key)));
    }
    
    return aggregated;
  }, [monthlyData, viewGranularity]);

  // Calculate growth percentages
  const growthData = useMemo(() => {
    return displayData.map((period, index) => {
      if (index === 0) return null;
      const prev = displayData[index - 1];
      if (prev.receitaTotal === 0) return null;
      return ((period.receitaTotal - prev.receitaTotal) / prev.receitaTotal) * 100;
    });
  }, [displayData]);

  // Calculate churn percentage (churn recorrente / receita recorrente do mês anterior)
  const churnPercentData = useMemo(() => {
    return displayData.map((period, index) => {
      if (index === 0) return null;
      const prevRecurring = displayData[index - 1].receitaRecorrente;
      if (prevRecurring === 0) return null;
      return (period.churnRecorrente / prevRecurring) * 100;
    });
  }, [displayData]);

  // Totals
  const totals = useMemo(() => {
    const lastMonthClients = monthlyData.length > 0 ? monthlyData[monthlyData.length - 1].numClientes : 0;
    
    // Aggregate breakdowns
    const totalByOrigin: Record<string, BreakdownItem> = {};
    const totalByTipo: Record<string, BreakdownItem> = {};
    
    monthlyData.forEach(m => {
      Object.entries(m.aquisicaoByOrigin).forEach(([key, value]) => {
        if (!totalByOrigin[key]) {
          totalByOrigin[key] = { count: 0, value: 0 };
        }
        totalByOrigin[key].count += value.count;
        totalByOrigin[key].value += value.value;
      });
      Object.entries(m.aquisicaoByTipo).forEach(([key, value]) => {
        if (!totalByTipo[key]) {
          totalByTipo[key] = { count: 0, value: 0 };
        }
        totalByTipo[key].count += value.count;
        totalByTipo[key].value += value.value;
      });
    });
    
    const result = monthlyData.reduce((acc, m) => ({
      receitaTotal: acc.receitaTotal + m.receitaTotal,
      receitaRecorrente: acc.receitaRecorrente + m.receitaRecorrente,
      numClientes: lastMonthClients,
      aquisicaoTotal: acc.aquisicaoTotal + m.aquisicaoTotal,
      aquisicaoRecorrente: acc.aquisicaoRecorrente + m.aquisicaoRecorrente,
      aquisicaoEscopoFechado: acc.aquisicaoEscopoFechado + m.aquisicaoEscopoFechado,
      aquisicaoFeeEscopo: acc.aquisicaoFeeEscopo + m.aquisicaoFeeEscopo,
      aquisicaoCount: acc.aquisicaoCount + m.aquisicaoCount,
      monetizacaoTotal: acc.monetizacaoTotal + m.monetizacaoTotal,
      monetizacaoRecorrente: acc.monetizacaoRecorrente + m.monetizacaoRecorrente,
      monetizacaoStackDigital: acc.monetizacaoStackDigital + m.monetizacaoStackDigital,
      monetizacaoVariavel: acc.monetizacaoVariavel + m.monetizacaoVariavel,
      monetizacaoEscopoFechado: acc.monetizacaoEscopoFechado + m.monetizacaoEscopoFechado,
      monetizacaoCount: acc.monetizacaoCount + m.monetizacaoCount,
      churnTotal: acc.churnTotal + m.churnTotal,
      churnRecorrente: acc.churnRecorrente + m.churnRecorrente,
      churnEscopoFechado: acc.churnEscopoFechado + m.churnEscopoFechado,
      churnM0: acc.churnM0 + m.churnM0,
      churnReembolso: acc.churnReembolso + m.churnReembolso,
      churnLogoCount: acc.churnLogoCount + m.churnLogoCount,
      churnLogoRecorrenteCount: acc.churnLogoRecorrenteCount + m.churnLogoRecorrenteCount,
      downsellTotal: acc.downsellTotal + m.downsellTotal,
      downsellCount: acc.downsellCount + m.downsellCount,
      brokerInvestimento: acc.brokerInvestimento + m.brokerInvestimento,
      brokerReceita: acc.brokerReceita + m.brokerReceita,
      brokerVendas: acc.brokerVendas + m.brokerVendas,
      brokerLeads: acc.brokerLeads + m.brokerLeads,
      brokerRoas: 0,
      brokerConversionRate: 0,
    }), {
      receitaTotal: 0,
      receitaRecorrente: 0,
      numClientes: 0,
       aquisicaoTotal: 0,
       aquisicaoRecorrente: 0,
       aquisicaoEscopoFechado: 0,
       aquisicaoFeeEscopo: 0,
       aquisicaoCount: 0,
      monetizacaoTotal: 0,
      monetizacaoRecorrente: 0,
      monetizacaoStackDigital: 0,
      monetizacaoVariavel: 0,
      monetizacaoEscopoFechado: 0,
      monetizacaoCount: 0,
      churnTotal: 0,
      churnRecorrente: 0,
      churnEscopoFechado: 0,
      churnM0: 0,
      churnReembolso: 0,
      churnLogoCount: 0,
      churnLogoRecorrenteCount: 0,
      downsellTotal: 0,
      downsellCount: 0,
      brokerInvestimento: 0,
      brokerReceita: 0,
      brokerVendas: 0,
      brokerLeads: 0,
      brokerRoas: 0,
      brokerConversionRate: 0,
    });
    
    return {
      ...result,
      brokerRoas: result.brokerInvestimento > 0 ? result.brokerReceita / result.brokerInvestimento : 0,
      brokerConversionRate: result.brokerLeads > 0 ? (result.brokerVendas / result.brokerLeads) * 100 : 0,
      aquisicaoByOrigin: totalByOrigin,
      aquisicaoByTipo: totalByTipo,
    };
  }, [monthlyData]);

  const allOriginTypes = useMemo(() => {
    const origins = new Set<string>(BASE_ORIGIN_TYPES);
    monthlyData.forEach(m => {
      Object.keys(m.aquisicaoByOrigin).forEach(k => origins.add(k));
    });
    return Array.from(origins);
  }, [monthlyData]);

  const toggleRow = (rowKey: string) => {
    setExpandedRows(prev => 
      prev.includes(rowKey) 
        ? prev.filter(r => r !== rowKey)
        : [...prev, rowKey]
    );
  };

  const handleDownload = () => {
    const rows = [
      { metric: 'Receita Total', ...Object.fromEntries(displayData.map(d => [d.label, d.receitaTotal])), Total: totals.receitaTotal },
      { metric: 'Receita Recorrente', ...Object.fromEntries(displayData.map(d => [d.label, d.receitaRecorrente])), Total: totals.receitaRecorrente },
      { metric: 'Nº Clientes Recorrentes', ...Object.fromEntries(displayData.map(d => [d.label, d.numClientes])), Total: totals.numClientes },
      { metric: 'Ticket Médio', ...Object.fromEntries(displayData.map(d => [d.label, d.ticketMedio])), Total: totals.numClientes > 0 ? totals.receitaRecorrente / totals.numClientes : 0 },
      { metric: 'Aquisição Total', ...Object.fromEntries(displayData.map(d => [d.label, d.aquisicaoTotal])), Total: totals.aquisicaoTotal },
      { metric: '  Nº Vendas', ...Object.fromEntries(displayData.map(d => [d.label, d.aquisicaoCount])), Total: totals.aquisicaoCount },
      { metric: '  Recorrente', ...Object.fromEntries(displayData.map(d => [d.label, d.aquisicaoRecorrente])), Total: totals.aquisicaoRecorrente },
      { metric: '  Escopo Fechado', ...Object.fromEntries(displayData.map(d => [d.label, d.aquisicaoEscopoFechado])), Total: totals.aquisicaoEscopoFechado },
    ];

    // Add by origin
    allOriginTypes.forEach(origin => {
      rows.push({
        metric: `  Por Origem: ${origin}`,
        ...Object.fromEntries(displayData.map(d => [d.label, d.aquisicaoByOrigin[origin]?.value || 0])),
        Total: totals.aquisicaoByOrigin[origin]?.value || 0,
      });
    });

    // Add by product type
    PRODUCT_TYPES.forEach(tipo => {
      rows.push({
        metric: `  Por Produto: ${tipo}`,
        ...Object.fromEntries(displayData.map(d => [d.label, d.aquisicaoByTipo[tipo]?.value || 0])),
        Total: totals.aquisicaoByTipo[tipo]?.value || 0,
      });
    });

    rows.push(
      { metric: 'Monetização Total', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoTotal])), Total: totals.monetizacaoTotal },
      { metric: '  Nº Deals', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoCount])), Total: totals.monetizacaoCount },
      { metric: '  Recorrente', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoRecorrente])), Total: totals.monetizacaoRecorrente },
      { metric: '  Stack Digital', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoStackDigital])), Total: totals.monetizacaoStackDigital },
      { metric: '  Variável', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoVariavel])), Total: totals.monetizacaoVariavel },
      { metric: '  Escopo Fechado', ...Object.fromEntries(displayData.map(d => [d.label, d.monetizacaoEscopoFechado])), Total: totals.monetizacaoEscopoFechado },
      { metric: 'Churn Total', ...Object.fromEntries(displayData.map(d => [d.label, d.churnTotal])), Total: totals.churnTotal },
      { metric: '  Logo Churn (Qtd)', ...Object.fromEntries(displayData.map(d => [d.label, d.churnLogoCount])), Total: totals.churnLogoCount },
      { metric: '  Taxa Churn Logo (%)', ...Object.fromEntries(displayData.map(d => [d.label, d.churnLogoTaxa.toFixed(1) + '%'])), Total: '-' as any },
      { metric: '  % Logo Churn Recorrente', ...Object.fromEntries(displayData.map(d => [d.label, d.churnLogoRecorrenteTaxa.toFixed(1) + '%'])), Total: '-' as any },
      { metric: '  Churn Recorrente', ...Object.fromEntries(displayData.map(d => [d.label, d.churnRecorrente])), Total: totals.churnRecorrente },
      { metric: '  Churn M0', ...Object.fromEntries(displayData.map(d => [d.label, d.churnM0])), Total: totals.churnM0 },
      { metric: '  Reembolso', ...Object.fromEntries(displayData.map(d => [d.label, d.churnReembolso])), Total: totals.churnReembolso },
      { metric: '  Downsell', ...Object.fromEntries(displayData.map(d => [d.label, d.downsellTotal])), Total: totals.downsellTotal },
      { metric: 'Broker ROAS', ...Object.fromEntries(displayData.map(d => [d.label, d.brokerRoas.toFixed(2)])), Total: totals.brokerRoas.toFixed(2) as any },
      { metric: '  Investimento', ...Object.fromEntries(displayData.map(d => [d.label, d.brokerInvestimento])), Total: totals.brokerInvestimento },
      { metric: '  Receita', ...Object.fromEntries(displayData.map(d => [d.label, d.brokerReceita])), Total: totals.brokerReceita },
      { metric: '  Nº Vendas', ...Object.fromEntries(displayData.map(d => [d.label, d.brokerVendas])), Total: totals.brokerVendas },
      { metric: '  Leads', ...Object.fromEntries(displayData.map(d => [d.label, d.brokerLeads])), Total: totals.brokerLeads },
      { metric: '  Taxa Conversão (%)', ...Object.fromEntries(displayData.map(d => [d.label, d.brokerConversionRate.toFixed(1) + '%'])), Total: totals.brokerConversionRate.toFixed(1) + '%' as any },
    );

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Receita");
    XLSX.writeFile(workbook, `receita_${startDate}_${endDate}.xlsx`);
  };

  // Get recurring revenue by month for drill-down
  const getRecurringRevenueByMonth = (monthKey: string) => {
    const currentMonthData = format(new Date(), 'yyyy-MM');
    const clientTotals = new Map<string, { value: number; clientName: string; hadRecurringFee: boolean }>();
    
    sales.forEach(sale => {
      const saleDate = sale.sale_date || sale.created_at;
      if (!saleDate || !sale.client_id) return;
      
      const saleMonth = saleDate.substring(0, 7);
      const feeValue = sale.fee_value || 0;
      
      if (feeValue <= 0) return;
      
      const churnEndMonth = getClientLastPaymentMonth(sale.client_id, sale.client_name);
      const endMonth = churnEndMonth || currentMonthData;
      
      const isMA = normalizeOrigin(sale.lead_origin) === 'M&A';
      const startsInMonth = isMA ? monthKey >= saleMonth : monthKey > saleMonth;
      
      if (startsInMonth && monthKey <= endMonth) {
        const existing = clientTotals.get(sale.client_id);
        const clientName = sale.client_name || 'N/A';
        
        if (existing) {
          existing.value += feeValue;
        } else {
          clientTotals.set(sale.client_id, { value: feeValue, clientName, hadRecurringFee: true });
        }
      }
    });
    
    const wonRecurringDeals = deals.filter(d => 
      d.status?.toLowerCase() === 'ganho' && d.tipo_monetizacao === 'Recorrente'
    );
    
    wonRecurringDeals.forEach(deal => {
      const dealDate = deal.data_ganho || deal.created_at;
      if (!dealDate || !deal.client_id) return;
      
      const dealMonth = dealDate.substring(0, 7);
      const feeValue = deal.fee_value || 0;
      
      if (feeValue <= 0) return;
      
      const churnEndMonth = getClientLastPaymentMonth(deal.client_id, clientsMap.get(deal.client_id));
      const endMonth = churnEndMonth || currentMonthData;
      
      if (monthKey > dealMonth && monthKey <= endMonth) {
        const existing = clientTotals.get(deal.client_id);
        const clientName = clientsMap.get(deal.client_id) || 'N/A';
        if (existing) {
          existing.value += feeValue;
        } else {
          clientTotals.set(deal.client_id, { value: feeValue, clientName, hadRecurringFee: true });
        }
      }
    });
    
    churnRecords.filter(c => c.tipo === 'downsell').forEach(downsell => {
      const lastPaymentDate = downsell.data_ultimo_pagamento || downsell.data_solicitacao;
      if (!lastPaymentDate) return;
      
      const downsellMonth = format(addMonths(new Date(lastPaymentDate), 1), 'yyyy-MM');
      
      if (monthKey >= downsellMonth) {
        if (downsell.client_id) {
          const existing = clientTotals.get(downsell.client_id);
          if (existing) {
            existing.value -= downsell.valor || 0;
            return;
          }
        }
        
        const churnClientName = (downsell as any).client_name?.toLowerCase().trim();
        if (churnClientName) {
          clientTotals.forEach((data) => {
            if (data.clientName.toLowerCase().trim() === churnClientName) {
              data.value -= downsell.valor || 0;
            }
          });
        }
      }
    });
    
    return Array.from(clientTotals.entries())
      .filter(([_, data]) => data.hadRecurringFee)
      .map(([clientId, data]) => ({
        clientId,
        clientName: data.clientName,
        value: Math.max(0, data.value),
      }));
  };

  const handleDrillDown = (periodKey: string, type: string, subtype?: string) => {
    const periodData = displayData.find(m => m.key === periodKey);
    if (!periodData) return;

    const monthKeys = periodData.monthKeys || [periodKey];
    let items: DrillDownData['items'] = [];

    if (type === 'recorrente') {
      monthKeys.forEach(monthKey => {
        const recurringClients = getRecurringRevenueByMonth(monthKey);
        items.push(...recurringClients.map(c => ({
          id: `${c.clientId}-${monthKey}`,
          name: c.clientName,
          client: c.clientName,
          value: c.value,
          date: monthKey,
          subtype: 'Recorrente',
        })));
      });
    } else if (type === 'aquisicao') {
      monthKeys.forEach(monthKey => {
        const monthSales = sales.filter(s => {
          const saleMonth = (s.sale_date || s.created_at)?.substring(0, 7);
          if (saleMonth !== monthKey) return false;
          // Excluir M&A da aquisição (mesma lógica da tabela)
          const origin = normalizeOrigin(s.lead_origin);
          if (origin === 'M&A') return false;
          if (subtype) {
            const tipo = s.sale_type || 'Outros';
            if (subtype.startsWith('origin_')) {
              return origin === subtype.replace('origin_', '');
            } else if (subtype.startsWith('tipo_')) {
              return tipo === subtype.replace('tipo_', '');
            }
          }
          return true;
        });
        
        items.push(...monthSales.map(s => {
          const duracao = (s as any).duracao_contrato;
          const mult = duracao === 'semestral' ? 6 : duracao === 'anual' ? 12 : 1;
          const totalAquisicao = ((s.fee_value || 0) * mult) + (s.escopo_value || 0);
          return {
            id: s.id,
            name: s.client_name,
            client: s.client_name,
            value: totalAquisicao,
            date: s.sale_date || s.created_at,
            subtype: `${normalizeOrigin(s.lead_origin)} | ${s.sale_type || '-'}`,
          };
        }).filter(i => i.value > 0));
      });
    } else if (type === 'monetizacao') {
      monthKeys.forEach(monthKey => {
        const monthDeals = deals.filter(d => {
          const dealMonth = (d.data_ganho || d.created_at)?.substring(0, 7);
          return dealMonth === monthKey && d.status?.toLowerCase() === 'ganho';
        });
        
        if (subtype) {
          const tipoMap: Record<string, string> = {
            'recorrente': 'Recorrente',
            'stack': 'Stack Digital',
            'variavel': 'Variável',
            'escopo': 'One Time',
          };
          items.push(...monthDeals
            .filter(d => d.tipo_monetizacao === tipoMap[subtype])
            .map(d => ({
              id: d.id,
              name: d.nome,
              client: clientsMap.get(d.client_id || '') || 'N/A',
              value: (d.fee_value || 0) + (d.ot_value || 0),
              date: d.data_ganho || d.created_at,
              subtype: d.tipo_monetizacao || '',
            })));
        } else {
          items.push(...monthDeals.map(d => ({
            id: d.id,
            name: d.nome,
            client: clientsMap.get(d.client_id || '') || 'N/A',
            value: (d.fee_value || 0) + (d.ot_value || 0),
            date: d.data_ganho || d.created_at,
            subtype: d.tipo_monetizacao || '',
          })));
        }
      });
    } else if (type === 'churn' || type === 'churn-logo') {
      monthKeys.forEach(monthKey => {
        const monthChurns = churnRecords.filter(c => {
          const lastPayment = c.data_ultimo_pagamento || c.data_solicitacao;
          if (!lastPayment) return false;
          
          const isChurnM0 = c.tipo === 'churn_m0';
          const isReembolso = c.tipo === 'reembolso';
          let churnMonth: string;
          
          if (isChurnM0 || isReembolso) {
            churnMonth = extractYearMonth(c.data_solicitacao) || extractYearMonth(lastPayment) || '';
          } else {
            const lastPaymentMonth = extractYearMonth(lastPayment);
            if (lastPaymentMonth) {
              const [year, month] = lastPaymentMonth.split('-').map(Number);
              const nextDate = new Date(year, month, 1);
              churnMonth = format(nextDate, 'yyyy-MM');
            } else {
              const baseDate = new Date(lastPayment);
              churnMonth = format(addMonths(baseDate, 1), 'yyyy-MM');
            }
          }
          
          if (churnMonth !== monthKey) return false;
          
          // For logo churn, only count actual churns (not downsell)
          if (type === 'churn-logo') {
            return c.tipo !== 'downsell' && c.status === 'realizado';
          }
          
          return true;
        });
        
        if (subtype) {
          const tipoMap: Record<string, string> = {
            'recorrente': 'churn',
            'm0': 'churn_m0',
            'reembolso': 'reembolso',
          };
          items.push(...monthChurns
            .filter(c => c.tipo === tipoMap[subtype])
            .map(c => ({
              id: c.id,
              name: clientsMap.get(c.client_id) || (c as any).client_name || 'N/A',
              client: clientsMap.get(c.client_id) || (c as any).client_name || 'N/A',
              value: c.valor,
              date: c.data_solicitacao,
              subtype: c.tipo,
            })));
        } else {
          items.push(...monthChurns.map(c => ({
            id: c.id,
            name: clientsMap.get(c.client_id) || (c as any).client_name || 'N/A',
            client: clientsMap.get(c.client_id) || (c as any).client_name || 'N/A',
            value: c.valor,
            date: c.data_solicitacao,
            subtype: c.tipo,
          })));
        }
      });
    } else if (type === 'broker') {
      monthKeys.forEach(monthKey => {
        const monthBrokerSales = sales.filter(s => {
          const saleMonth = (s.sale_date || s.created_at)?.substring(0, 7);
          return saleMonth === monthKey && (s.lead_origin?.toLowerCase() === 'broker' || s.lead_origin === 'Deal broker');
        });
        
        items.push(...monthBrokerSales.map(s => ({
          id: s.id,
          name: s.client_name,
          client: s.client_name,
          value: (s.fee_value || 0) + (s.escopo_value || 0),
          date: s.sale_date || s.created_at,
          subtype: s.lead_origin || 'Broker',
        })));
      });
    }

    setDrillDownData({ type: `${type}${subtype ? ` - ${subtype}` : ''}`, items });
    setDrillDownMonth(periodData.fullLabel);
    setDrillDownOpen(true);
  };

  const isLoading = loadingSales || loadingDeals || loadingChurn || loadingLeads;

  const renderRow = (
    label: string, 
    key: string, 
    values: number[], 
    total: number, 
    isExpandable: boolean = false, 
    isSubRow: boolean = false,
    drillDownType?: string,
    drillDownSubtype?: string,
    indent: number = 0,
    icon?: React.ReactNode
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
            {isExpandable && (
              isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
            )}
            {!isExpandable && isSubRow && <span className="w-4" />}
            {icon}
            {label}
          </div>
        </TableCell>
        {values.map((value, i) => (
          <TableCell 
            key={i} 
            className={`text-right ${drillDownType ? 'cursor-pointer hover:bg-primary/10 hover:underline' : ''} ${value < 0 ? 'text-destructive' : ''}`}
            onClick={drillDownType ? (e) => {
              e.stopPropagation();
              handleDrillDown(displayData[i].key, drillDownType, drillDownSubtype);
            } : undefined}
          >
            {formatBRL(value)}
          </TableCell>
        ))}
        <TableCell className={`text-right font-bold ${total < 0 ? 'text-destructive' : ''}`}>
          {formatBRL(total)}
        </TableCell>
      </TableRow>
    );
  };

  const renderCountRow = (
    label: string, 
    key: string, 
    values: number[], 
    total: number, 
    drillDownType?: string,
    drillDownSubtype?: string,
    indent: number = 0
  ) => {
    return (
      <TableRow key={key} className="bg-muted/30">
        <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: `${32 + indent * 16}px` }}>
          <div className="flex items-center gap-2">
            <span className="w-4" />
            {label}
          </div>
        </TableCell>
        {values.map((value, i) => (
          <TableCell 
            key={i} 
            className={`text-right ${drillDownType ? 'cursor-pointer hover:bg-primary/10 hover:underline' : ''}`}
            onClick={drillDownType ? (e) => {
              e.stopPropagation();
              handleDrillDown(displayData[i].key, drillDownType, drillDownSubtype);
            } : undefined}
          >
            {value}
          </TableCell>
        ))}
        <TableCell className="text-right font-bold">{total}</TableCell>
      </TableRow>
    );
  };

  const renderPercentRow = (
    label: string, 
    key: string, 
    values: (number | null)[], 
    colorThreshold?: { warning: number; danger: number },
    indent: number = 0
  ) => {
    return (
      <TableRow key={key} className="bg-muted/30">
        <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: `${32 + indent * 16}px` }}>
          <div className="flex items-center gap-2">
            <span className="w-4" />
            {label}
          </div>
        </TableCell>
        {values.map((percent, i) => (
          <TableCell 
            key={i} 
            className={`text-right text-sm ${
              percent === null ? 'text-muted-foreground' : 
              colorThreshold && percent > colorThreshold.danger ? 'text-destructive' : 
              colorThreshold && percent > colorThreshold.warning ? 'text-amber-600' : ''
            }`}
          >
            {percent === null ? '-' : `${percent.toFixed(1)}%`}
          </TableCell>
        ))}
        <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
      </TableRow>
    );
  };

  const renderGrowthRow = () => {
    return (
      <TableRow className="bg-muted/30 border-t-2 border-primary/20">
        <TableCell className="font-medium sticky left-0 bg-background pl-8 text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="w-4" />
            Growth
          </div>
        </TableCell>
        {growthData.map((growth, i) => (
          <TableCell 
            key={i} 
            className={`text-right text-sm ${growth === null ? 'text-muted-foreground' : growth > 0 ? 'text-green-600' : growth < 0 ? 'text-destructive' : ''}`}
          >
            {growth === null ? '-' : formatPercent(growth)}
          </TableCell>
        ))}
        <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
      </TableRow>
    );
  };

  const renderBreakdownRows = (
    prefix: string,
    breakdownKey: 'aquisicaoByOrigin' | 'aquisicaoByTipo',
    drillDownType: string,
    categories: string[]
  ) => {
    return categories.map(category => {
      const values = displayData.map(d => d[breakdownKey][category]?.value || 0);
      const counts = displayData.map(d => d[breakdownKey][category]?.count || 0);
      const totalValue = totals[breakdownKey][category]?.value || 0;
      const totalCount = totals[breakdownKey][category]?.count || 0;
      
      // Only show if there's data
      if (totalCount === 0) return null;
      
      const subtypePrefix = breakdownKey === 'aquisicaoByOrigin' ? 'origin_' : 'tipo_';
      
      return (
        <TableRow key={`${prefix}-${category}`} className="bg-muted/20">
          <TableCell className="font-medium sticky left-0 bg-background pl-12 text-muted-foreground text-sm">
            <div className="flex items-center gap-2">
              {category}
            </div>
          </TableCell>
          {values.map((value, i) => (
            <TableCell 
              key={i} 
              className="text-right text-sm cursor-pointer hover:bg-primary/10 hover:underline"
              onClick={(e) => {
                e.stopPropagation();
                handleDrillDown(displayData[i].key, drillDownType, `${subtypePrefix}${category}`);
              }}
            >
              <div className="flex flex-col items-end">
                <span>{formatBRL(value)}</span>
                <span className="text-xs text-muted-foreground">({counts[i]})</span>
              </div>
            </TableCell>
          ))}
          <TableCell className="text-right font-bold text-sm">
            <div className="flex flex-col items-end">
              <span>{formatBRL(totalValue)}</span>
              <span className="text-xs text-muted-foreground">({totalCount})</span>
            </div>
          </TableCell>
        </TableRow>
      );
    }).filter(Boolean);
  };

  const [activeTab, setActiveTab] = useState("receita");

  return (
    <div className="p-6 space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="inline-flex h-10 items-center justify-center rounded-[0.875rem] bg-muted/50 p-1 text-muted-foreground gap-0.5 w-auto mb-4">
          <TabsTrigger value="receita" className="rounded-[0.625rem] px-5 py-1.5 text-[13px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:text-foreground transition-all duration-300">Receita</TabsTrigger>
          <TabsTrigger value="operacao" className="rounded-[0.625rem] px-5 py-1.5 text-[13px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:text-foreground transition-all duration-300">Operação</TabsTrigger>
        </TabsList>

        <TabsContent value="receita" className="mt-0 space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Receita</h1>
            <p className="text-muted-foreground">Visão consolidada da receita</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleDownload} size="sm">
              <Download className="h-4 w-4 mr-1" />
              Baixar
            </Button>
            <Button
              variant={showFilters ? "default" : "outline"}
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <SlidersHorizontal className="h-4 w-4 mr-1" />
              {showFilters ? 'Ocultar filtros' : 'Filtros'}
            </Button>
          </div>
        </div>

        {showFilters && (
          <Card className="border-border/50">
            <CardContent className="pt-4 pb-4 space-y-3">
              {/* Presets */}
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
                    <Badge
                      key={preset.label}
                      variant={isActive ? 'default' : 'outline'}
                      className="cursor-pointer text-xs px-3 py-1.5 hover:opacity-80 transition-opacity"
                      onClick={() => { setStartDate(preset.start); setEndDate(preset.end); }}
                    >
                      {preset.label}
                    </Badge>
                  );
                })}
              </div>

              {/* Custom date + granularity */}
              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/50">
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">De:</Label>
                  <Select value={startDate} onValueChange={setStartDate}>
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 5 }, (_, yearIdx) => {
                        const year = currentYear - 2 + yearIdx;
                        return Array.from({ length: 12 }, (_, monthIdx) => {
                          const month = (monthIdx + 1).toString().padStart(2, '0');
                          const value = `${year}-${month}`;
                          const label = format(new Date(year, monthIdx), 'MMM yyyy', { locale: ptBR });
                          return <SelectItem key={value} value={value}>{label}</SelectItem>;
                        });
                      }).flat()}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Até:</Label>
                  <Select value={endDate} onValueChange={setEndDate}>
                    <SelectTrigger className="w-32 h-8 text-xs">
                      <SelectValue placeholder="Selecione" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 5 }, (_, yearIdx) => {
                        const year = currentYear - 2 + yearIdx;
                        return Array.from({ length: 12 }, (_, monthIdx) => {
                          const month = (monthIdx + 1).toString().padStart(2, '0');
                          const value = `${year}-${month}`;
                          const label = format(new Date(year, monthIdx), 'MMM yyyy', { locale: ptBR });
                          return <SelectItem key={value} value={value}>{label}</SelectItem>;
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
                      <Calendar className="h-3 w-3 mr-1" />
                      <SelectValue />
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
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Receita Total
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-primary">{formatBRL(totals.receitaTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              MRR Atual
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatBRL((() => {
              const now = format(new Date(), 'yyyy-MM');
              const currentMonthData = monthlyData.find(d => d.key === now);
              if (currentMonthData) return currentMonthData.receitaRecorrente;
              // fallback: último mês que não seja futuro
              const pastMonths = monthlyData.filter(d => d.key <= now);
              return pastMonths.length > 0 ? pastMonths[pastMonths.length - 1].receitaRecorrente : 0;
            })())}</p>
            <p className="text-xs text-muted-foreground">{(() => {
              const now = format(new Date(), 'yyyy-MM');
              const currentMonthData = monthlyData.find(d => d.key === now);
              if (currentMonthData) return currentMonthData.numClientes;
              const pastMonths = monthlyData.filter(d => d.key <= now);
              return pastMonths.length > 0 ? pastMonths[pastMonths.length - 1].numClientes : 0;
            })()} clientes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-500" />
              Novas Vendas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-green-600">{formatBRL(totals.aquisicaoTotal)}</p>
            <p className="text-xs text-muted-foreground">{totals.aquisicaoCount} vendas</p>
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
              <TrendingDown className="h-4 w-4 text-destructive" />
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
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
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
                  {/* Receita */}
                  {renderRow('Receita Total', 'receita', displayData.map(m => m.receitaTotal), totals.receitaTotal, true, false, undefined, undefined, 0, <DollarSign className="h-4 w-4 text-primary" />)}
                  {expandedRows.includes('receita') && (
                    <>
                      {renderGrowthRow()}
                      {renderRow('Receita Recorrente', 'receita-recorrente', displayData.map(m => m.receitaRecorrente), totals.receitaRecorrente, false, true, 'recorrente')}
                      {renderCountRow('Nº Clientes', 'receita-clientes', displayData.map(m => m.numClientes), totals.numClientes)}
                      <TableRow className="bg-muted/30">
                        <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: '32px' }}>
                          <div className="flex items-center gap-2">
                            <span className="w-4" />
                            Ticket Médio
                          </div>
                        </TableCell>
                        {displayData.map((m, i) => (
                          <TableCell key={i} className="text-right">
                            {m.ticketMedio > 0 ? formatBRL(m.ticketMedio) : '-'}
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-bold">
                          {totals.numClientes > 0 ? formatBRL(totals.receitaRecorrente / totals.numClientes) : '-'}
                        </TableCell>
                      </TableRow>
                    </>
                  )}

                  {/* Retenção - seção principal (fora de receita) */}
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
                      {/* NRR Geral */}
                      <TableRow 
                        className="bg-primary/5 cursor-pointer hover:bg-primary/10"
                        onClick={() => toggleRow('nrr-geral')}
                      >
                        <TableCell className="font-semibold sticky left-0 bg-background" style={{ paddingLeft: '16px' }}>
                          <div className="flex items-center gap-2">
                            {expandedRows.includes('nrr-geral') ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                            <TrendingUp className="h-3 w-3 text-primary" />
                            NRR Geral (%)
                          </div>
                        </TableCell>
                        {displayData.map((m, i) => {
                          const recorrente = m.receitaRecorrente;
                          if (!recorrente || recorrente <= 0) {
                            return <TableCell key={i} className="text-right text-muted-foreground">-</TableCell>;
                          }
                          const todasMonetizacoes = m.monetizacaoTotal;
                          const todosChurns = m.churnTotal;
                          const nrrGeral = ((recorrente + todasMonetizacoes - todosChurns) / recorrente) * 100;
                          return (
                            <TableCell key={i} className={`text-right font-semibold ${nrrGeral >= 100 ? 'text-green-600' : 'text-destructive'}`}>
                              {nrrGeral.toFixed(1)}%
                            </TableCell>
                          );
                        })}
                        <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
                      </TableRow>

                      {expandedRows.includes('nrr-geral') && (
                        <>
                          {/* NRR Geral R$ */}
                          <TableRow className="bg-muted/30">
                            <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: '48px' }}>
                              NRR Geral (R$)
                            </TableCell>
                            {displayData.map((m, i) => {
                              const recorrente = m.receitaRecorrente;
                              const nrrGeralValue = recorrente + m.monetizacaoTotal - m.churnTotal;
                              return (
                                <TableCell key={i} className="text-right text-sm">
                                  {formatBRL(nrrGeralValue)}
                                </TableCell>
                              );
                            })}
                            <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
                          </TableRow>

                          {/* NRR Recorrente % */}
                          <TableRow className="bg-primary/5">
                            <TableCell className="font-semibold sticky left-0 bg-background" style={{ paddingLeft: '48px' }}>
                              <div className="flex items-center gap-2">
                                <TrendingUp className="h-3 w-3 text-primary" />
                                NRR Recorrente (%)
                              </div>
                            </TableCell>
                            {displayData.map((m, i) => {
                              const recorrente = m.receitaRecorrente;
                              if (!recorrente || recorrente <= 0) {
                                return <TableCell key={i} className="text-right text-muted-foreground">-</TableCell>;
                              }
                              const expansao = m.monetizacaoRecorrente;
                              const churnVal = m.churnRecorrente + m.downsellTotal;
                              const nrr = ((recorrente + expansao - churnVal) / recorrente) * 100;
                              return (
                                <TableCell key={i} className={`text-right font-semibold ${nrr >= 100 ? 'text-green-600' : 'text-destructive'}`}>
                                  {nrr.toFixed(1)}%
                                </TableCell>
                              );
                            })}
                            <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
                          </TableRow>

                          {/* NRR Recorrente R$ */}
                          <TableRow className="bg-muted/30">
                            <TableCell className="font-medium sticky left-0 bg-background text-muted-foreground" style={{ paddingLeft: '48px' }}>
                              NRR Recorrente (R$)
                            </TableCell>
                            {displayData.map((m, i) => {
                              const recorrente = m.receitaRecorrente;
                              const expansao = m.monetizacaoRecorrente;
                              const churnVal = m.churnRecorrente + m.downsellTotal;
                              const nrrValue = recorrente + expansao - churnVal;
                              return (
                                <TableCell key={i} className="text-right text-sm">
                                  {formatBRL(nrrValue)}
                                </TableCell>
                              );
                            })}
                            <TableCell className="text-right font-bold text-muted-foreground">-</TableCell>
                          </TableRow>
                        </>
                      )}

                      {/* Monetização (dentro de Retenção) */}
                      {renderRow('Monetização', 'monetizacao', displayData.map(m => m.monetizacaoTotal), totals.monetizacaoTotal, true, false, 'monetizacao', undefined, 1, <TrendingUp className="h-4 w-4 text-green-600" />)}
                      {expandedRows.includes('monetizacao') && (
                        <>
                          {renderCountRow('Nº Deals', 'monetizacao-count', displayData.map(m => m.monetizacaoCount), totals.monetizacaoCount, 'monetizacao', undefined, 2)}
                          {renderRow('Recorrente', 'monetizacao-recorrente', displayData.map(m => m.monetizacaoRecorrente), totals.monetizacaoRecorrente, false, true, 'monetizacao', 'recorrente', 2)}
                          {renderPercentRow('% Recorrente / Rec. Recorrente', 'monetizacao-recorrente-pct', displayData.map(m => m.receitaRecorrente > 0 ? (m.monetizacaoRecorrente / m.receitaRecorrente) * 100 : null), undefined, 3)}
                          {renderRow('Stack Digital', 'monetizacao-stack', displayData.map(m => m.monetizacaoStackDigital), totals.monetizacaoStackDigital, false, true, 'monetizacao', 'stack', 2)}
                          {renderPercentRow('% Stack Digital / Rec. Recorrente', 'monetizacao-stack-pct', displayData.map(m => m.receitaRecorrente > 0 ? (m.monetizacaoStackDigital / m.receitaRecorrente) * 100 : null), undefined, 3)}
                          {renderRow('Variável', 'monetizacao-variavel', displayData.map(m => m.monetizacaoVariavel), totals.monetizacaoVariavel, false, true, 'monetizacao', 'variavel', 2)}
                          {renderPercentRow('% Variável / Rec. Recorrente', 'monetizacao-variavel-pct', displayData.map(m => m.receitaRecorrente > 0 ? (m.monetizacaoVariavel / m.receitaRecorrente) * 100 : null), undefined, 3)}
                          {renderRow('Escopo Fechado', 'monetizacao-escopo', displayData.map(m => m.monetizacaoEscopoFechado), totals.monetizacaoEscopoFechado, false, true, 'monetizacao', 'escopo', 2)}
                          {renderPercentRow('% Escopo Fechado / Rec. Recorrente', 'monetizacao-escopo-pct', displayData.map(m => m.receitaRecorrente > 0 ? (m.monetizacaoEscopoFechado / m.receitaRecorrente) * 100 : null), undefined, 3)}
                        </>
                      )}

                      {/* Churn (dentro de Retenção) */}
                      {renderRow('Churn', 'churn', displayData.map(m => -m.churnTotal), -totals.churnTotal, true, false, 'churn', undefined, 1, <UserMinus className="h-4 w-4 text-destructive" />)}
                      {expandedRows.includes('churn') && (
                        <>
                          {renderCountRow('Logo Churn (Qtd)', 'churn-logo-count', displayData.map(m => m.churnLogoCount), totals.churnLogoCount, 'churn-logo', undefined, 2)}
                          {renderPercentRow('Taxa Churn Logo', 'churn-logo-taxa', displayData.map(m => m.churnLogoTaxa > 0 ? m.churnLogoTaxa : null), { warning: 3, danger: 5 }, 2)}
                          {renderPercentRow('% Logo Churn Recorrente', 'churn-logo-recorrente-taxa', displayData.map(m => m.churnLogoRecorrenteTaxa > 0 ? m.churnLogoRecorrenteTaxa : null), { warning: 3, danger: 5 }, 2)}
                          {renderRow('Churn Recorrente', 'churn-recorrente', displayData.map(m => -m.churnRecorrente), -totals.churnRecorrente, false, true, 'churn', 'recorrente', 2)}
                          {renderPercentRow('% Churn (R$)', 'churn-percent', churnPercentData, { warning: 3, danger: 5 }, 2)}
                          {renderRow('Churn M0', 'churn-m0', displayData.map(m => -m.churnM0), -totals.churnM0, false, true, 'churn', 'm0', 2)}
                          {renderRow('Reembolso', 'churn-reembolso', displayData.map(m => -m.churnReembolso), -totals.churnReembolso, false, true, 'churn', 'reembolso', 2)}
                          {renderRow('Downsell', 'churn-downsell', displayData.map(m => -m.downsellTotal), -totals.downsellTotal, false, true, undefined, undefined, 2)}
                          {renderCountRow('Nº Downsells', 'churn-downsell-count', displayData.map(m => m.downsellCount), totals.downsellCount, undefined, undefined, 2)}
                        </>
                      )}
                    </>
                  )}

                  {/* Aquisição */}
                  {renderRow('Aquisição', 'aquisicao', displayData.map(m => m.aquisicaoTotal), totals.aquisicaoTotal, true, false, 'aquisicao', undefined, 0, <Users className="h-4 w-4 text-primary" />)}
                  {expandedRows.includes('aquisicao') && (
                    <>
                      {renderCountRow('Nº Vendas', 'aquisicao-count', displayData.map(m => m.aquisicaoCount), totals.aquisicaoCount, 'aquisicao')}
                      {renderRow('Recorrente', 'aquisicao-recorrente', displayData.map(m => m.aquisicaoRecorrente), totals.aquisicaoRecorrente, false, true)}
                      {renderRow('Escopo Fechado', 'aquisicao-escopo', displayData.map(m => m.aquisicaoEscopoFechado), totals.aquisicaoEscopoFechado, false, true)}
                      
                      {/* Por Origem */}
                      <TableRow 
                        className="bg-muted/40 cursor-pointer hover:bg-muted/50"
                        onClick={() => toggleRow('aquisicao-origem')}
                      >
                        <TableCell className="font-medium sticky left-0 bg-background pl-8 text-muted-foreground">
                          <div className="flex items-center gap-2">
                            {expandedRows.includes('aquisicao-origem') ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                            Por Origem
                          </div>
                        </TableCell>
                        {displayData.map((m, i) => (
                          <TableCell key={i} className="text-right text-sm text-muted-foreground">
                            {m.aquisicaoCount} vendas
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-bold text-sm text-muted-foreground">{totals.aquisicaoCount} vendas</TableCell>
                      </TableRow>
                      {expandedRows.includes('aquisicao-origem') && renderBreakdownRows('origem', 'aquisicaoByOrigin', 'aquisicao', allOriginTypes)}
                      
                      {/* Por Produto */}
                      <TableRow 
                        className="bg-muted/40 cursor-pointer hover:bg-muted/50"
                        onClick={() => toggleRow('aquisicao-tipo')}
                      >
                        <TableCell className="font-medium sticky left-0 bg-background pl-8 text-muted-foreground">
                          <div className="flex items-center gap-2">
                            {expandedRows.includes('aquisicao-tipo') ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                            Por Produto
                          </div>
                        </TableCell>
                        {displayData.map((m, i) => (
                          <TableCell key={i} className="text-right text-sm text-muted-foreground">
                            {m.aquisicaoCount} vendas
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-bold text-sm text-muted-foreground">{totals.aquisicaoCount} vendas</TableCell>
                      </TableRow>
                      {expandedRows.includes('aquisicao-tipo') && renderBreakdownRows('tipo', 'aquisicaoByTipo', 'aquisicao', PRODUCT_TYPES)}

                      {/* Broker (dentro de Aquisição) */}
                      <TableRow 
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => toggleRow('broker')}
                      >
                        <TableCell className="font-medium sticky left-0 bg-background pl-8">
                          <div className="flex items-center gap-2">
                            {expandedRows.includes('broker') ? (
                              <ChevronDown className="h-3 w-3" />
                            ) : (
                              <ChevronRight className="h-3 w-3" />
                            )}
                            Broker (ROAS)
                          </div>
                        </TableCell>
                        {displayData.map((m, i) => (
                          <TableCell key={i} className={`text-right ${m.brokerRoas >= 1 ? 'text-green-600' : m.brokerRoas > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                            {m.brokerRoas > 0 ? `${m.brokerRoas.toFixed(2)}x` : '-'}
                          </TableCell>
                        ))}
                        <TableCell className={`text-right font-bold ${totals.brokerRoas >= 1 ? 'text-green-600' : totals.brokerRoas > 0 ? 'text-amber-600' : 'text-muted-foreground'}`}>
                          {totals.brokerRoas > 0 ? `${totals.brokerRoas.toFixed(2)}x` : '-'}
                        </TableCell>
                      </TableRow>
                      {expandedRows.includes('broker') && (
                        <>
                          {renderRow('Investimento', 'broker-investimento', displayData.map(m => m.brokerInvestimento), totals.brokerInvestimento, false, true)}
                          {renderRow('Receita', 'broker-receita', displayData.map(m => m.brokerReceita), totals.brokerReceita, false, true, 'broker')}
                          {renderCountRow('Nº Vendas', 'broker-vendas', displayData.map(m => m.brokerVendas), totals.brokerVendas, 'broker')}
                          {renderCountRow('Leads', 'broker-leads', displayData.map(m => m.brokerLeads), totals.brokerLeads)}
                          {renderPercentRow('Taxa Conversão', 'broker-conversion', displayData.map(m => m.brokerLeads > 0 ? m.brokerConversionRate : null))}
                          <TableRow className="bg-muted/30">
                            <TableCell className="font-medium sticky left-0 bg-background pl-8 text-muted-foreground">
                              <div className="flex items-center gap-2">
                                <span className="w-4" />
                                CMQL
                              </div>
                            </TableCell>
                            {displayData.map((m, i) => (
                              <TableCell key={i} className="text-right">
                                {m.brokerCMQL > 0 ? formatBRL(m.brokerCMQL) : '-'}
                              </TableCell>
                            ))}
                            <TableCell className="text-right font-bold">
                              {totals.brokerLeads > 0 ? formatBRL(totals.brokerInvestimento / totals.brokerLeads) : '-'}
                            </TableCell>
                          </TableRow>
                        </>
                      )}
                    </>
                  )}
                </TableBody>
              </Table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Drill-down Dialog */}
      <Dialog open={drillDownOpen} onOpenChange={setDrillDownOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="capitalize">
              {drillDownData?.type} - {drillDownMonth}
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cliente</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {drillDownData?.items.map(item => (
                  <TableRow key={item.id}>
                    <TableCell>{item.client}</TableCell>
                    <TableCell>{item.name}</TableCell>
                    <TableCell>
                      {item.subtype && (
                        <Badge variant="secondary">{item.subtype}</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">{formatBRL(item.value)}</TableCell>
                  </TableRow>
                ))}
                {(!drillDownData?.items || drillDownData.items.length === 0) && (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-8">
                      Nenhum registro encontrado
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </DialogContent>
      </Dialog>
        </TabsContent>

        <TabsContent value="operacao" className="mt-0">
          <ReceitaOperacao />
        </TabsContent>
      </Tabs>
    </div>
  );
}
