import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Copy, CheckCircle, AlertCircle, ArrowLeftRight, Shield, Globe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const WEBHOOK_URL = "https://ionlemhsdfuymbonojwe.supabase.co/functions/v1/receive-external-lead";

const fullExamplePayload = `{
  "contact_name": "João Silva",
  "phone_number": "+5511999887766",
  "organization_id": "Empresa XYZ",
  "stage_name": "Reunião Agendada",
  "origin": "Portal",
  "origem_especifica": "CRM Externo",
  "segmento": "Tecnologia",
  "modelo_vendas": "Inside Sales",
  "faturamento": "De 101 mil à 200 mil",
  "produto": "Assessoria",
  "cidade": "São Paulo",
  "estado": "SP",
  "socio": "CEO / Diretor Executivo",
  "urgencia": "Imediatamente",
  "faz_anuncio": "Sim",
  "responsavel_compra": "Diretor de Marketing",
  "valor_lead": 150,
  "data_compra": "2026-03-09",
  "hora_compra": "14:30",
  "data_agendamento": "2026-03-10",
  "data_reuniao": "2026-03-12",
  "data_venda": null,
  "data_recomendacao": null,
  "data_indicacao": null,
  "sdr": "Ana Costa",
  "bdr": "Carlos Lima",
  "closer": "Pedro Santos",
  "indicador": "",
  "canal_origem_recomendacao": "",
  "origem_evento": "",
  "valor_venda": null,
  "recomendacoes": 0,
  "event": "automation_webhook",
  "conversation_id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "stage_id": "f1e2d3c4-b5a6-7890-fedc-ba0987654321",
  "assigned_to": "98765432-abcd-efgh-ijkl-mnopqrstuvwx",
  "timestamp": "2026-03-09T14:30:00Z",
  "variables": {
    "utm_source": "google",
    "campanha": "black-friday"
  }
}`;

const minimalPayload = `{
  "contact_name": "Maria Santos",
  "phone_number": "+5521988776655",
  "stage_name": "Reunião Agendada",
  "organization_id": "Tech Corp"
}`;

const curlExample = `curl -X POST \\
  ${WEBHOOK_URL} \\
  -H "Content-Type: application/json" \\
  -d '${minimalPayload}'`;

const CopyButton = ({ text, label }: { text: string; label?: string }) => {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast({ title: "Copiado!", description: label || "Texto copiado para a área de transferência." });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Button variant="ghost" size="icon" onClick={handleCopy} className="h-7 w-7">
      {copied ? <CheckCircle className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
    </Button>
  );
};

const CodeBlock = ({ code, label }: { code: string; label?: string }) => (
  <div className="relative">
    <div className="absolute top-2 right-2">
      <CopyButton text={code} label={label} />
    </div>
    <pre className="bg-muted rounded-lg p-4 overflow-x-auto text-sm font-mono whitespace-pre-wrap break-all">
      {code}
    </pre>
  </div>
);

interface FieldDef {
  name: string;
  type: string;
  required: string;
  desc: string;
  category: string;
}

