import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, DollarSign, Users, Target } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonetizacaoDealWithRelations } from '@/hooks/useMonetizacaoDeals';
import { MonetizacaoFilters, MonetizacaoFiltersState } from './MonetizacaoFilters';

interface MonetizacaoMetricsProps {
  deals: MonetizacaoDealWithRelations[];
  columns: Array<{ id: string; title: string }>;
  filters: MonetizacaoFiltersState;
  onFiltersChange: (filters: MonetizacaoFiltersState) => void;
}

export const MonetizacaoMetrics = ({ deals, columns, filters, onFiltersChange }: MonetizacaoMetricsProps) => {

  // Definir as etapas do funil na ordem correta
  const funnelStages = [
    'Account Planning',
    'Mão Levantada',
    'Proposta Enviada',
    'Na Rua',
    'Ganho'
  ];

  // Calcular métricas do funil (cumulativo - cada etapa soma com as de baixo)
  const funnelMetrics = useMemo(() => {
    const metrics = funnelStages.map((stage, index) => {
      // Pegar deals desta etapa e de todas as etapas abaixo
      const stagesToInclude = funnelStages.slice(index);

      const stageDeals = deals.filter(deal => {
        return deal.status && stagesToInclude.some(s => 
          s.toLowerCase() === deal.status?.toLowerCase()
        );
      });

      const totalValue = stageDeals.reduce((sum, deal) => 
        sum + (deal.fee_value || 0) + (deal.ot_value || 0), 0
      );

      return {
        stage,
        count: stageDeals.length,
        value: totalValue,
      };
    });

    // Calcular taxa de conversão entre etapas
    const metricsWithConversion = metrics.map((metric, index) => {
      let conversionRate = 100;
      if (index > 0 && metrics[index - 1].count > 0) {
        conversionRate = (metric.count / metrics[index - 1].count) * 100;
      }
      return {
        ...metric,
        conversionRate,
      };
    });

      return metricsWithConversion;
  }, [deals, funnelStages]);

  // Calcular métricas de deals ganhos
  const wonDeals = deals.filter(deal => 
    deal.status?.toLowerCase() === 'ganho'
  );
  
  const totalWonDeals = wonDeals.length;
  const totalWonValue = wonDeals.reduce((sum, deal) => 
    sum + (deal.fee_value || 0) + (deal.ot_value || 0), 0
  );
  const averageWonValue = totalWonDeals > 0 ? totalWonValue / totalWonDeals : 0;

  // Taxa de conversão geral (do topo ao fundo do funil)
  const overallConversionRate = funnelMetrics.length > 0 && funnelMetrics[0].count > 0
    ? (funnelMetrics[funnelMetrics.length - 1].count / funnelMetrics[0].count) * 100
    : 0;

  // Calcular dados mensais de deals ganhos
  const monthlyData = useMemo(() => {
    const wonDeals = deals.filter(deal => 
      deal.status?.toLowerCase() === 'ganho'
    );

    // Agrupar por mês
    const monthlyMap = new Map<string, { count: number; value: number }>();

    wonDeals.forEach(deal => {
      const dateToUse = deal.data_ganho || deal.data_account_planning;
      if (!dateToUse) return;

      const monthKey = format(parseISO(dateToUse), 'MMM/yy', { locale: ptBR });
      const existing = monthlyMap.get(monthKey) || { count: 0, value: 0 };
      monthlyMap.set(monthKey, {
        count: existing.count + 1,
        value: existing.value + (deal.fee_value || 0) + (deal.ot_value || 0)
      });
    });

    // Converter para array e ordenar por data
    return Array.from(monthlyMap.entries())
      .map(([month, data]) => ({
        month,
        quantidade: data.count,
        valor: data.value
      }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }, [deals]);

  const maxCount = funnelMetrics.length > 0 ? funnelMetrics[0].count : 1;

  return (
    <div className="space-y-6">
      {/* Filtros */}
      <MonetizacaoFilters 
        filters={filters}
        onFiltersChange={onFiltersChange}
        columns={columns}
      />

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {[
          { label: "Total Ganho", value: String(totalWonDeals), icon: Users },
          { label: "Valor Total Ganho", value: `R$ ${totalWonValue.toFixed(2)}`, icon: DollarSign },
          { label: "Ticket Médio Ganho", value: `R$ ${averageWonValue.toFixed(2)}`, icon: TrendingUp },
          { label: "Taxa de Conversão", value: `${overallConversionRate.toFixed(1)}%`, icon: Target },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-5">
              <CardTitle className="text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-[0.06em]">{stat.label}</CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground/40" />
            </CardHeader>
            <CardContent className="pb-5">
              <div className="text-[1.75rem] font-extrabold tracking-[-0.04em] leading-none">{stat.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Funil de Oportunidades - Visual */}
      <Card>
        <CardHeader>
          <CardTitle>Funil de Oportunidades</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative py-8">
            {funnelMetrics.map((metric, index) => {
              const widthPercentage = maxCount > 0 ? (metric.count / maxCount) * 100 : 0;
              const minWidth = 20; // Largura mínima para visualização
              const finalWidth = Math.max(widthPercentage, minWidth);
              
              return (
                <div key={metric.stage} className="mb-4">
                  {/* Barra do funil */}
                  <div className="flex items-center justify-center mb-2">
                    <div
                      className="relative transition-all duration-300"
                      style={{ width: `${finalWidth}%` }}
                    >
                      <div
                        className="h-16 flex items-center justify-center text-white font-semibold rounded shadow-lg relative overflow-hidden"
                        style={{
                          background: `linear-gradient(135deg, 
                            hsl(${10 + index * 8}, 75%, ${50 - index * 4}%), 
                            hsl(${10 + index * 8}, 70%, ${40 - index * 4}%))`,
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent" />
                        <span className="relative z-10 text-base">{metric.stage}</span>
                      </div>
                    </div>
                  </div>
                  
                  {/* Informações da etapa */}
                  <div className="flex justify-between items-center px-4 text-sm">
                    <div className="flex gap-4">
                      <span className="font-semibold text-white">
                        {metric.count} oportunidades
                      </span>
                      {index > 0 && (
                        <span className="text-white/80">
                          {metric.conversionRate.toFixed(1)}% conversão
                        </span>
                      )}
                    </div>
                    <span className="font-semibold text-white">
                      R$ {metric.value.toFixed(2)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Gráfico de Comparação Mensal */}
      <Card>
        <CardHeader>
          <CardTitle>Comparação Mensal - Oportunidades Ganhas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                <XAxis 
                  dataKey="month" 
                  tick={{ fill: 'white' }}
                  stroke="white"
                />
                <YAxis 
                  yAxisId="left"
                  orientation="left"
                  tick={{ fill: 'white' }}
                  stroke="white"
                  label={{ value: 'Quantidade', angle: -90, position: 'insideLeft', fill: 'white' }}
                />
                <YAxis 
                  yAxisId="right"
                  orientation="right"
                  tick={{ fill: 'white' }}
                  stroke="white"
                  label={{ value: 'Valor (R$)', angle: 90, position: 'insideRight', fill: 'white' }}
                  tickFormatter={(value) => `R$ ${value.toLocaleString()}`}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--background))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'white'
                  }}
                  formatter={(value: number, name: string) => {
                    if (name === 'valor') return [`R$ ${value.toFixed(2)}`, 'Valor'];
                    return [value, 'Quantidade'];
                  }}
                />
                <Legend wrapperStyle={{ color: 'white' }} />
                <Bar 
                  yAxisId="left"
                  dataKey="quantidade" 
                  fill="hsl(18, 75%, 46%)" 
                  name="Quantidade"
                  radius={[4, 4, 0, 0]}
                />
                <Bar 
                  yAxisId="right"
                  dataKey="valor" 
                  fill="hsl(26, 70%, 36%)" 
                  name="Valor"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
