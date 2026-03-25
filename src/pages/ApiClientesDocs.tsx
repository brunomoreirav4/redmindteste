import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Copy, Check, Shield, Globe, Filter, List, Search } from "lucide-react";
import { toast } from "sonner";

const BASE_URL = `https://${import.meta.env.VITE_SUPABASE_PROJECT_ID}.supabase.co/functions/v1/list-clients`;

const ApiClientesDocs = () => {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast.success("Copiado!");
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const endpoints = [
    {
      title: "Listar todos os clientes",
      method: "GET",
      url: BASE_URL,
      description: "Retorna todos os clientes com os campos padrão.",
      curl: `curl "${BASE_URL}" \\
  -H "x-api-key: SUA_API_KEY"`,
      response: `{
  "clients": [
    {
      "id": "uuid",
      "name": "Nome do Cliente",
      "type": "Saber",
      "status": "Ativo",
      "fee_value": 5000,
      "escopo_value": 3000,
      "manager": "Nome Gestor",
      "coordenador_name": "Nome Coordenador",
      "traffic_manager_name": "Nome Gestor Tráfego",
      ...
    }
  ],
  "total": 42
}`,
    },
    {
      title: "Filtrar por status",
      method: "GET",
      url: `${BASE_URL}?status=Ativo`,
      description: "Filtra clientes por status (Ativo, Inativo, Pausado, etc).",
      curl: `curl "${BASE_URL}?status=Ativo" \\
  -H "x-api-key: SUA_API_KEY"`,
      response: `{
  "clients": [ ... ],
  "total": 30
}`,
    },
    {
      title: "Buscar cliente específico",
      method: "GET",
      url: `${BASE_URL}?client_id=UUID`,
      description: "Retorna um único cliente pelo ID.",
      curl: `curl "${BASE_URL}?client_id=SEU_CLIENT_ID" \\
  -H "x-api-key: SUA_API_KEY"`,
      response: `{
  "clients": [
    {
      "id": "uuid",
      "name": "Nome do Cliente",
      ...
    }
  ],
  "total": 1
}`,
    },
    {
      title: "Selecionar campos específicos",
      method: "GET",
      url: `${BASE_URL}?fields=id,name,status,fee_value`,
      description: "Retorna apenas os campos especificados (separados por vírgula).",
      curl: `curl "${BASE_URL}?fields=id,name,status,fee_value" \\
  -H "x-api-key: SUA_API_KEY"`,
      response: `{
  "clients": [
    {
      "id": "uuid",
      "name": "Nome",
      "status": "Ativo",
      "fee_value": 5000
    }
  ],
  "total": 42
}`,
    },
  ];

  const allFields = [
    { name: "id", type: "uuid", desc: "ID único do cliente" },
    { name: "name", type: "string", desc: "Nome do cliente" },
    { name: "type", type: "string", desc: "Tipo (Saber, Ter, Executar, Potencializar)" },
    { name: "status", type: "string", desc: "Status (Ativo, Inativo, Pausado)" },
    { name: "logo_url", type: "string", desc: "URL do logo" },
    { name: "fee_value", type: "number", desc: "Valor do fee mensal" },
    { name: "escopo_value", type: "number", desc: "Valor do escopo" },
    { name: "manager", type: "string", desc: "Nome do gestor" },
    { name: "squad_id", type: "uuid", desc: "ID do squad" },
    { name: "client_start_date", type: "date", desc: "Data de início do contrato" },
    { name: "client_end_date", type: "date", desc: "Data de fim do contrato" },
    { name: "stakeholder_name", type: "string", desc: "Nome do stakeholder" },
    { name: "stakeholder_phone", type: "string", desc: "Telefone do stakeholder" },
    { name: "cnpj", type: "string", desc: "CNPJ da empresa" },
    { name: "coordenador_name", type: "string", desc: "Nome do coordenador" },
    { name: "traffic_manager_name", type: "string", desc: "Nome do gestor de tráfego" },
    { name: "design_name", type: "string", desc: "Nome do designer" },
    { name: "social_media_name", type: "string", desc: "Nome do social media" },
    { name: "investimento_meta_ads", type: "number", desc: "Investimento Meta Ads" },
    { name: "investimento_google_ads", type: "number", desc: "Investimento Google Ads" },
    { name: "metas", type: "string", desc: "Metas do cliente" },
    { name: "vende", type: "string", desc: "O que o cliente vende" },
    { name: "diferenciais", type: "string", desc: "Diferenciais" },
    { name: "publico_alvo", type: "string", desc: "Público alvo" },
    { name: "icp", type: "string", desc: "ICP" },
    { name: "persona", type: "string", desc: "Persona" },
  ];

  return (
    <div className="min-h-screen bg-background p-6 md:p-10 max-w-5xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">API de Clientes</h1>
        <p className="text-muted-foreground text-lg">
          Documentação para integração externa com a base de clientes do RedMind.
        </p>
      </div>

      {/* Auth Section */}
      <Card className="mb-8 border-amber-500/30 bg-amber-500/5">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Shield className="h-5 w-5 text-amber-500" />
            Autenticação
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Todas as requisições devem incluir o header <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">x-api-key</code> com sua chave de API.
          </p>
          <div className="bg-muted/50 rounded-lg p-4 font-mono text-sm">
            <span className="text-muted-foreground">Header:</span>{" "}
            <span className="text-primary">x-api-key: SUA_API_KEY</span>
          </div>
          <p className="text-xs text-muted-foreground">
            Sem a chave ou com chave inválida, a API retorna <Badge variant="destructive" className="text-xs">401 Unauthorized</Badge>
          </p>
        </CardContent>
      </Card>

      {/* Base URL */}
      <Card className="mb-8">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Globe className="h-5 w-5 text-primary" />
            Base URL
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-4">
            <code className="font-mono text-sm text-foreground flex-1 break-all">{BASE_URL}</code>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              onClick={() => copyToClipboard(BASE_URL, -1)}
            >
              {copiedIndex === -1 ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Query Params */}
      <Card className="mb-8">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="h-5 w-5 text-primary" />
            Parâmetros de Query
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Parâmetro</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Tipo</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Descrição</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono text-xs">status</td>
                  <td className="py-2 px-3"><Badge variant="outline" className="text-xs">opcional</Badge></td>
                  <td className="py-2 px-3 text-muted-foreground">Filtrar por status (Ativo, Inativo, Pausado)</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono text-xs">client_id</td>
                  <td className="py-2 px-3"><Badge variant="outline" className="text-xs">opcional</Badge></td>
                  <td className="py-2 px-3 text-muted-foreground">UUID de um cliente específico</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3 font-mono text-xs">fields</td>
                  <td className="py-2 px-3"><Badge variant="outline" className="text-xs">opcional</Badge></td>
                  <td className="py-2 px-3 text-muted-foreground">Campos a retornar, separados por vírgula (ex: id,name,status)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Endpoints */}
      <div className="space-y-6 mb-8">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Search className="h-5 w-5 text-primary" />
          Exemplos de Uso
        </h2>
        {endpoints.map((ep, idx) => (
          <Card key={idx}>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-3">
                <Badge className="bg-green-600 hover:bg-green-600 text-white text-xs">{ep.method}</Badge>
                <CardTitle className="text-base">{ep.title}</CardTitle>
              </div>
              <p className="text-sm text-muted-foreground mt-1">{ep.description}</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">cURL</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => copyToClipboard(ep.curl, idx)}
                  >
                    {copiedIndex === idx ? <Check className="h-3 w-3 mr-1 text-green-500" /> : <Copy className="h-3 w-3 mr-1" />}
                    Copiar
                  </Button>
                </div>
                <pre className="bg-muted/50 rounded-lg p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap text-foreground">
                  {ep.curl}
                </pre>
              </div>
              <div>
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Resposta</span>
                <pre className="bg-muted/50 rounded-lg p-4 text-xs font-mono overflow-x-auto whitespace-pre-wrap text-foreground mt-2">
                  {ep.response}
                </pre>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Available Fields */}
      <Card className="mb-8">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <List className="h-5 w-5 text-primary" />
            Campos Disponíveis
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Use o parâmetro <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">fields</code> para selecionar apenas os campos desejados.
          </p>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Campo</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Tipo</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Descrição</th>
                </tr>
              </thead>
              <tbody>
                {allFields.map((field, i) => (
                  <tr key={i} className="border-b border-border/50">
                    <td className="py-2 px-3 font-mono text-xs">{field.name}</td>
                    <td className="py-2 px-3">
                      <Badge variant="secondary" className="text-xs">{field.type}</Badge>
                    </td>
                    <td className="py-2 px-3 text-muted-foreground">{field.desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            💡 Você pode solicitar <strong>qualquer campo</strong> da tabela de clientes no parâmetro <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">fields</code>, mesmo campos não listados aqui.
          </p>
        </CardContent>
      </Card>

      {/* Error Codes */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Códigos de Erro</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Código</th>
                  <th className="text-left py-2 px-3 text-muted-foreground font-medium">Descrição</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3"><Badge variant="destructive" className="text-xs">401</Badge></td>
                  <td className="py-2 px-3 text-muted-foreground">API key ausente ou inválida</td>
                </tr>
                <tr className="border-b border-border/50">
                  <td className="py-2 px-3"><Badge variant="destructive" className="text-xs">500</Badge></td>
                  <td className="py-2 px-3 text-muted-foreground">Erro interno do servidor</td>
                </tr>
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ApiClientesDocs;
