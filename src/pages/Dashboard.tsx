import { useMemo, useCallback } from "react";
import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, Building2, Lightbulb, LogOut, UserCheck, Calendar, DollarSign, TrendingUp, Loader2, GraduationCap, ArrowUpRight } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useClients } from "@/hooks/useClients";
import { useFeatures } from "@/hooks/useFeatures";
import { useSocialMediaPosts } from "@/hooks/useSocialMediaPosts";
import { Link } from "react-router-dom";

const StatCard = React.memo(({ stat, index }: { stat: { title: string; value: string | number; subtitle: string; icon: React.ElementType; iconColor: string; accentColor: string }; index: number }) => (
  <Card 
    className="bento-card border-0 bg-secondary/40 dark:bg-secondary/30 relative overflow-hidden"
    style={{ 
      opacity: 0,
      animation: `premium-fade-up 0.6s cubic-bezier(0.23, 1, 0.32, 1) ${(index * 0.08) + 0.3}s forwards`
    }}
  >
    <div className={`absolute top-0 left-0 right-0 h-[2px] ${stat.accentColor} opacity-30 rounded-t-2xl`} />
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3 pt-5">
      <CardTitle className="text-[11px] font-semibold text-muted-foreground/60 uppercase tracking-widest">
        {stat.title}
      </CardTitle>
      <stat.icon className={`h-4 w-4 ${stat.iconColor} opacity-60`} />
    </CardHeader>
    <CardContent className="pb-5">
      <div className="text-[2.2rem] font-extrabold tracking-[-0.04em] text-foreground leading-none">
        {stat.value}
      </div>
      <p className="text-[11px] text-muted-foreground/50 mt-2 font-medium">
        {stat.subtitle}
      </p>
    </CardContent>
  </Card>
));
StatCard.displayName = "StatCard";

