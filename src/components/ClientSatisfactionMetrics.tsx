import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { useClientSatisfaction } from "@/hooks/useClientSatisfaction";
import { useClients } from "@/hooks/useClients";
import { useSquads } from "@/hooks/useSquads";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

interface QuarterData {
  quarter: string;
  nps: number;
  csat: number;
  mhs: number;
}

export function ClientSatisfactionMetrics() {
  const [clientSearchOpen, setClientSearchOpen] = useState(false);
  const [filters, setFilters] = useState({
    quarter: "all",
    client: "all",
    squad: "all",
  });

  const { satisfactions } = useClientSatisfaction();
  const { data: clients = [] } = useClients();
  const { squads = [] } = useSquads();

  const selectedClient = useMemo(
    () => clients.find((client) => client.id === filters.client),
    [clients, filters.client]
  );

  // Generate quarters list from data
  const quarters = useMemo(() => {
    const quarterSet = new Set<string>();
    satisfactions.forEach((s) => {
      const date = new Date(s.survey_date);
      const year = date.getFullYear();
      const quarter = Math.floor(date.getMonth() / 3) + 1;
      quarterSet.add(`Q${quarter}-${year}`);
    });
    return Array.from(quarterSet).sort();
  }, [satisfactions]);

  // Filter satisfactions based on selected filters
  const filteredSatisfactions = useMemo(() => {
    return satisfactions.filter((s) => {
      if (filters.quarter !== "all") {
        const date = new Date(s.survey_date);
        const year = date.getFullYear();
        const quarter = Math.floor(date.getMonth() / 3) + 1;
        const quarterStr = `Q${quarter}-${year}`;
        if (quarterStr !== filters.quarter) return false;
      }

      if (filters.client !== "all" && s.client_id !== filters.client) return false;

      if (filters.squad !== "all") {
        const client = clients.find((c) => c.id === s.client_id);
        if (!client || client.squad_id !== filters.squad) return false;
      }

      return true;
    });
  }, [satisfactions, filters, clients]);

  // Calculate metrics
  const metrics = useMemo(() => {
    if (filteredSatisfactions.length === 0) {
      return { nps: 0, csat: 0, mhs: 0 };
    }

    // NPS: (promoters - detractors) / total responses * 100
    const npsResponses = filteredSatisfactions.filter((s) => s.nps !== null);
    const promoters = npsResponses.filter((s) => s.nps! >= 9).length;
    const detractors = npsResponses.filter((s) => s.nps! <= 6).length;
    const nps = npsResponses.length > 0 ? ((promoters - detractors) / npsResponses.length) * 100 : 0;

    // CSAT: Average of all CSAT ratings (0-5)
    const csatValues: number[] = [];
    filteredSatisfactions.forEach((s) => {
      if (s.csat_atendimento !== null) csatValues.push(s.csat_atendimento);
      if (s.csat_campanhas !== null) csatValues.push(s.csat_campanhas);
      if (s.csat_copys !== null) csatValues.push(s.csat_copys);
      if (s.csat_designs !== null) csatValues.push(s.csat_designs);
      if (s.csat_prazos !== null) csatValues.push(s.csat_prazos);
      if (s.csat_resultados !== null) csatValues.push(s.csat_resultados);
    });
    const csat = csatValues.length > 0 ? csatValues.reduce((a, b) => a + b, 0) / csatValues.length : 0;

    // MHS: % of clients "muito desapontado"
    const mhsResponses = filteredSatisfactions.filter((s) => s.mhs !== null);
    const muitoDesapontado = mhsResponses.filter((s) => s.mhs === "muito_desapontado").length;
    const mhs = mhsResponses.length > 0 ? (muitoDesapontado / mhsResponses.length) * 100 : 0;

    return { nps, csat, mhs };
  }, [filteredSatisfactions]);

  // Generate chart data by quarter
  const chartData = useMemo(() => {
    const quarterMap = new Map<string, { npsValues: number[], csatValues: number[], mhsTotal: number, mhsDesapontado: number }>();

    satisfactions.forEach((s) => {
      // Apply client and squad filters
      if (filters.client !== "all" && s.client_id !== filters.client) return;
      if (filters.squad !== "all") {
        const client = clients.find((c) => c.id === s.client_id);
        if (!client || client.squad_id !== filters.squad) return;
      }

      const date = new Date(s.survey_date);
      const year = date.getFullYear();
      const quarter = Math.floor(date.getMonth() / 3) + 1;
      const quarterStr = `Q${quarter}-${year}`;

      if (!quarterMap.has(quarterStr)) {
        quarterMap.set(quarterStr, { npsValues: [], csatValues: [], mhsTotal: 0, mhsDesapontado: 0 });
      }

      const data = quarterMap.get(quarterStr)!;

      if (s.nps !== null) data.npsValues.push(s.nps);
      
      if (s.csat_atendimento !== null) data.csatValues.push(s.csat_atendimento);
      if (s.csat_campanhas !== null) data.csatValues.push(s.csat_campanhas);
      if (s.csat_copys !== null) data.csatValues.push(s.csat_copys);
      if (s.csat_designs !== null) data.csatValues.push(s.csat_designs);
      if (s.csat_prazos !== null) data.csatValues.push(s.csat_prazos);
      if (s.csat_resultados !== null) data.csatValues.push(s.csat_resultados);

      if (s.mhs !== null) {
        data.mhsTotal++;
        if (s.mhs === "muito_desapontado") data.mhsDesapontado++;
      }
    });

    const result: QuarterData[] = [];
    quarterMap.forEach((data, quarter) => {
      const promoters = data.npsValues.filter((v) => v >= 9).length;
      const detractors = data.npsValues.filter((v) => v <= 6).length;
      const nps = data.npsValues.length > 0 ? ((promoters - detractors) / data.npsValues.length) * 100 : 0;

      const csat = data.csatValues.length > 0 ? data.csatValues.reduce((a, b) => a + b, 0) / data.csatValues.length : 0;

      const mhs = data.mhsTotal > 0 ? (data.mhsDesapontado / data.mhsTotal) * 100 : 0;

      result.push({ quarter, nps, csat, mhs });
    });

    return result.sort((a, b) => a.quarter.localeCompare(b.quarter));
  }, [satisfactions, filters, clients]);

  return (
    <div className="space-y-6">
      <div className="flex gap-4 flex-wrap">
        <Select value={filters.quarter} onValueChange={(value) => setFilters({ ...filters, quarter: value })}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filtro de Quarter" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os quarters</SelectItem>
            {quarters.map((q) => (
              <SelectItem key={q} value={q}>
                {q}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover open={clientSearchOpen} onOpenChange={setClientSearchOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={clientSearchOpen}
              className="w-[250px] justify-between"
            >
              {filters.client !== "all" ? selectedClient?.name : "Filtro de Cliente"}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[250px] p-0">
            <Command>
              <CommandInput placeholder="Buscar cliente..." />
              <CommandList>
                <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all"
                    onSelect={() => {
                      setFilters({ ...filters, client: "all" });
                      setClientSearchOpen(false);
                    }}
                  >
                    <Check className={cn("mr-2 h-4 w-4", filters.client === "all" ? "opacity-100" : "opacity-0")} />
                    Todos os clientes
                  </CommandItem>
                  {clients.map((client) => (
                    <CommandItem
                      key={client.id}
                      value={client.name}
                      onSelect={() => {
                        setFilters({ ...filters, client: client.id });
                        setClientSearchOpen(false);
                      }}
                    >
                      <Check className={cn("mr-2 h-4 w-4", filters.client === client.id ? "opacity-100" : "opacity-0")} />
                      {client.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

        <Select value={filters.squad} onValueChange={(value) => setFilters({ ...filters, squad: value })}>
          <SelectTrigger className="w-[200px]">
            <SelectValue placeholder="Filtro de Squad" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os squads</SelectItem>
            {squads.map((squad) => (
              <SelectItem key={squad.id} value={squad.id}>
                {squad.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Métricas</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader>
              <CardTitle>NPS</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{metrics.nps.toFixed(1)}%</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>CSAT</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{metrics.csat.toFixed(2)}</div>
              <p className="text-sm text-muted-foreground">de 0 a 5</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>MHS</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{metrics.mhs.toFixed(1)}%</div>
              <p className="text-sm text-muted-foreground">muito desapontado</p>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Gráficos</h2>
        
        <Card>
          <CardHeader>
            <CardTitle>NPS</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                nps: {
                  label: "NPS",
                  color: "hsl(142, 76%, 36%)",
                },
              }}
              className="h-[300px]"
            >
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="quarter" className="text-muted-foreground" />
                <YAxis domain={[-100, 100]} className="text-muted-foreground" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="nps" stroke="var(--color-nps)" strokeWidth={3} dot={{ fill: "var(--color-nps)", r: 4 }} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>CSAT</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                csat: {
                  label: "CSAT",
                  color: "hsl(38, 92%, 50%)",
                },
              }}
              className="h-[300px]"
            >
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="quarter" className="text-muted-foreground" />
                <YAxis domain={[0, 5]} className="text-muted-foreground" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="csat" stroke="var(--color-csat)" strokeWidth={3} dot={{ fill: "var(--color-csat)", r: 4 }} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>MHS</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer
              config={{
                mhs: {
                  label: "MHS",
                  color: "hsl(346, 77%, 50%)",
                },
              }}
              className="h-[300px]"
            >
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="quarter" className="text-muted-foreground" />
                <YAxis domain={[0, 100]} className="text-muted-foreground" />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line type="monotone" dataKey="mhs" stroke="var(--color-mhs)" strokeWidth={3} dot={{ fill: "var(--color-mhs)", r: 4 }} />
              </LineChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
