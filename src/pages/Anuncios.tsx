import { useState, useMemo } from "react";
import { useMetaAdsInsights } from "@/hooks/useMetaAdsInsights";
import { useGoogleAdsInsights } from "@/hooks/useGoogleAdsInsights";
import { useClients } from "@/hooks/useClients";
import { MetaAdsFilters } from "@/types/metaAds";
import { GoogleAdsFilters } from "@/types/googleAds";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3 } from "lucide-react";
import { MetaAdsMetrics } from "@/components/MetaAdsMetrics";
import { MetaAdsCharts } from "@/components/MetaAdsCharts";
import { MetaAdsTable } from "@/components/MetaAdsTable";
import { GoogleAdsMetricsSimple } from "@/components/GoogleAdsMetricsSimple";
import { GoogleAdsChartsSection } from "@/components/GoogleAdsChartsSection";
import { GoogleAdsTable } from "@/components/GoogleAdsTable";
import { GeralAdsMetrics } from "@/components/GeralAdsMetrics";

export default function Anuncios() {
  const defaultDates = useMemo(() => {
    const today = new Date();
    today.setHours(today.getHours() - 3);
    const endDate = today.toISOString().split('T')[0];
    
    const startDateObj = new Date(today);
    startDateObj.setDate(startDateObj.getDate() - 6);
    const startDate = startDateObj.toISOString().split('T')[0];
    
    return { startDate, endDate };
  }, []);
  
  const [filters, setFilters] = useState<{ startDate?: string; endDate?: string; client_id?: string }>(defaultDates);
  
  const expandedFilters = useMemo(() => {
    if (!filters.startDate || !filters.endDate) {
      return filters;
    }

    const start = new Date(filters.startDate);
    const end = new Date(filters.endDate);
    const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - daysDiff);
    const expandedStartDate = prevStart.toISOString().split('T')[0];

    return {
      ...filters,
      startDate: expandedStartDate,
      endDate: filters.endDate,
    };
  }, [filters]);
  
  const { data: metaInsights, isLoading: metaLoading } = useMetaAdsInsights(expandedFilters as MetaAdsFilters);
  const { data: googleInsights, isLoading: googleLoading } = useGoogleAdsInsights(expandedFilters as GoogleAdsFilters);
  const { data: clients } = useClients();
  
  const sortedClients = clients?.slice().sort((a, b) => a.name.localeCompare(b.name)) || [];

  // Filter Google insights for charts (only current period)
  const filteredGoogleInsights = useMemo(() => {
    if (!googleInsights || !filters.startDate || !filters.endDate) return googleInsights || [];
    return googleInsights.filter(insight => {
      if (!insight.date) return false;
      if (insight.date < filters.startDate!) return false;
      if (insight.date > filters.endDate!) return false;
      if (filters.client_id && insight.client_id !== filters.client_id) return false;
      return true;
    });
  }, [googleInsights, filters]);

  return (
    <div className="flex flex-col h-screen">
      <div className="flex-shrink-0 bg-background border-b border-border p-8 pb-4">
        <div className="flex items-center gap-4 mb-4">
          <BarChart3 className="h-7 w-7 text-primary opacity-60" />
          <div className="space-y-1">
            <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Tráfego Pago</p>
            <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Relatórios de Anúncios</h1>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <Tabs defaultValue="geral" className="h-full flex flex-col">
          <div className="flex-shrink-0 border-b border-border px-8">
            <TabsList>
              <TabsTrigger value="geral">Geral</TabsTrigger>
              <TabsTrigger value="meta">Meta Ads</TabsTrigger>
              <TabsTrigger value="google">Google Ads</TabsTrigger>
            </TabsList>
          </div>

          {/* Aba Geral - Soma dos dois */}
          <TabsContent value="geral" className="flex-1 overflow-auto p-8 mt-0">
            <GeralAdsMetrics 
              metaInsights={metaInsights || []}
              googleInsights={googleInsights || []}
              clients={sortedClients}
              filters={filters}
              onFiltersChange={setFilters}
            />
          </TabsContent>

          {/* Aba Meta Ads */}
          <TabsContent value="meta" className="flex-1 overflow-auto mt-0">
            <Tabs defaultValue="tabela" className="h-full flex flex-col">
              <div className="flex-shrink-0 border-b border-border px-8">
                <TabsList>
                  <TabsTrigger value="tabela">Tabela</TabsTrigger>
                  <TabsTrigger value="metrics">Métricas</TabsTrigger>
                  <TabsTrigger value="charts">Gráficos</TabsTrigger>
                </TabsList>
              </div>
              
              <TabsContent value="tabela" className="flex-1 overflow-auto p-8 mt-0">
                <MetaAdsTable 
                  data={metaInsights || []} 
                  clients={sortedClients}
                  filters={filters}
                  onFiltersChange={setFilters}
                  isLoading={metaLoading}
                />
              </TabsContent>
              
              <TabsContent value="metrics" className="flex-1 overflow-auto p-8 mt-0">
                {metaLoading ? (
                  <div className="text-center py-8">Carregando...</div>
                ) : (
                  <MetaAdsMetrics 
                    insights={metaInsights || []} 
                    clients={sortedClients}
                    filters={filters}
                    onFiltersChange={setFilters}
                  />
                )}
              </TabsContent>
              
              <TabsContent value="charts" className="flex-1 overflow-auto p-8 mt-0">
                {metaLoading ? (
                  <div className="text-center py-8">Carregando...</div>
                ) : (
                  <MetaAdsCharts 
                    insights={metaInsights || []} 
                    clients={sortedClients}
                  />
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>

          {/* Aba Google Ads */}
          <TabsContent value="google" className="flex-1 overflow-auto mt-0">
            <Tabs defaultValue="tabela" className="h-full flex flex-col">
              <div className="flex-shrink-0 border-b border-border px-8">
                <TabsList>
                  <TabsTrigger value="tabela">Tabela</TabsTrigger>
                  <TabsTrigger value="metrics">Métricas</TabsTrigger>
                  <TabsTrigger value="charts">Gráficos</TabsTrigger>
                </TabsList>
              </div>
              
              <TabsContent value="tabela" className="flex-1 overflow-auto p-8 mt-0">
                <GoogleAdsTable 
                  data={googleInsights || []} 
                  clients={sortedClients}
                  filters={filters}
                  onFiltersChange={setFilters}
                  isLoading={googleLoading}
                />
              </TabsContent>
              
              <TabsContent value="metrics" className="flex-1 overflow-auto p-8 mt-0">
                {googleLoading ? (
                  <div className="text-center py-8">Carregando...</div>
                ) : googleInsights && googleInsights.length > 0 ? (
                  <GoogleAdsMetricsSimple 
                    data={googleInsights} 
                    clients={sortedClients}
                    filters={filters}
                    onFiltersChange={setFilters}
                  />
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhum dado do Google Ads encontrado. Configure o webhook no Make para sincronizar.
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="charts" className="flex-1 overflow-auto p-8 mt-0">
                {googleLoading ? (
                  <div className="text-center py-8">Carregando...</div>
                ) : filteredGoogleInsights.length > 0 ? (
                  <GoogleAdsChartsSection 
                    data={filteredGoogleInsights}
                    startDate={filters.startDate}
                    endDate={filters.endDate}
                  />
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    Nenhum dado do Google Ads encontrado.
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
