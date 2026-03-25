import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Users, Database, Shield, Calendar, TrendingUp } from "lucide-react";
import { useHistorico } from "@/hooks/useHistorico";

export default function Historico() {
  const { historico, loading, getHistoricoByTipo, getHistoricoStats, getHistoricoRecente } = useHistorico();
  
  const stats = getHistoricoStats();
  const historicoByTipo = getHistoricoByTipo();
  const historicoRecente = getHistoricoRecente(20);

  const statsCards = [
    {
      title: "Total de Eventos",
      value: stats.total.toString(),
      description: "Eventos registrados no sistema",
      icon: Activity,
      color: "bg-blue-500"
    },
    {
      title: "Usuários Únicos",
      value: stats.usuariosUnicos.toString(),
      description: "Usuários que acessaram o sistema",
      icon: Users,
      color: "bg-green-500"
    },
    {
      title: "Logins Realizados",
      value: stats.logins.toString(),
      description: "Autenticações no período",
      icon: Shield,
      color: "bg-purple-500"
    },
    {
      title: "Registros Criados",
      value: stats.criacoes.toString(),
      description: "Novos dados adicionados",
      icon: Database,
      color: "bg-orange-500"
    }
  ];

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'login': return <Shield className="h-4 w-4" />;
      case 'logout': return <Shield className="h-4 w-4" />;
      case 'criacao': return <Database className="h-4 w-4" />;
      case 'edicao': return <TrendingUp className="h-4 w-4" />;
      case 'exclusao': return <Database className="h-4 w-4" />;
      case 'acesso': return <Activity className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const getTipoColor = (tipo: string) => {
    switch (tipo) {
      case 'login': return 'bg-green-500';
      case 'logout': return 'bg-gray-500';
      case 'criacao': return 'bg-blue-500';
      case 'edicao': return 'bg-yellow-500';
      case 'exclusao': return 'bg-red-500';
      case 'acesso': return 'bg-purple-500';
      default: return 'bg-gray-500';
    }
  };

  const getTipoVariant = (tipo: string) => {
    switch (tipo) {
      case 'login': return 'default' as const;
      case 'logout': return 'secondary' as const;
      case 'criacao': return 'default' as const;
      case 'edicao': return 'secondary' as const;
      case 'exclusao': return 'destructive' as const;
      case 'acesso': return 'outline' as const;
      default: return 'secondary' as const;
    }
  };

  const formatarDetalhes = (detalhes: any) => {
    if (!detalhes) return null;
    
    try {
      const parsed = typeof detalhes === 'string' ? JSON.parse(detalhes) : detalhes;
      return Object.entries(parsed).map(([key, value]) => (
        <span key={key} className="text-xs">
          {key}: {String(value)}
        </span>
      ));
    } catch {
      return <span className="text-xs">{String(detalhes)}</span>;
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Administração</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Histórico da Plataforma</h1>
          <p className="text-sm text-muted-foreground/60 font-normal">
            Registro completo de atividades e eventos do sistema
          </p>
        </div>
        <Badge variant="outline" className="flex items-center gap-2 rounded-xl">
          <Activity className="h-4 w-4" />
          Acesso Administrativo
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5">
              <CardTitle className="text-[11px] font-medium text-muted-foreground/60 uppercase tracking-[0.05em]">
                {stat.title}
              </CardTitle>
              <div className={`p-2 rounded-xl ${stat.color}`}>
                <stat.icon className="h-4 w-4 text-white" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Eventos por Tipo */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Distribuição de Eventos
          </CardTitle>
          <CardDescription>
            Quantidade de eventos por categoria
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {historicoByTipo.map((tipoGroup) => (
              <div key={tipoGroup.tipo} className="p-4 border border-border rounded-lg text-center">
                <div className={`h-10 w-10 rounded-full ${getTipoColor(tipoGroup.tipo)} flex items-center justify-center mx-auto mb-2`}>
                  {getTipoIcon(tipoGroup.tipo)}
                </div>
                <div className="text-lg font-bold">{tipoGroup.count}</div>
                <div className="text-xs text-muted-foreground capitalize">
                  {tipoGroup.tipo.replace('_', ' ')}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Histórico Recente */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Eventos Recentes
          </CardTitle>
          <CardDescription>
            Últimas atividades registradas no sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {historicoRecente.map((evento) => (
              <div key={evento.id} className="flex items-center justify-between p-4 border border-border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className={`h-10 w-10 rounded-full ${getTipoColor(evento.tipo)} flex items-center justify-center`}>
                    {getTipoIcon(evento.tipo)}
                  </div>
                  <div>
                    <h4 className="font-semibold">{evento.evento}</h4>
                    <p className="text-sm text-muted-foreground">
                      {evento.usuario_nome} • {evento.tabela_afetada}
                      {evento.registro_id && ` • ID: ${evento.registro_id}`}
                    </p>
                    {evento.detalhes && (
                      <div className="text-xs text-muted-foreground mt-1 space-x-2">
                        {formatarDetalhes(evento.detalhes)}
                      </div>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <Badge variant={getTipoVariant(evento.tipo)}>
                    {evento.tipo}
                  </Badge>
                  <div className="text-xs text-muted-foreground mt-1">
                    {new Date(evento.timestamp).toLocaleString('pt-BR')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Resumo por Tabela */}
      <Card>
        <CardHeader>
          <CardTitle>Atividades por Módulo</CardTitle>
          <CardDescription>
            Eventos agrupados por área do sistema
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {(() => {
              const tabelasStats = historico.reduce((acc, evento) => {
                const tabela = evento.tabela_afetada || 'Sistema';
                if (!acc[tabela]) {
                  acc[tabela] = { total: 0, tipos: {} };
                }
                acc[tabela].total += 1;
                acc[tabela].tipos[evento.tipo] = (acc[tabela].tipos[evento.tipo] || 0) + 1;
                return acc;
              }, {} as Record<string, { total: number; tipos: Record<string, number> }>);

              return Object.entries(tabelasStats).map(([tabela, stats]) => (
                <div key={tabela} className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Database className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium capitalize">{tabela}</p>
                      <p className="text-sm text-muted-foreground">
                        {stats.total} evento{stats.total !== 1 ? 's' : ''} registrado{stats.total !== 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {Object.entries(stats.tipos).map(([tipo, count]) => (
                      <Badge key={tipo} variant="outline" className="text-xs">
                        {tipo}: {count}
                      </Badge>
                    ))}
                  </div>
                </div>
              ));
            })()}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}