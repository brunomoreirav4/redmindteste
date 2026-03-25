import { useState, useMemo, useEffect } from "react";
import { useProfile } from "@/hooks/useProfile";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from 'xlsx';
import { Upload, Download, FileSpreadsheet, Phone, Database, ArrowLeft, ArrowRight, CheckCircle2, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Combobox } from "@/components/ui/combobox";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

interface LeadImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportSuccess: () => void;
}

type ImportDestination = 'redmind' | 'redmind_3c';
type Step = 'destination' | 'upload' | 'mapping' | 'importing' | 'success';

interface FieldOption {
  value: string;
  label: string;
  required: boolean;
  group: string;
}

const FIELD_OPTIONS: FieldOption[] = [
  { value: 'empresa', label: 'Empresa', required: true, group: 'Obrigatórios' },
  { value: 'nome', label: 'Nome', required: true, group: 'Obrigatórios' },
  { value: 'telefone', label: 'Telefone (DDD + Número)', required: false, group: 'Contato' },
  { value: 'origem', label: 'Origem', required: false, group: 'Classificação' },
  { value: 'status', label: 'Status', required: false, group: 'Classificação' },
  { value: 'segmento', label: 'Segmento', required: false, group: 'Classificação' },
  { value: 'modelo_vendas', label: 'Modelo de Vendas', required: false, group: 'Classificação' },
  { value: 'faturamento', label: 'Faturamento', required: false, group: 'Classificação' },
  { value: 'produto', label: 'Produto', required: false, group: 'Classificação' },
  { value: 'cidade', label: 'Cidade', required: false, group: 'Localização' },
  { value: 'estado', label: 'Estado', required: false, group: 'Localização' },
  { value: 'sdr', label: 'SDR', required: false, group: 'Equipe' },
  { value: 'bdr', label: 'BDR', required: false, group: 'Equipe' },
  { value: 'closer', label: 'Closer', required: false, group: 'Equipe' },
  { value: 'data_compra', label: 'Data de Compra', required: false, group: 'Datas' },
  { value: 'hora_compra', label: 'Hora de Compra', required: false, group: 'Datas' },
  { value: 'data_agendamento', label: 'Data Agendamento', required: false, group: 'Datas' },
  { value: 'data_reuniao', label: 'Data Reunião', required: false, group: 'Datas' },
  { value: 'valor_lead', label: 'Valor do Lead', required: false, group: 'Valores' },
  { value: 'valor_venda', label: 'Valor da Venda', required: false, group: 'Valores' },
  { value: 'recomendacoes', label: 'Recomendações', required: false, group: 'Valores' },
  { value: 'origem_especifica', label: 'Origem Específica', required: false, group: 'Outros' },
  { value: 'faz_anuncio', label: 'Faz Anúncio', required: false, group: 'Outros' },
  { value: 'socio', label: 'Sócio / Cargo', required: false, group: 'Outros' },
  { value: 'urgencia', label: 'Urgência', required: false, group: 'Outros' },
  { value: 'responsavel_compra', label: 'Responsável Compra', required: false, group: 'Outros' },
  { value: 'canal_origem_recomendacao', label: 'Canal Origem Recomendação', required: false, group: 'Outros' },
  { value: 'indicador', label: 'Indicador', required: false, group: 'Outros' },
  { value: 'origem_evento', label: 'Origem Evento', required: false, group: 'Outros' },
];

const IGNORE_VALUE = '__ignore__';

