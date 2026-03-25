import { Button } from "@/components/ui/button";
import { startOfMonth, endOfMonth, subDays, subMonths, format } from "date-fns";

interface DatePresetsProps {
  onSelect: (startDate: string, endDate: string) => void;
}

export function DatePresets({ onSelect }: DatePresetsProps) {
  const today = new Date();
  const formatDate = (date: Date) => format(date, "yyyy-MM-dd");

  const presets = [
    {
      label: "Ontem",
      getRange: () => {
        const yesterday = subDays(today, 1);
        return { start: yesterday, end: yesterday };
      },
    },
    {
      label: "Últimos 7 dias",
      getRange: () => ({
        start: subDays(today, 6),
        end: today,
      }),
    },
    {
      label: "Últimos 30 dias",
      getRange: () => ({
        start: subDays(today, 29),
        end: today,
      }),
    },
    {
      label: "Este mês",
      getRange: () => ({
        start: startOfMonth(today),
        end: endOfMonth(today),
      }),
    },
    {
      label: "Último mês",
      getRange: () => {
        const lastMonth = subMonths(today, 1);
        return {
          start: startOfMonth(lastMonth),
          end: endOfMonth(lastMonth),
        };
      },
    },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {presets.map((preset) => (
        <Button
          key={preset.label}
          variant="outline"
          size="sm"
          onClick={() => {
            const range = preset.getRange();
            onSelect(formatDate(range.start), formatDate(range.end));
          }}
        >
          {preset.label}
        </Button>
      ))}
    </div>
  );
}
