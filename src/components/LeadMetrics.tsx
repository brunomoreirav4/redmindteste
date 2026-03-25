import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LeadMetricsGeral } from "./LeadMetricsGeral";
import { LeadMetricsBroker } from "./LeadMetricsBroker";
import type { Lead } from "@/hooks/useLeads";

interface LeadMetricsProps {
  leads: Lead[];
}

export function LeadMetrics({ leads }: LeadMetricsProps) {
  const [activeTab, setActiveTab] = useState("geral");

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="inline-flex h-10 items-center justify-center rounded-[0.875rem] bg-muted/50 p-1 text-muted-foreground gap-0.5 w-auto">
          <TabsTrigger value="geral" className="rounded-[0.625rem] px-5 py-1.5 text-[13px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:text-foreground transition-all duration-300">Geral</TabsTrigger>
          <TabsTrigger value="broker" className="rounded-[0.625rem] px-5 py-1.5 text-[13px] font-medium data-[state=active]:bg-card data-[state=active]:shadow-sm data-[state=active]:text-foreground transition-all duration-300">Broker</TabsTrigger>
        </TabsList>

        <TabsContent value="geral" className="space-y-6 mt-6">
          <LeadMetricsGeral leads={leads} />
        </TabsContent>

        <TabsContent value="broker" className="space-y-6 mt-6">
          <LeadMetricsBroker leads={leads} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
