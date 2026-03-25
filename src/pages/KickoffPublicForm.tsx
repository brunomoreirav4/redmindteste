import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, CheckCircle, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useCreateKickoffAnswer } from "@/hooks/useClients";
import { z } from "zod";

const kickoffSchema = z.object({
  empresa_nome: z.string().trim().min(1, "Nome da empresa é obrigatório").max(200),
  segmento: z.string().trim().min(1, "Segmento é obrigatório").max(200),
  site_url: z.string().trim().url("URL inválida").or(z.literal("")),
  principal_objetivo: z.string().trim().min(10, "Descreva seus objetivos (mínimo 10 caracteres)").max(1000),
  publico_alvo: z.string().trim().min(10, "Descreva seu público-alvo (mínimo 10 caracteres)").max(1000),
  diferenciais_competitivos: z.string().trim().min(10, "Descreva seus diferenciais (mínimo 10 caracteres)").max(1000),
  produtos_servicos: z.string().trim().min(10, "Descreva seus produtos/serviços (mínimo 10 caracteres)").max(1000),
  principais_concorrentes: z.string().trim().max(500),
  canais_atuais: z.string().trim().max(500),
  orcamento_marketing: z.string().trim().max(200),
  resultados_esperados: z.string().trim().min(10, "Descreva os resultados esperados (mínimo 10 caracteres)").max(1000),
  prazo_resultados: z.string().trim().max(200),
  desafios_atuais: z.string().trim().max(1000),
  expectativas_parceria: z.string().trim().min(10, "Descreva suas expectativas (mínimo 10 caracteres)").max(1000),
  contato_nome: z.string().trim().min(1, "Nome do contato é obrigatório").max(200),
  contato_cargo: z.string().trim().min(1, "Cargo é obrigatório").max(200),
  contato_email: z.string().trim().email("E-mail inválido").max(255),
  contato_telefone: z.string().trim().min(1, "Telefone é obrigatório").max(50),
});

type KickoffFormData = z.infer<typeof kickoffSchema>;