const fields: FieldDef[] = [
  // Identificação (obrigatórios)
  { name: "contact_name", type: "string", required: "Sim*", desc: "Nome do contato (alias: nome)", category: "Identificação" },
  { name: "phone_number", type: "string", required: "Sim*", desc: "Telefone com código do país (ex: +5511999999999) (alias: telefone)", category: "Identificação" },
  { name: "organization_id", type: "string", required: "Não", desc: "Nome da empresa (alias: empresa)", category: "Identificação" },
  // Classificação
  { name: "stage_name", type: "string", required: "Não", desc: "Status do lead (ex: Reunião Agendada, Tentativa de Contato). Padrão: Tentativa de Contato", category: "Classificação" },
  { name: "origin", type: "string", required: "Não", desc: "Origem do lead (ex: Portal, Outbound, Broker). Padrão: Portal", category: "Classificação" },
  { name: "origem_especifica", type: "string", required: "Não", desc: "Detalhe da origem (ex: CRM Externo, WhatsApp). Padrão: CRM Externo", category: "Classificação" },
  { name: "segmento", type: "string", required: "Não", desc: "Segmento de atuação da empresa", category: "Classificação" },
  { name: "produto", type: "string", required: "Não", desc: "Produto de interesse (Assessoria ou Estruturação Estratégica)", category: "Classificação" },
  // Perfil da empresa
  { name: "modelo_vendas", type: "string", required: "Não", desc: "Modelo de vendas (Inside Sales, PDV, PDV + Inside, Ecommerce + PDV)", category: "Perfil da empresa" },
  { name: "faturamento", type: "string", required: "Não", desc: "Faixa de faturamento (ex: Até 50 mil, De 101 mil à 200 mil)", category: "Perfil da empresa" },
  { name: "cidade", type: "string", required: "Não", desc: "Cidade da empresa", category: "Perfil da empresa" },
  { name: "estado", type: "string", required: "Não", desc: "Estado/UF da empresa", category: "Perfil da empresa" },
  { name: "faz_anuncio", type: "string", required: "Não", desc: "Se a empresa faz anúncios (Sim/Não)", category: "Perfil da empresa" },
  // Contato
  { name: "socio", type: "string", required: "Não", desc: "Cargo do contato (Sócio, CEO, Diretor, Gerente, etc.)", category: "Contato" },
  { name: "urgencia", type: "string", required: "Não", desc: "Urgência (Imediatamente, Em até três meses, Ainda não sei)", category: "Contato" },
  { name: "responsavel_compra", type: "string", required: "Não", desc: "Responsável pela decisão de compra", category: "Contato" },
  // Atribuição comercial
  { name: "sdr", type: "string", required: "Não", desc: "Nome do SDR responsável", category: "Atribuição comercial" },
  { name: "bdr", type: "string", required: "Não", desc: "Nome do BDR responsável", category: "Atribuição comercial" },
  { name: "closer", type: "string", required: "Não", desc: "Nome do Closer responsável", category: "Atribuição comercial" },
  { name: "indicador", type: "string", required: "Não", desc: "Nome de quem indicou/recomendou o lead", category: "Atribuição comercial" },
  { name: "canal_origem_recomendacao", type: "string", required: "Não", desc: "Canal da recomendação (ex: WhatsApp, LinkedIn)", category: "Atribuição comercial" },
  { name: "origem_evento", type: "string", required: "Não", desc: "Evento de origem (se veio de um evento)", category: "Atribuição comercial" },
  // Valores
  { name: "valor_lead", type: "number", required: "Não", desc: "Valor atribuído ao lead", category: "Valores" },
  { name: "valor_venda", type: "number", required: "Não", desc: "Valor da venda (quando convertido)", category: "Valores" },
  { name: "recomendacoes", type: "number", required: "Não", desc: "Quantidade de recomendações geradas", category: "Valores" },
  // Datas
  { name: "data_compra", type: "string", required: "Não", desc: "Data de compra/entrada do lead (YYYY-MM-DD)", category: "Datas" },
  { name: "hora_compra", type: "string", required: "Não", desc: "Hora de compra/entrada (HH:MM)", category: "Datas" },
  { name: "data_agendamento", type: "string", required: "Não", desc: "Data do agendamento da reunião (YYYY-MM-DD)", category: "Datas" },
  { name: "data_reuniao", type: "string", required: "Não", desc: "Data da reunião realizada (YYYY-MM-DD)", category: "Datas" },
  { name: "data_venda", type: "string", required: "Não", desc: "Data da venda (YYYY-MM-DD)", category: "Datas" },
  { name: "data_recomendacao", type: "string", required: "Não", desc: "Data da recomendação (YYYY-MM-DD)", category: "Datas" },
  { name: "data_indicacao", type: "string", required: "Não", desc: "Data da indicação (YYYY-MM-DD)", category: "Datas" },
  // Metadados CRM
  { name: "event", type: "string", required: "Não", desc: "Tipo do evento no CRM (ex: automation_webhook)", category: "Metadados CRM" },
  { name: "conversation_id", type: "string", required: "Não", desc: "ID da conversa no CRM (armazenado no log)", category: "Metadados CRM" },
  { name: "stage_id", type: "string", required: "Não", desc: "ID do estágio no CRM (armazenado no log)", category: "Metadados CRM" },
  { name: "assigned_to", type: "string", required: "Não", desc: "ID do responsável no CRM (armazenado no log)", category: "Metadados CRM" },
  { name: "timestamp", type: "string", required: "Não", desc: "Data/hora no formato ISO 8601", category: "Metadados CRM" },
  { name: "variables", type: "object", required: "Não", desc: "Variáveis adicionais do CRM (UTMs, campanhas, etc.)", category: "Metadados CRM" },
];

