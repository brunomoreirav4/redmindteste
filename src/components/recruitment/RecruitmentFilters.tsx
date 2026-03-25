import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";
import React, { useState } from "react";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";

interface RecruitmentFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  positionFilter: string;
  onPositionFilterChange: (value: string) => void;
}

export const RecruitmentFilters = React.memo(function RecruitmentFilters({
  searchTerm,
  onSearchChange,
  positionFilter,
  onPositionFilterChange,
}: RecruitmentFiltersProps) {
  const [localSearch, setLocalSearch] = useState(searchTerm);
  const [localPosition, setLocalPosition] = useState(positionFilter);
  const debouncedSearch = useDebouncedValue(localSearch, 300);
  const debouncedPosition = useDebouncedValue(localPosition, 300);

  React.useEffect(() => {
    if (debouncedSearch !== searchTerm) onSearchChange(debouncedSearch);
  }, [debouncedSearch, onSearchChange, searchTerm]);

  React.useEffect(() => {
    if (debouncedPosition !== positionFilter) onPositionFilterChange(debouncedPosition);
  }, [debouncedPosition, onPositionFilterChange, positionFilter]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-card rounded-lg border">
      <div>
        <Label htmlFor="search">Buscar por nome</Label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            id="search"
            placeholder="Digite o nome do candidato..."
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="position">Filtrar por cargo</Label>
        <Input
          id="position"
          placeholder="Digite o cargo..."
          value={localPosition}
          onChange={(e) => setLocalPosition(e.target.value)}
        />
      </div>
    </div>
  );
});
