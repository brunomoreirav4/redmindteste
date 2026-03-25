interface FunnelStage {
  stage: string;
  count: number;
  percentage: number;
}

interface SalesFunnelChartProps {
  data: FunnelStage[];
}

export function SalesFunnelChart({ data }: SalesFunnelChartProps) {
  // A primeira etapa sempre é 100%
  const maxPercentage = 100;

  // Calcular taxa de conversão entre etapas
  const getConversionRate = (index: number): string => {
    if (index === 0) return "100%";
    const currentCount = data[index].count;
    const previousCount = data[index - 1].count;
    if (previousCount === 0) return "0%";
    return `${((currentCount / previousCount) * 100).toFixed(1)}%`;
  };

  return (
    <div className="w-full space-y-1 py-4">
      {/* Título e 100% no topo */}
      <div className="text-center mb-4">
        <p className="text-sm text-foreground font-semibold">100%</p>
      </div>

      {/* Etapas do funil */}
      <div className="space-y-1">
        {data.map((item, index) => {
          const widthPercentage = (item.percentage / maxPercentage) * 100;
          const conversionRate = getConversionRate(index);

          return (
            <div key={item.stage} className="flex items-center gap-4">
              {/* Nome da etapa */}
              <div className="w-40 text-right flex-shrink-0">
                <p className="text-sm text-foreground font-medium">
                  {item.stage}
                </p>
              </div>

              {/* Barra do funil */}
              <div className="flex-1 flex justify-center">
                <div
                  className="h-12 bg-primary rounded flex items-center justify-center transition-all duration-300"
                  style={{ width: `${widthPercentage}%`, minWidth: "80px" }}
                >
                  <span className="text-white font-bold text-sm">
                    {item.count}
                  </span>
                </div>
              </div>

              {/* Taxa de conversão */}
              <div className="w-40 flex-shrink-0">
                <p className="text-sm text-muted-foreground">
                  {index > 0 && <span className="text-primary font-medium">{conversionRate}</span>}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Porcentagem final embaixo */}
      <div className="text-center mt-4">
        <p className="text-sm text-foreground font-semibold">
          {data[data.length - 1]?.percentage.toFixed(1)}%
        </p>
      </div>
    </div>
  );
}