const mapping = [
  { from: "contact_name", to: "nome", fallback: "—" },
  { from: "phone_number", to: "telefone", fallback: "—" },
  { from: "organization_id", to: "empresa", fallback: '""' },
  { from: "stage_name", to: "status", fallback: '"Tentativa de Contato"' },
  { from: "origin", to: "origin", fallback: '"Portal"' },
  { from: "origem_especifica", to: "origem_especifica", fallback: '"CRM Externo"' },
  { from: "—", to: "origem_externa", fallback: "true (automático)" },
  { from: "segmento", to: "segmento", fallback: "null" },
  { from: "modelo_vendas", to: "modelo_vendas", fallback: "null" },
  { from: "faturamento", to: "faturamento", fallback: "null" },
  { from: "produto", to: "produto", fallback: "null" },
  { from: "cidade", to: "cidade", fallback: "null" },
  { from: "estado", to: "estado", fallback: "null" },
  { from: "sdr", to: "sdr", fallback: "null" },
  { from: "bdr", to: "bdr", fallback: "null" },
  { from: "closer", to: "closer", fallback: "null" },
  { from: "valor_lead", to: "valor_lead", fallback: "null" },
  { from: "valor_venda", to: "valor_venda", fallback: "null" },
];

const responses = [
  { status: "201", label: "Lead criado", color: "bg-green-500", body: '{ "message": "Lead criado com sucesso", "lead_id": "uuid", "duplicate": false }' },
  { status: "200", label: "Duplicado", color: "bg-yellow-500", body: '{ "message": "Lead já existe", "lead_id": "uuid", "duplicate": true }' },
  { status: "400", label: "Erro validação", color: "bg-red-500", body: '{ "error": "contact_name ou phone_number é obrigatório" }' },
  { status: "500", label: "Erro interno", color: "bg-red-700", body: '{ "error": "mensagem do erro" }' },
];

// Group fields by category
const groupedFields = fields.reduce((acc, field) => {
  if (!acc[field.category]) acc[field.category] = [];
  acc[field.category].push(field);
  return acc;
}, {} as Record<string, FieldDef[]>);

