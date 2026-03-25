import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GoogleAdsInsightWithClient } from "@/types/googleAds";
import { useMemo } from "react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

interface GoogleAdsChartsProps {
  data: GoogleAdsInsightWithClient[];
  startDate?: string;
  endDate?: string;
}

export const GoogleAdsCharts = ({ data, startDate, endDate }: GoogleAdsChartsProps) => {
  const filteredData = useMemo(() => {
    if (!startDate || !endDate) return data;
    
    return data.filter(d => {
      if (!d.date) return false;
      const date = new Date(d.date);
      return date >= new Date(startDate) && date <= new Date(endDate);
    });
  }, [data, startDate, endDate]);

  const dailyData = useMemo(() => {
    const grouped: Record<string, { spend: number; clicks: number; impressions: number; conversions: number }> = {};

    filteredData.forEach(d => {
      if (!d.date) return;
      const dateKey = d.date.split('T')[0];
      
      if (!grouped[dateKey]) {
        grouped[dateKey] = { spend: 0, clicks: 0, impressions: 0, conversions: 0 };
      }
      
      grouped[dateKey].spend += d.spend || 0;
      grouped[dateKey].clicks += d.clicks || 0;
      grouped[dateKey].impressions += d.impressions || 0;
      grouped[dateKey].conversions += d.conversions || 0;
    });

    return Object.entries(grouped)
      .map(([date, values]) => ({
        date,
        dateFormatted: format(parseISO(date), "dd/MM", { locale: ptBR }),
        ...values,
        ctr: values.impressions > 0 ? (values.clicks / values.impressions) * 100 : 0,
        cpc: values.clicks > 0 ? values.spend / values.clicks : 0,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [filteredData]);

  const clientData = useMemo(() => {
    const grouped: Record<string, { name: string; spend: number; conversions: number }> = {};

    filteredData.forEach(d => {
      const clientId = d.client_id || 'unknown';
      const clientName = d.client_name || 'Sem cliente';
      
      if (!grouped[clientId]) {
        grouped[clientId] = { name: clientName, spend: 0, conversions: 0 };
      }
      
      grouped[clientId].spend += d.spend || 0;
      grouped[clientId].conversions += d.conversions || 0;
    });

    return Object.values(grouped)
      .sort((a, b) => b.spend - a.spend)
      .slice(0, 10);
  }, [filteredData]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 0,
    }).format(value);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Investimento Diário</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="dateFormatted" />
              <YAxis tickFormatter={(value) => formatCurrency(value)} />
              <Tooltip 
                formatter={(value: number) => formatCurrency(value)}
                labelFormatter={(label) => `Data: ${label}`}
              />
              <Line type="monotone" dataKey="spend" stroke="hsl(var(--primary))" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cliques e Conversões</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="dateFormatted" />
              <YAxis />
              <Tooltip labelFormatter={(label) => `Data: ${label}`} />
              <Line type="monotone" dataKey="clicks" stroke="hsl(var(--chart-1))" strokeWidth={2} name="Cliques" />
              <Line type="monotone" dataKey="conversions" stroke="hsl(var(--chart-2))" strokeWidth={2} name="Conversões" />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Investimento por Cliente</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={clientData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" tickFormatter={(value) => formatCurrency(value)} />
              <YAxis dataKey="name" type="category" width={150} />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Bar dataKey="spend" fill="hsl(var(--primary))" name="Investimento" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
