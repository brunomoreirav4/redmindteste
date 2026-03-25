import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { Client } from "@/types/client";

interface ClientHealthModalProps {
  client: Client;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdate: () => void;
}

export function ClientHealthModal({ client, open, onOpenChange, onUpdate }: ClientHealthModalProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const [tevePrimeiroCheckin, setTevePrimeiroCheckin] = useState(client.teve_primeiro_checkin ?? false);
  const [pilarRelacionamento, setPilarRelacionamento] = useState<number | null>(
    client.pilar_relacionamento ?? null
  );
  const [pilarVendas, setPilarVendas] = useState<number | null>(client.pilar_vendas ?? null);
  const [pilarEntregasPrazo, setPilarEntregasPrazo] = useState<number | null>(
    client.pilar_entregas_prazo ?? null
  );
  const [pilarEntregasQualidade, setPilarEntregasQualidade] = useState<number | null>(
    client.pilar_entregas_qualidade ?? null
  );

  const handleSave = async () => {
    setIsLoading(true);
    try {
      const { error } = await (supabase as any)
        .from("clients")
        .update({
          teve_primeiro_checkin: tevePrimeiroCheckin,
          pilar_relacionamento: pilarRelacionamento,
          pilar_vendas: pilarVendas,
          pilar_entregas_prazo: pilarEntregasPrazo,
          pilar_entregas_qualidade: pilarEntregasQualidade,
        })
        .eq("id", client.id);

      if (error) throw error;

      toast({
        title: "Saúde do cliente atualizada",
        description: "A flag e nota foram recalculadas automaticamente.",
      });

      onUpdate();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating client health:", error);
      toast({
        title: "Erro ao atualizar",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Atualizar Saúde do Cliente: {client.name}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Primeiro Check-in */}
          <div className="flex items-center justify-between space-x-2">
            <div className="space-y-0.5">
              <Label htmlFor="checkin" className="font-semibold">
                Teve o primeiro check-in?
              </Label>
              <p className="text-sm text-muted-foreground">
                Clientes sem primeiro check-in ficam em "Onboarding"
              </p>
            </div>
            <Switch
              id="checkin"
              checked={tevePrimeiroCheckin}
              onCheckedChange={setTevePrimeiroCheckin}
            />
          </div>

          {/* Relacionamento */}
          <div className="space-y-2">
            <Label className="font-semibold">
              Relacionamento <span className="text-muted-foreground text-sm">(Peso: 30%)</span>
            </Label>
            <Select
              value={pilarRelacionamento?.toString() ?? ""}
              onValueChange={(value) => setPilarRelacionamento(value ? parseInt(value) : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a avaliação" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Ruim (0 pontos)</SelectItem>
                <SelectItem value="5">Médio (5 pontos)</SelectItem>
                <SelectItem value="10">Bom (10 pontos)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Vendas (Resultado) */}
          <div className="space-y-2">
            <Label className="font-semibold">
              Vendas / Resultado <span className="text-muted-foreground text-sm">(Peso: 40%)</span>
            </Label>
            <Select
              value={pilarVendas?.toString() ?? ""}
              onValueChange={(value) => setPilarVendas(value ? parseInt(value) : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione o resultado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Nenhuma Venda (0 pontos)</SelectItem>
                <SelectItem value="3">ROAS ≤ 1 ou Não Metrificado (3 pontos)</SelectItem>
                <SelectItem value="6">Break-even (6 pontos)</SelectItem>
                <SelectItem value="10">Break-even e ROAS &gt; 4 (10 pontos)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Entregas no Prazo */}
          <div className="space-y-2">
            <Label className="font-semibold">
              Entregas no Prazo <span className="text-muted-foreground text-sm">(Peso: 15%)</span>
            </Label>
            <Select
              value={pilarEntregasPrazo?.toString() ?? ""}
              onValueChange={(value) => setPilarEntregasPrazo(value ? parseInt(value) : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a opção" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Não (0 pontos)</SelectItem>
                <SelectItem value="10">Sim (10 pontos)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Entregas de Qualidade */}
          <div className="space-y-2">
            <Label className="font-semibold">
              Entregas de Qualidade <span className="text-muted-foreground text-sm">(Peso: 15%)</span>
            </Label>
            <Select
              value={pilarEntregasQualidade?.toString() ?? ""}
              onValueChange={(value) => setPilarEntregasQualidade(value ? parseInt(value) : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a opção" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Não (0 pontos)</SelectItem>
                <SelectItem value="10">Sim (10 pontos)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Preview da Nota (se aplicável) */}
          {tevePrimeiroCheckin && (
            <div className="p-4 bg-muted rounded-lg space-y-2">
              <p className="text-sm font-medium">Prévia do Cálculo:</p>
              <p className="text-xs text-muted-foreground">
                Nota Final = (Relacionamento × 0,30) + (Vendas × 0,40) + (Prazo × 0,15) + (Qualidade × 0,15)
              </p>
              {pilarRelacionamento !== null &&
                pilarVendas !== null &&
                pilarEntregasPrazo !== null &&
                pilarEntregasQualidade !== null && (
                  <p className="text-sm">
                    = ({pilarRelacionamento} × 0,30) + ({pilarVendas} × 0,40) + ({pilarEntregasPrazo} × 0,15) + (
                    {pilarEntregasQualidade} × 0,15) ={" "}
                    <span className="font-bold">
                      {(
                        pilarRelacionamento * 0.3 +
                        pilarVendas * 0.4 +
                        pilarEntregasPrazo * 0.15 +
                        pilarEntregasQualidade * 0.15
                      ).toFixed(2)}
                    </span>
                  </p>
                )}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isLoading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={isLoading}>
            {isLoading ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