const WebhookDocs = () => {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">API Documentation</p>
        <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1]">Webhook de Entrada</h1>
        <p className="text-sm text-muted-foreground/60 mt-1">Documentação completa da API para receber leads de CRMs externos</p>
      </div>

      {/* Endpoint */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Endpoint
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-2">
            <Badge className="bg-green-600 text-white">POST</Badge>
            <code className="text-sm bg-muted px-2 py-1 rounded flex-1 break-all">{WEBHOOK_URL}</code>
            <CopyButton text={WEBHOOK_URL} label="URL copiada" />
          </div>
          <div className="flex gap-4 text-sm text-muted-foreground">
            <span><strong>Content-Type:</strong> application/json</span>
            <span><strong>Autenticação:</strong> Nenhuma</span>
          </div>
        </CardContent>
      </Card>

      {/* Campos do Payload - agrupados por categoria */}
      <Card>
        <CardHeader>
          <CardTitle>Campos do Payload</CardTitle>
          <CardDescription>* Pelo menos um entre contact_name ou phone_number é obrigatório. Total: {fields.length} campos aceitos.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {Object.entries(groupedFields).map(([category, categoryFields]) => (
            <div key={category}>
              <h3 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-primary" />
                {category}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 pr-4 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Campo</th>
                      <th className="text-left py-2 pr-4 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Tipo</th>
                      <th className="text-left py-2 pr-4 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Obrigatório</th>
                      <th className="text-left py-2 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Descrição</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryFields.map((f) => (
                      <tr key={f.name} className="border-b border-border/30 last:border-0">
                        <td className="py-2 pr-4"><code className="text-xs bg-muted px-1.5 py-0.5 rounded">{f.name}</code></td>
                        <td className="py-2 pr-4 text-muted-foreground">{f.type}</td>
                        <td className="py-2 pr-4 font-medium">{f.required}</td>
                        <td className="py-2 text-muted-foreground">{f.desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Payload Completo */}
      <Card>
        <CardHeader>
          <CardTitle>Payload Completo (todos os campos)</CardTitle>
          <CardDescription>Exemplo com todos os campos aceitos pela API</CardDescription>
        </CardHeader>
        <CardContent>
          <CodeBlock code={fullExamplePayload} label="Payload completo copiado" />
        </CardContent>
      </Card>

      {/* Payload Mínimo */}
      <Card>
        <CardHeader>
          <CardTitle>Payload Mínimo</CardTitle>
          <CardDescription>Apenas os campos essenciais</CardDescription>
        </CardHeader>
        <CardContent>
          <CodeBlock code={minimalPayload} label="Payload mínimo copiado" />
        </CardContent>
      </Card>

      {/* Respostas */}
      <Card>
        <CardHeader>
          <CardTitle>Respostas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {responses.map((r) => (
            <div key={r.status} className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge className={`${r.color} text-white`}>{r.status}</Badge>
                <span className="text-sm font-medium">{r.label}</span>
              </div>
              <pre className="bg-muted rounded-lg p-3 text-xs font-mono overflow-x-auto">{r.body}</pre>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Mapeamento */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowLeftRight className="h-5 w-5" />
            Mapeamento de Campos
          </CardTitle>
          <CardDescription>Como os campos do payload são mapeados para o RedMind</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 pr-4 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Campo do Payload</th>
                  <th className="text-left py-2 pr-4 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Campo no RedMind</th>
                  <th className="text-left py-2 font-medium text-[11px] uppercase tracking-[0.05em] text-muted-foreground">Valor Padrão</th>
                </tr>
              </thead>
              <tbody>
                {mapping.map((m, i) => (
                  <tr key={i} className="border-b border-border/30 last:border-0">
                    <td className="py-2 pr-4"><code className="text-xs bg-muted px-1.5 py-0.5 rounded">{m.from}</code></td>
                    <td className="py-2 pr-4"><code className="text-xs bg-muted px-1.5 py-0.5 rounded">{m.to}</code></td>
                    <td className="py-2 text-muted-foreground">{m.fallback}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Anti-Loop */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Anti-Loop
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <p>
            Leads criados por este webhook recebem a flag <code className="bg-muted px-1.5 py-0.5 rounded">origem_externa = true</code>.
            O sistema verifica essa flag antes de disparar webhooks de saída:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="flex items-start gap-2 p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">origem_externa = true</p>
                <p className="text-muted-foreground text-xs">Webhook de saída NÃO é disparado</p>
              </div>
            </div>
            <div className="flex items-start gap-2 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20">
              <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5 shrink-0" />
              <div>
                <p className="font-medium">origem_externa = false</p>
                <p className="text-muted-foreground text-xs">Webhook de saída é disparado normalmente</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Deduplicação */}
      <Card>
        <CardHeader>
          <CardTitle>Deduplicação</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Antes de criar um novo lead, o endpoint verifica se já existe um lead com o mesmo <code className="bg-muted px-1.5 py-0.5 rounded">telefone</code>.
          Se existir, retorna o ID do lead existente com <code className="bg-muted px-1.5 py-0.5 rounded">duplicate: true</code> sem criar duplicata.
        </CardContent>
      </Card>

      {/* Exemplo cURL */}
      <Card>
        <CardHeader>
          <CardTitle>Exemplo com cURL</CardTitle>
        </CardHeader>
        <CardContent>
          <CodeBlock code={curlExample} label="cURL copiado" />
        </CardContent>
      </Card>
    </div>
  );
};

export default WebhookDocs;