export const LeadImportModal = ({ open, onOpenChange, onImportSuccess }: LeadImportModalProps) => {
  const [step, setStep] = useState<Step>('destination');
  const [destination, setDestination] = useState<ImportDestination>('redmind');
  const [selectedBdr, setSelectedBdr] = useState<string>('');
  const [bdrUsers, setBdrUsers] = useState<{ id: string; name: string }[]>([]);
  const [fileData, setFileData] = useState<any[]>([]);
  const [fileColumns, setFileColumns] = useState<string[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [resultMessage, setResultMessage] = useState('');
  const { toast } = useToast();
  const { data: profileData } = useProfile();

  // Fetch BDR users (profiles from setor aquisição or all profiles)
  useEffect(() => {
    const fetchBdrUsers = async () => {
      const { data } = await (supabase as any)
        .from('profiles')
        .select('user_id, name')
        .order('name');
      if (data) {
        setBdrUsers(data.map((p: any) => ({ id: p.user_id, name: p.name })));
      }
    };
    if (open) fetchBdrUsers();
  }, [open]);

  const resetState = () => {
    setStep('destination');
    setDestination('redmind');
    setSelectedBdr('');
    setFileData([]);
    setFileColumns([]);
    setColumnMapping({});
    setResultMessage('');
    setImporting(false);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) resetState();
    onOpenChange(newOpen);
  };

  // Auto-map columns based on name similarity
  const autoMapColumns = (columns: string[]) => {
    const mapping: Record<string, string> = {};
    const autoMappings: Record<string, string[]> = {
      empresa: ['empresa', 'company', 'razao_social', 'razão social', 'razao social'],
      nome: ['nome', 'name', 'contato', 'contact'],
      telefone: ['telefone', 'phone', 'tel', 'celular', 'fone', 'whatsapp'],
      origem: ['origem', 'origin', 'source'],
      status: ['status'],
      segmento: ['segmento', 'segment'],
      cidade: ['cidade', 'city'],
      estado: ['estado', 'state', 'uf'],
      sdr: ['sdr'],
      bdr: ['bdr'],
      closer: ['closer'],
      produto: ['produto', 'product'],
      faturamento: ['faturamento', 'revenue'],
      modelo_vendas: ['modelo_vendas', 'modelo vendas', 'sales_model'],
      valor_lead: ['valor_lead', 'valor lead', 'lead_value'],
      data_compra: ['data_compra', 'data compra', 'purchase_date'],
      hora_compra: ['hora_compra', 'hora compra'],
      urgencia: ['urgencia', 'urgência'],
      socio: ['socio', 'sócio', 'cargo'],
      faz_anuncio: ['faz_anuncio', 'faz anuncio', 'faz anúncio'],
      responsavel_compra: ['responsavel_compra', 'responsavel compra', 'responsável compra'],
      indicador: ['indicador'],
      origem_evento: ['origem_evento', 'origem evento'],
    };

    columns.forEach(col => {
      const normalized = col.toLowerCase().trim();
      for (const [field, aliases] of Object.entries(autoMappings)) {
        if (aliases.includes(normalized)) {
          mapping[col] = field;
          break;
        }
      }
    });

    return mapping;
  };

  const downloadTemplate = () => {
    const template = [
      {
        origem: "broker",
        empresa: "Exemplo Empresa Ltda",
        nome: "João Silva",
        telefone: "11999999999",
        status: "Tentativa de Contato",
        segmento: "Saúde",
        cidade: "São Paulo",
        estado: "SP",
        produto: "Assessoria",
        sdr: "Pedro Costa",
        closer: "Carlos Souza",
      }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template Leads");
    ws['!cols'] = Object.keys(template[0]).map(() => ({ wch: 20 }));
    XLSX.writeFile(wb, "template_importacao_leads.xlsx");

    toast({ title: "Template baixado", description: "Use este arquivo como modelo." });
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        toast({ title: "Erro", description: "A planilha está vazia.", variant: "destructive" });
        return;
      }

      const columns = Object.keys(jsonData[0] as object);
      setFileData(jsonData);
      setFileColumns(columns);
      setColumnMapping(autoMapColumns(columns));
      setStep('mapping');
    } catch (err) {
      console.error('Error reading file:', err);
      toast({ title: "Erro ao ler arquivo", description: "Formato inválido.", variant: "destructive" });
    } finally {
      event.target.value = '';
    }
  };

  const mappedRequiredFields = useMemo(() => {
    const mapped = new Set(Object.values(columnMapping));
    return {
      empresa: mapped.has('empresa'),
      nome: mapped.has('nome'),
    };
  }, [columnMapping]);

  const hasRequiredFields = mappedRequiredFields.empresa && mappedRequiredFields.nome;

  const has3CPhoneField = useMemo(() => {
    if (destination !== 'redmind_3c') return true;
    return new Set(Object.values(columnMapping)).has('telefone');
  }, [columnMapping, destination]);

  // ===== Mapping functions (same as before) =====
  const mapSocio = (value: any): string | null => {
    if (!value) return null;
    const normalized = String(value).toLowerCase().trim();
    const mapping: Record<string, string> = {
      'sócio / proprietário': 'c_level', 'socio / proprietario': 'c_level',
      'ceo / diretor executivo': 'c_level', 'ceo': 'c_level', 'diretor executivo': 'c_level',
      'diretor': 'diretor', 'gerente': 'gerente', 'coordenador': 'coordenador',
      'secretário': 'analista', 'secretario': 'analista', 'analista': 'analista',
    };
    return mapping[normalized] || null;
  };

  const mapProduto = (value: any): string | null => {
    if (!value) return null;
    const normalized = String(value).toLowerCase().trim();
    const mapping: Record<string, string> = {
      'assessoria': 'Assessoria', 'alavancagem comercial': 'Alavancagem Comercial',
      'estruturação estratégica': 'Estruturação Estratégica', 'estruturacao estrategica': 'Estruturação Estratégica',
      'soluções comerciais': 'Soluções Comerciais', 'solucoes comerciais': 'Soluções Comerciais',
    };
    return mapping[normalized] || null;
  };

  const mapModeloVendas = (value: any): string | null => {
    if (!value) return null;
    const normalized = String(value).toLowerCase().trim();
    const mapping: Record<string, string> = {
      'inside sales': 'inside_sales', 'inside': 'inside_sales',
      'assessoria': 'assessoria', 'one time': 'one_time', 'onetime': 'one_time',
    };
    return mapping[normalized] || null;
  };

  const mapFaturamento = (value: any): string | null => {
    if (!value) return null;
    const normalized = String(value).toLowerCase().trim();
    const mapping: Record<string, string> = {
      'até 50 mil': 'Até 50 mil', 'ate 50 mil': 'Até 50 mil',
      'de 51 mil à 70 mil': 'De 51 mil à 70 mil', 'de 51 mil a 70 mil': 'De 51 mil à 70 mil',
      'de 71 mil à 100 mil': 'De 71 mil à 100 mil', 'de 71 mil a 100 mil': 'De 71 mil à 100 mil',
      'de 101 mil à 200 mil': 'De 101 mil à 200 mil', 'de 101 mil a 200 mil': 'De 101 mil à 200 mil',
      'de 201 mil à 400 mil': 'De 201 mil à 400 mil', 'de 201 mil a 400 mil': 'De 201 mil à 400 mil',
      'de 401 mil à 1 milhão': 'De 401 mil à 1 milhão', 'de 401 mil a 1 milhão': 'De 401 mil à 1 milhão',
      'de 1 à 4 milhões': 'De 1 à 4 milhões', 'de 1 a 4 milhões': 'De 1 à 4 milhões',
      'acima de 4 milhões': 'Acima de 4 milhões', 'acima de 4 milhoes': 'Acima de 4 milhões',
    };
    return mapping[normalized] || null;
  };

  const mapUrgencia = (value: any): string | null => {
    if (!value) return null;
    const normalized = String(value).toLowerCase().trim();
    const mapping: Record<string, string> = {
      'imediata': 'imediata',
      'em até três meses': 'ate_tres_meses', 'ate tres meses': 'ate_tres_meses',
      'até três meses': 'ate_tres_meses', 'até 3 meses': 'ate_tres_meses',
      'em até seis meses': 'ate_seis_meses', 'ate seis meses': 'ate_seis_meses',
      'até seis meses': 'ate_seis_meses', 'até 6 meses': 'ate_seis_meses',
      'sem urgência': 'sem_urgencia', 'sem urgencia': 'sem_urgencia',
    };
    return mapping[normalized] || null;
  };

  const parseNumericValue = (value: any): number | null => {
    if (!value) return null;
    if (typeof value === 'number') return value;
    const cleanValue = String(value).replace(/[R$\s.]/g, '').replace(',', '.');
    const parsed = parseFloat(cleanValue);
    return isNaN(parsed) ? null : parsed;
  };

  const parseDate = (value: any): string | null => {
    if (!value) return null;
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    if (typeof value === 'number') {
      const date = new Date((value - 25569) * 86400 * 1000);
      return date.toISOString().split('T')[0];
    }
    return null;
  };

  const parseTime = (value: any): string | null => {
    if (!value) return null;
    if (typeof value === 'string' && /^\d{1,2}:\d{2}(:\d{2})?$/.test(value)) return value;
    if (typeof value === 'number') {
      const totalMinutes = Math.round(value * 24 * 60);
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
    }
    return null;
  };

  const mapOrigin = (value: string | null | undefined): string => {
    if (destination === 'redmind_3c') return 'Outbound';
    if (!value) return 'Broker';
    const normalized = String(value).toLowerCase().trim();
    const originMapping: Record<string, string> = {
      'broker': 'Broker', 'deal broker': 'Broker', 'deal_broker': 'Broker',
      'organico': 'organico', 'orgânico': 'organico',
      'indicacao': 'Indicação', 'indicação': 'Indicação',
      'anuncio': 'anuncio', 'anúncio': 'anuncio',
      'atribuição': 'Atribuição', 'atribuicao': 'Atribuição',
      'eventos': 'Eventos', 'outbound': 'Outbound',
      'recomendação': 'Recomendação', 'recomendacao': 'Recomendação',
    };
    return originMapping[normalized] || 'Broker';
  };

  const getFieldValue = (row: any, fieldName: string): any => {
    // Find which CSV column is mapped to this field
    const csvColumn = Object.entries(columnMapping).find(([, mapped]) => mapped === fieldName)?.[0];
    if (!csvColumn) return null;
    return row[csvColumn];
  };

  const handleImport = async () => {
    setImporting(true);
    setStep('importing');

    try {
      const processedLeads: any[] = [];
      const failedLeads: any[] = [];

      fileData.forEach((row: any, index: number) => {
        try {
          const empresa = getFieldValue(row, 'empresa');
          const nome = getFieldValue(row, 'nome');

          if (!empresa && !nome) {
            failedLeads.push({ line: index + 2, reason: 'Falta empresa e nome' });
            return;
          }

          const lead: any = {
            origin: mapOrigin(getFieldValue(row, 'origem')),
            empresa: empresa || nome || '',
            nome: nome || empresa || '',
            status: getFieldValue(row, 'status') || (destination === 'redmind_3c' ? 'Comprado/ Cadastrado' : 'Tentativa de Contato'),
            telefone: getFieldValue(row, 'telefone') || null,
            segmento: getFieldValue(row, 'segmento') || null,
            modelo_vendas: mapModeloVendas(getFieldValue(row, 'modelo_vendas')),
            faturamento: mapFaturamento(getFieldValue(row, 'faturamento')),
            sdr: getFieldValue(row, 'sdr') || null,
            bdr: (destination === 'redmind_3c' && selectedBdr) ? selectedBdr : (getFieldValue(row, 'bdr') || null),
            closer: getFieldValue(row, 'closer') || null,
            data_agendamento: parseDate(getFieldValue(row, 'data_agendamento')),
            data_reuniao: parseDate(getFieldValue(row, 'data_reuniao')),
            data_compra: parseDate(getFieldValue(row, 'data_compra')),
            hora_compra: parseTime(getFieldValue(row, 'hora_compra')),
            valor_lead: parseNumericValue(getFieldValue(row, 'valor_lead')),
            valor_venda: parseNumericValue(getFieldValue(row, 'valor_venda')),
            cidade: getFieldValue(row, 'cidade') || null,
            estado: getFieldValue(row, 'estado') || null,
            produto: mapProduto(getFieldValue(row, 'produto')),
            origem_especifica: getFieldValue(row, 'origem_especifica') || null,
            faz_anuncio: getFieldValue(row, 'faz_anuncio') || null,
            socio: mapSocio(getFieldValue(row, 'socio')),
            urgencia: mapUrgencia(getFieldValue(row, 'urgencia')),
            responsavel_compra: getFieldValue(row, 'responsavel_compra') || null,
            recomendacoes: parseNumericValue(getFieldValue(row, 'recomendacoes')) || 0,
            canal_origem_recomendacao: getFieldValue(row, 'canal_origem_recomendacao') || null,
            indicador: getFieldValue(row, 'indicador') || null,
            origem_evento: getFieldValue(row, 'origem_evento') || null,
          };

          processedLeads.push(lead);
        } catch (err) {
          failedLeads.push({ line: index + 2, reason: String(err) });
        }
      });

      if (processedLeads.length === 0) {
        toast({ title: "Erro", description: "Nenhum lead válido encontrado.", variant: "destructive" });
        setStep('mapping');
        setImporting(false);
        return;
      }

      // If destination is 3C, validate with 3C FIRST before inserting leads
      let threeCSent = false;
      let threeCErrorMessage: string | null = null;

      if (destination === 'redmind_3c') {
        const leadsWithPhone = processedLeads.filter(l => l.telefone);

        if (leadsWithPhone.length === 0) {
          toast({ title: "Erro", description: "Nenhum lead com telefone válido para envio à 3C Plus.", variant: "destructive" });
          setStep('mapping');
          setImporting(false);
          return;
        }

        const now = new Date();
        const date = now.toLocaleDateString('pt-BR');
        const time = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        const bdrName = selectedBdr || profileData?.name || 'BDR';

        const cloudUrl = `https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/threec-import-mailing`;
        const cloudAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlvbmxlbWhzZGZ1eW1ib25vandlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjYxNzgxMTcsImV4cCI6MjA4MTc1NDExN30.pVMsYqGBM1F-L8q9LGxvBsmiBWLCLEDJAFQ5Qksi2cU';

        const fnResponse = await fetch(cloudUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${cloudAnonKey}`,
            'apikey': cloudAnonKey,
          },
          body: JSON.stringify({
            leads: leadsWithPhone.map(l => ({
              nome: l.nome || l.empresa || '',
              telefone: l.telefone || '',
            })),
            listName: `RedMind + ${bdrName} + ${date} + ${time}`,
          }),
        });

        const data = await fnResponse.json();

        if (!fnResponse.ok || !data?.success) {
          const errMsg = data?.error || 'Erro desconhecido ao criar campanha na 3C Plus';
          toast({ title: 'Erro ao enviar para 3C Plus', description: errMsg, variant: 'destructive' });
          setStep('mapping');
          setImporting(false);
          return;
        }

        threeCSent = true;
        toast({ title: '3C Plus', description: data.message || 'Campanha criada e mailing enviado.' });
      }

      // Only insert leads after 3C succeeds (or if destination is redmind only)
      const { error } = await (supabase as any)
        .from('leads')
        .insert(processedLeads)
        .select();

      if (error) throw error;

      let msg = `${processedLeads.length} lead(s) importado(s) com sucesso.`;
      if (failedLeads.length > 0) msg += ` ${failedLeads.length} ignorado(s).`;
      if (destination === 'redmind_3c') {
        if (threeCSent) {
          msg += ' ✅ Campanha criada na 3C Plus.';
        } else {
          msg += ` ❌ Falha ao criar campanha na 3C Plus${threeCErrorMessage ? `: ${threeCErrorMessage}` : '.'}`;
        }
      }

      setResultMessage(msg);
      setStep('success');
    } catch (error: any) {
      console.error('Erro ao importar leads:', error);
      toast({
        title: "Erro ao importar",
        description: error.message || error.details || "Verifique o formato da planilha.",
        variant: "destructive",
      });
      setStep('mapping');
    } finally {
      setImporting(false);
    }
  };

  // Preview: first 3 rows sample data for a given column
  const getColumnPreview = (col: string) => {
    return fileData.slice(0, 3).map(row => String(row[col] ?? '')).join(', ');
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[85vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {step === 'mapping' && (
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setStep('upload')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            {step === 'destination' && 'Importar Leads'}
            {step === 'upload' && 'Selecionar Arquivo'}
            {step === 'mapping' && 'Mapear Colunas'}
            {step === 'importing' && 'Importando...'}
          </DialogTitle>
        </DialogHeader>

        {/* Step 1: Destination */}
        {step === 'destination' && (
          <div className="space-y-4 py-2">
            <p className="text-sm font-medium">Onde deseja importar os leads?</p>
            <RadioGroup
              value={destination}
              onValueChange={(val) => setDestination(val as ImportDestination)}
              className="space-y-3"
            >
              <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                   onClick={() => setDestination('redmind')}>
                <RadioGroupItem value="redmind" id="redmind" className="mt-0.5" />
                <div className="flex-1">
                  <Label htmlFor="redmind" className="flex items-center gap-2 cursor-pointer font-medium">
                    <Database className="h-4 w-4" />
                    Somente RedMind
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Os leads serão cadastrados apenas no sistema RedMind
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-accent/50 transition-colors cursor-pointer"
                   onClick={() => setDestination('redmind_3c')}>
                <RadioGroupItem value="redmind_3c" id="redmind_3c" className="mt-0.5" />
                <div className="flex-1">
                  <Label htmlFor="redmind_3c" className="flex items-center gap-2 cursor-pointer font-medium">
                    <Phone className="h-4 w-4" />
                    RedMind + 3C Plus
                  </Label>
                  <p className="text-xs text-muted-foreground mt-1">
                    Os leads serão cadastrados no RedMind <strong>e</strong> enviados como mailing na 3C Plus.
                    Origem será <strong>Outbound</strong>.
                  </p>
                </div>
              </div>
            </RadioGroup>

            {destination === 'redmind_3c' && (
              <div className="space-y-2 p-3 border rounded-lg">
                <Label className="text-sm font-medium">BDR Responsável</Label>
                <Combobox
                  options={bdrUsers.map(u => ({ value: u.name, label: u.name }))}
                  value={selectedBdr}
                  onValueChange={setSelectedBdr}
                  placeholder="Selecione o BDR"
                  searchPlaceholder="Buscar por nome..."
                  emptyText="Nenhum BDR encontrado."
                  allowCustom={false}
                />
                <p className="text-xs text-muted-foreground">
                  O BDR selecionado será atribuído a todos os leads importados.
                </p>
              </div>
            )}

            <Button className="w-full" onClick={() => setStep('upload')} disabled={destination === 'redmind_3c' && !selectedBdr}>
              Próximo <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          </div>
        )}

        {/* Step 2: Upload */}
        {step === 'upload' && (
          <div className="space-y-4 py-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FileSpreadsheet className="h-4 w-4" />
              <span>Selecione uma planilha para importar</span>
            </div>

            <Button onClick={downloadTemplate} variant="outline" className="w-full">
              <Download className="h-4 w-4 mr-2" />
              Baixar Template de Exemplo
            </Button>

            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-accent/50 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
                  <p className="mb-2 text-sm text-muted-foreground">
                    <span className="font-semibold">Clique para selecionar</span> ou arraste o arquivo
                  </p>
                  <p className="text-xs text-muted-foreground">XLSX, XLS ou CSV</p>
                </div>
                <input
                  type="file"
                  className="hidden"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileSelect}
                />
              </label>
            </div>

            <Button variant="ghost" className="w-full" onClick={() => setStep('destination')}>
              <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
            </Button>
          </div>
        )}

        {/* Step 3: Column Mapping */}
        {step === 'mapping' && (
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {fileData.length} linha(s) encontrada(s) · {fileColumns.length} coluna(s)
              </p>
              <div className="flex gap-1">
                {mappedRequiredFields.empresa ? (
                  <Badge variant="default" className="text-xs gap-1"><CheckCircle2 className="h-3 w-3" /> Empresa</Badge>
                ) : (
                  <Badge variant="destructive" className="text-xs gap-1"><AlertCircle className="h-3 w-3" /> Empresa</Badge>
                )}
                {mappedRequiredFields.nome ? (
                  <Badge variant="default" className="text-xs gap-1"><CheckCircle2 className="h-3 w-3" /> Nome</Badge>
                ) : (
                  <Badge variant="destructive" className="text-xs gap-1"><AlertCircle className="h-3 w-3" /> Nome</Badge>
                )}
              </div>
            </div>

            {destination === 'redmind_3c' && !has3CPhoneField && (
              <div className="p-2 bg-destructive/10 border border-destructive/30 rounded-md text-xs text-destructive">
                ⚠️ Mapeie uma coluna para <strong>Telefone</strong> para envio à 3C Plus.
              </div>
            )}

            <ScrollArea className="max-h-[340px] pr-2">
              <div className="space-y-3">
                {fileColumns.map(col => {
                  const preview = getColumnPreview(col);
                  const currentValue = columnMapping[col] || IGNORE_VALUE;

                  return (
                    <div key={col} className="border rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{col}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            Ex: {preview || '(vazio)'}
                          </p>
                        </div>
                        <Select
                          value={currentValue}
                          onValueChange={(val) => {
                            setColumnMapping(prev => {
                              const next = { ...prev };
                              if (val === IGNORE_VALUE) {
                                delete next[col];
                              } else {
                                // Remove this field from any other column
                                Object.keys(next).forEach(k => {
                                  if (next[k] === val) delete next[k];
                                });
                                next[col] = val;
                              }
                              return next;
                            });
                          }}
                        >
                          <SelectTrigger className="w-[200px]">
                            <SelectValue placeholder="Ignorar coluna" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value={IGNORE_VALUE}>
                              <span className="text-muted-foreground">Ignorar coluna</span>
                            </SelectItem>
                            {FIELD_OPTIONS.map(opt => (
                              <SelectItem key={opt.value} value={opt.value}>
                                {opt.label} {opt.required && <span className="text-destructive">*</span>}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>

            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setStep('upload')}>
                <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
              </Button>
              <Button
                className="flex-1"
                onClick={handleImport}
                disabled={!hasRequiredFields || (destination === 'redmind_3c' && !has3CPhoneField)}
              >
                Importar {fileData.length} lead(s) <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        )}

        {/* Step 4: Importing */}
        {step === 'importing' && (
          <div className="py-8 text-center space-y-3">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto" />
            <p className="text-sm text-muted-foreground">
              {destination === 'redmind_3c'
                ? 'Importando leads e criando campanha na 3C Plus...'
                : 'Importando leads...'}
            </p>
          </div>
        )}

        {/* Step 5: Success */}
        {step === 'success' && (
          <div className="py-8 text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto" />
            <div className="space-y-2">
              <p className="text-sm font-medium">Importação Concluída</p>
              <p className="text-sm text-muted-foreground whitespace-pre-line">{resultMessage}</p>
            </div>
            <Button onClick={() => {
              handleOpenChange(false);
              onImportSuccess();
            }}>
              Fechar
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