const ShortcutCard = React.memo(({ shortcut, index }: { shortcut: { title: string; description: string; icon: React.ElementType; href: string; iconColor: string; iconBg: string }; index: number }) => (
  <Link 
    to={shortcut.href}
    className="group"
    style={{ 
      opacity: 0,
      animation: `premium-fade-up 0.6s cubic-bezier(0.23, 1, 0.32, 1) ${index * 0.08}s forwards`
    }}
  >
    <Card className="h-full bento-card border-0 bg-secondary/40 dark:bg-secondary/30 cursor-pointer overflow-hidden relative">
      <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-60 transition-all duration-500 ease-out transform translate-x-1 -translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0">
        <ArrowUpRight className="h-4 w-4 text-muted-foreground" />
      </div>
      <CardContent className="pt-7 pb-6 px-6 space-y-4">
        <div className={`w-11 h-11 rounded-2xl ${shortcut.iconBg} flex items-center justify-center group-hover:scale-110 transition-transform duration-500`} style={{ transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)' }}>
          <shortcut.icon className={`h-5 w-5 ${shortcut.iconColor}`} />
        </div>
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-foreground tracking-tight">
            {shortcut.title}
          </h3>
          <p className="text-xs text-muted-foreground/70 leading-relaxed">
            {shortcut.description}
          </p>
        </div>
      </CardContent>
    </Card>
  </Link>
));
ShortcutCard.displayName = "ShortcutCard";

export default function Dashboard() {
  const { user, isAdmin, signOut } = useAuth();
  const { data: profile } = useProfile();
  
  const { data: clients = [], isLoading: loadingClients } = useClients();
  const { features, loading: loadingFeatures } = useFeatures();
  const { posts, loading: loadingPosts } = useSocialMediaPosts();

  const stats = useMemo(() => {
    const activeClients = clients.filter(c => c.status === 'Ativo').length;
    const pendingPosts = posts.filter(p => 
      p.status === 'pending' || p.status === 'pending_approval'
    ).length;
    const featuresInProgress = features.filter(f => 
      f.status === 'em_desenvolvimento' || f.status === 'andamento'
    ).length;
    const totalClients = clients.length;

    return { activeClients, pendingPosts, featuresInProgress, totalClients };
  }, [clients, posts, features]);

  const isLoadingStats = loadingClients || loadingFeatures || loadingPosts;

  const shortcuts = useMemo(() => [
    {
      title: "Gestão de Clientes",
      description: "Gerenciar assessorias e escopos fechados",
      icon: Building2,
      href: "/clients",
      iconColor: "text-primary",
      iconBg: "bg-primary/10",
    },
    {
      title: "Gestão de Vendas",
      description: "Registro e controle de vendas realizadas",
      icon: DollarSign,
      href: "/sales",
      iconColor: "text-emerald-500",
      iconBg: "bg-emerald-500/10",
    },
    {
      title: "Gestão de Ideias",
      description: "CRM de ideias e melhorias",
      icon: Lightbulb,
      href: "/ideas",
      iconColor: "text-amber-500",
      iconBg: "bg-amber-500/10",
    },
    {
      title: "Cursos",
      description: "Área de membros e aprendizado",
      icon: GraduationCap,
      href: "/courses",
      iconColor: "text-indigo-500",
      iconBg: "bg-indigo-500/10",
    },
    ...(isAdmin ? [{
      title: "Gerenciar Usuários",
      description: "Controle de acesso ao sistema",
      icon: UserCheck,
      href: "/users",
      iconColor: "text-pink-500",
      iconBg: "bg-pink-500/10",
    }] : []),
  ], [isAdmin]);

  const statCards = useMemo(() => [
    {
      title: "Clientes Ativos",
      value: stats.activeClients,
      subtitle: `${stats.totalClients} clientes no total`,
      icon: Building2,
      iconColor: "text-emerald-500",
      accentColor: "bg-emerald-500",
    },
    {
      title: "Posts Pendentes",
      value: stats.pendingPosts,
      subtitle: "aguardando aprovação",
      icon: Calendar,
      iconColor: "text-amber-500",
      accentColor: "bg-amber-500",
    },
    {
      title: "Features em Andamento",
      value: stats.featuresInProgress,
      subtitle: "em desenvolvimento",
      icon: TrendingUp,
      iconColor: "text-blue-500",
      accentColor: "bg-blue-500",
    },
    {
      title: "Seu Perfil",
      value: isAdmin ? 'Admin' : 'User',
      subtitle: "nível de acesso",
      icon: Users,
      iconColor: "text-purple-500",
      accentColor: "bg-purple-500",
    },
  ], [stats, isAdmin]);

  const handleSignOut = useCallback(() => signOut(), [signOut]);

  return (
    <div className="min-h-screen bg-background">
      <header className="pb-2">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-muted-foreground/60 uppercase tracking-widest">Dashboard</p>
            <h1 className="text-[2.5rem] font-extrabold tracking-[-0.03em] leading-[1.1]">
              Bem-vindo, <span className="text-primary">{profile?.name?.split(' ')[0] || user?.email}</span>
            </h1>
            <p className="text-base text-muted-foreground/70 font-normal">
              Central de navegação e métricas operacionais
            </p>
          </div>
          <Button
            variant="outline"
            onClick={handleSignOut}
            className="self-start lg:self-center"
          >
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </header>

      <main className="py-10 space-y-12">
        <section>
          <h2 className="text-lg font-bold mb-5 tracking-tight text-foreground/90">Atalhos Rápidos</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {shortcuts.map((shortcut, index) => (
              <ShortcutCard key={shortcut.href} shortcut={shortcut} index={index} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-lg font-bold mb-5 tracking-tight text-foreground/90">Quick Stats</h2>
          {isLoadingStats ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-7 w-7 animate-spin text-primary/60" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {statCards.map((stat, index) => (
                <StatCard key={stat.title} stat={stat} index={index} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