export default function KickoffPublicForm() {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const [clientName, setClientName] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState<KickoffFormData>({
    empresa_nome: "",
    segmento: "",
    site_url: "",
    principal_objetivo: "",
    publico_alvo: "",
    diferenciais_competitivos: "",
    produtos_servicos: "",
    principais_concorrentes: "",
    canais_atuais: "",
    orcamento_marketing: "",
    resultados_esperados: "",
    prazo_resultados: "",
    desafios_atuais: "",
    expectativas_parceria: "",
    contato_nome: "",
    contato_cargo: "",
    contato_email: "",
    contato_telefone: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const createKickoffMutation = useCreateKickoffAnswer();

  useEffect(() => {
    const fetchClientData = async () => {
      if (!clientId) {
        toast.error("ID do cliente não encontrado");
        setLoading(false);
        return;
      }

      const { data, error } = await (supabase as any)
        .from("clients")
        .select("name")
        .eq("id", clientId)
        .single();

      if (error || !data) {
        toast.error("Cliente não encontrado");
        setLoading(false);
        return;
      }

      setClientName(data.name);
      setLoading(false);
    };

    fetchClientData();
  }, [clientId]);

  const handleInputChange = (field: keyof KickoffFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    try {
      kickoffSchema.parse(formData);
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            newErrors[err.path[0] as string] = err.message;
          }
        });
        setErrors(newErrors);
        toast.error("Por favor, corrija os erros no formulário");
        return;
      }
    }

    if (!clientId) {
      toast.error("ID do cliente não encontrado");
      return;
    }

    try {
      await createKickoffMutation.mutateAsync({
        client_id: clientId,
        submission_date: new Date().toISOString(),
        answers: formData,
      });

      setSubmitted(true);
      toast.success("Formulário enviado com sucesso!");
    } catch (error) {
      console.error("Erro ao enviar formulário:", error);
      toast.error("Erro ao enviar formulário. Tente novamente.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <CardTitle className="text-2xl">Formulário Enviado!</CardTitle>
            <CardDescription>
              Obrigado por preencher o formulário de kickoff. Nossa equipe entrará em contato em breve.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted py-12 px-4">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader className="space-y-1 pb-6 border-b">
            <CardTitle className="text-3xl font-bold text-center">
              Formulário de Kickoff
            </CardTitle>
            <CardDescription className="text-center text-base">
              Cliente: <span className="font-semibold text-foreground">{clientName}</span>
            </CardDescription>
            <p className="text-sm text-muted-foreground text-center pt-2">
              Por favor, preencha as informações abaixo para iniciarmos nossa parceria estratégica.
            </p>
          </CardHeader>

          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="space-y-8">
              {/* Seção 1: Informações da Empresa */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-primary border-b pb-2">
                  1. Informações da Empresa
                </h3>
                
                <div>
                  <Label htmlFor="empresa_nome">Nome da Empresa *</Label>
                  <Input
                    id="empresa_nome"
                    value={formData.empresa_nome}
                    onChange={(e) => handleInputChange("empresa_nome", e.target.value)}
                    placeholder="Nome completo da empresa"
                    className={errors.empresa_nome ? "border-red-500" : ""}
                  />
                  {errors.empresa_nome && (
                    <p className="text-sm text-red-500 mt-1">{errors.empresa_nome}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="segmento">Segmento de Atuação *</Label>
                  <Input
                    id="segmento"
                    value={formData.segmento}
                    onChange={(e) => handleInputChange("segmento", e.target.value)}
                    placeholder="Ex: E-commerce, Educação, SaaS..."
                    className={errors.segmento ? "border-red-500" : ""}
                  />
                  {errors.segmento && (
                    <p className="text-sm text-red-500 mt-1">{errors.segmento}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="site_url">Site / URL</Label>
                  <Input
                    id="site_url"
                    type="url"
                    value={formData.site_url}
                    onChange={(e) => handleInputChange("site_url", e.target.value)}
                    placeholder="https://www.suaempresa.com.br"
                    className={errors.site_url ? "border-red-500" : ""}
                  />
                  {errors.site_url && (
                    <p className="text-sm text-red-500 mt-1">{errors.site_url}</p>
                  )}
                </div>
              </div>

              {/* Seção 2: Objetivos e Estratégia */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-primary border-b pb-2">
                  2. Objetivos e Estratégia
                </h3>

                <div>
                  <Label htmlFor="principal_objetivo">
                    Principal Objetivo com o Marketing Digital *
                  </Label>
                  <Textarea
                    id="principal_objetivo"
                    value={formData.principal_objetivo}
                    onChange={(e) => handleInputChange("principal_objetivo", e.target.value)}
                    placeholder="Ex: Aumentar vendas, gerar leads qualificados, fortalecer branding..."
                    rows={4}
                    className={errors.principal_objetivo ? "border-red-500" : ""}
                  />
                  {errors.principal_objetivo && (
                    <p className="text-sm text-red-500 mt-1">{errors.principal_objetivo}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="resultados_esperados">
                    Resultados Esperados nos Próximos 6-12 Meses *
                  </Label>
                  <Textarea
                    id="resultados_esperados"
                    value={formData.resultados_esperados}
                    onChange={(e) => handleInputChange("resultados_esperados", e.target.value)}
                    placeholder="Seja específico: metas de faturamento, número de leads, reconhecimento de marca..."
                    rows={4}
                    className={errors.resultados_esperados ? "border-red-500" : ""}
                  />
                  {errors.resultados_esperados && (
                    <p className="text-sm text-red-500 mt-1">{errors.resultados_esperados}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="prazo_resultados">
                    Prazo Esperado para Ver Resultados
                  </Label>
                  <Input
                    id="prazo_resultados"
                    value={formData.prazo_resultados}
                    onChange={(e) => handleInputChange("prazo_resultados", e.target.value)}
                    placeholder="Ex: 3 meses, 6 meses..."
                  />
                </div>
              </div>

              {/* Seção 3: Mercado e Público */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-primary border-b pb-2">
                  3. Mercado e Público-Alvo
                </h3>

                <div>
                  <Label htmlFor="publico_alvo">
                    Descrição do Público-Alvo *
                  </Label>
                  <Textarea
                    id="publico_alvo"
                    value={formData.publico_alvo}
                    onChange={(e) => handleInputChange("publico_alvo", e.target.value)}
                    placeholder="Idade, localização, interesses, comportamento de compra, dores e desejos..."
                    rows={4}
                    className={errors.publico_alvo ? "border-red-500" : ""}
                  />
                  {errors.publico_alvo && (
                    <p className="text-sm text-red-500 mt-1">{errors.publico_alvo}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="produtos_servicos">
                    Produtos ou Serviços Oferecidos *
                  </Label>
                  <Textarea
                    id="produtos_servicos"
                    value={formData.produtos_servicos}
                    onChange={(e) => handleInputChange("produtos_servicos", e.target.value)}
                    placeholder="Descreva seus principais produtos/serviços e suas características..."
                    rows={4}
                    className={errors.produtos_servicos ? "border-red-500" : ""}
                  />
                  {errors.produtos_servicos && (
                    <p className="text-sm text-red-500 mt-1">{errors.produtos_servicos}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="diferenciais_competitivos">
                    Diferenciais Competitivos *
                  </Label>
                  <Textarea
                    id="diferenciais_competitivos"
                    value={formData.diferenciais_competitivos}
                    onChange={(e) => handleInputChange("diferenciais_competitivos", e.target.value)}
                    placeholder="O que torna sua empresa única no mercado?"
                    rows={4}
                    className={errors.diferenciais_competitivos ? "border-red-500" : ""}
                  />
                  {errors.diferenciais_competitivos && (
                    <p className="text-sm text-red-500 mt-1">{errors.diferenciais_competitivos}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="principais_concorrentes">
                    Principais Concorrentes
                  </Label>
                  <Textarea
                    id="principais_concorrentes"
                    value={formData.principais_concorrentes}
                    onChange={(e) => handleInputChange("principais_concorrentes", e.target.value)}
                    placeholder="Liste seus principais concorrentes e o que eles fazem bem..."
                    rows={3}
                  />
                </div>
              </div>

              {/* Seção 4: Contexto Atual */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-primary border-b pb-2">
                  4. Contexto Atual de Marketing
                </h3>

                <div>
                  <Label htmlFor="canais_atuais">
                    Canais de Marketing Utilizados Atualmente
                  </Label>
                  <Textarea
                    id="canais_atuais"
                    value={formData.canais_atuais}
                    onChange={(e) => handleInputChange("canais_atuais", e.target.value)}
                    placeholder="Ex: Instagram, Google Ads, E-mail Marketing, SEO..."
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="orcamento_marketing">
                    Orçamento Mensal de Marketing
                  </Label>
                  <Input
                    id="orcamento_marketing"
                    value={formData.orcamento_marketing}
                    onChange={(e) => handleInputChange("orcamento_marketing", e.target.value)}
                    placeholder="Ex: R$ 10.000 a R$ 20.000"
                  />
                </div>

                <div>
                  <Label htmlFor="desafios_atuais">
                    Principais Desafios Atuais
                  </Label>
                  <Textarea
                    id="desafios_atuais"
                    value={formData.desafios_atuais}
                    onChange={(e) => handleInputChange("desafios_atuais", e.target.value)}
                    placeholder="Quais são os maiores obstáculos que você enfrenta no marketing?"
                    rows={4}
                  />
                </div>
              </div>

              {/* Seção 5: Expectativas da Parceria */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-primary border-b pb-2">
                  5. Expectativas da Parceria
                </h3>

                <div>
                  <Label htmlFor="expectativas_parceria">
                    O que você espera desta parceria? *
                  </Label>
                  <Textarea
                    id="expectativas_parceria"
                    value={formData.expectativas_parceria}
                    onChange={(e) => handleInputChange("expectativas_parceria", e.target.value)}
                    placeholder="Descreva suas expectativas em relação à nossa parceria..."
                    rows={4}
                    className={errors.expectativas_parceria ? "border-red-500" : ""}
                  />
                  {errors.expectativas_parceria && (
                    <p className="text-sm text-red-500 mt-1">{errors.expectativas_parceria}</p>
                  )}
                </div>
              </div>

              {/* Seção 6: Contato */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-primary border-b pb-2">
                  6. Informações de Contato
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="contato_nome">Nome Completo *</Label>
                    <Input
                      id="contato_nome"
                      value={formData.contato_nome}
                      onChange={(e) => handleInputChange("contato_nome", e.target.value)}
                      placeholder="Seu nome completo"
                      className={errors.contato_nome ? "border-red-500" : ""}
                    />
                    {errors.contato_nome && (
                      <p className="text-sm text-red-500 mt-1">{errors.contato_nome}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="contato_cargo">Cargo *</Label>
                    <Input
                      id="contato_cargo"
                      value={formData.contato_cargo}
                      onChange={(e) => handleInputChange("contato_cargo", e.target.value)}
                      placeholder="Ex: CEO, Gerente de Marketing..."
                      className={errors.contato_cargo ? "border-red-500" : ""}
                    />
                    {errors.contato_cargo && (
                      <p className="text-sm text-red-500 mt-1">{errors.contato_cargo}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="contato_email">E-mail *</Label>
                    <Input
                      id="contato_email"
                      type="email"
                      value={formData.contato_email}
                      onChange={(e) => handleInputChange("contato_email", e.target.value)}
                      placeholder="seu@email.com"
                      className={errors.contato_email ? "border-red-500" : ""}
                    />
                    {errors.contato_email && (
                      <p className="text-sm text-red-500 mt-1">{errors.contato_email}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="contato_telefone">Telefone *</Label>
                    <Input
                      id="contato_telefone"
                      value={formData.contato_telefone}
                      onChange={(e) => handleInputChange("contato_telefone", e.target.value)}
                      placeholder="(00) 00000-0000"
                      className={errors.contato_telefone ? "border-red-500" : ""}
                    />
                    {errors.contato_telefone && (
                      <p className="text-sm text-red-500 mt-1">{errors.contato_telefone}</p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t">
                <Button
                  type="submit"
                  size="lg"
                  disabled={createKickoffMutation.isPending}
                  className="gap-2"
                >
                  {createKickoffMutation.isPending ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" />
                      Enviando...
                    </>
                  ) : (
                    <>
                      <Send className="h-5 w-5" />
                      Enviar Formulário
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
