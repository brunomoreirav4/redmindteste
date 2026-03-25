import { useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GoogleAdsInsightWithClient } from "@/types/googleAds";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

interface GoogleAdsChartsSectionProps {
  data: GoogleAdsInsightWithClient[];
  startDate?: string;
  endDate?: string;
}

export const GoogleAdsChartsSection = ({ data, startDate, endDate }: GoogleAdsChartsSectionProps) => {
  const dailyData = useMemo(() => {
    const grouped: Record<string, { spend: number; conversions: number; costPerConversion: number }> = {};

    data.forEach(d => {
      if (!d.date) return;
      const dateKey = d.date.split('T')[0];
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = { spend: 0, conversions: 0, costPerConversion: 0 };
      }
      
      grouped[dateKey].spend += d.spend || 0;
      grouped[dateKey].conversions += d.conversions || 0;
    });

    // Calculate cost per conversion for each day
    Object.keys(grouped).forEach(key => {
      grouped[key].costPerConversion = grouped[key].conversions > 0 
        ? grouped[key].spend / grouped[key].conversions 
        : 0;
    });

    return Object.entries(grouped)
      .map(([date, values]) => ({
        date,
        dateFormatted: format(parseISO(date), "dd/MM/yy", { locale: ptBR }),
        ...values,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [data]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="space-y-6">
      {/* Investimento Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Investimento</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="dateFormatted" 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                tickFormatter={(value) => formatCurrency(value)} 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip 
                formatter={(value: number) => [formatCurrency(value), "Investimento"]}
                labelFormatter={(label) => `Data: ${label}`}
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Line 
                type="monotone" 
                dataKey="spend" 
                stroke="hsl(var(--destructive))" 
                strokeWidth={2}
                name="Investimento"
                dot={{ fill: 'hsl(var(--destructive))' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Conversões Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Conversões</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis 
                dataKey="dateFormatted" 
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                yAxisId="left"
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                yAxisId="right" 
                orientation="right"
                tickFormatter={(value) => formatCurrency(value)}
                stroke="hsl(var(--muted-foreground))"
                tick={{ fill: 'hsl(var(--muted-foreground))' }}
              />
              <Tooltip 
                formatter={(value: number, name: string) => {
                  if (name === "Custo") return [formatCurrency(value), name];
                  return [value, name];
                }}
                labelFormatter={(label) => `Data: ${label}`}
                contentStyle={{
                  backgroundColor: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                }}
              />
              <Legend />
              <Bar 
                yAxisId="left"
                dataKey="conversions" 
                fill="hsl(var(--muted-foreground))" 
                name="Quantidade"
                radius={[4, 4, 0, 0]}
              />
              <Bar 
                yAxisId="right"
                dataKey="costPerConversion" 
                fill="hsl(var(--muted))" 
                name="Custo"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
