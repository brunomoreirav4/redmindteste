import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Share2, Eye, BarChart3, Users, Palette } from "lucide-react";
import { useSocialMediaPosts, SocialMediaPost } from "@/hooks/useSocialMediaPosts";
import { useClients } from "@/hooks/useClients";
import { useCalendarShares } from "@/hooks/useCalendarShares";
import { SocialMediaCalendar } from "./SocialMediaCalendar";
import { EditorialLineView } from "./EditorialLineView";
import { ShareCalendarModal } from "./ShareCalendarModal";

export function SocialMediaDashboard() {
  const [activeTab, setActiveTab] = useState("calendar");
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string>("");

  const { posts, loading } = useSocialMediaPosts();
  const { data: clients = [] } = useClients();
  const { shares } = useCalendarShares();

  const stats = useMemo(() => {
    const totalPosts = posts.length;
    const pending = posts.filter(p => p.status === 'pending').length;
    const approvedScheduled = posts.filter(p => p.status === 'approved_scheduled').length;
    const posted = posts.filter(p => p.status === 'posted').length;
    const late = posts.filter(p => p.status === 'late').length;
    
    const platforms = [...new Set(posts.map(p => p.platform))];
    const campaigns = [...new Set(posts.map(p => p.campaign).filter(Boolean))];
    
    return {
      totalPosts,
      pending,
      approvedScheduled,
      posted,
      late,
      platforms: platforms.length,
      campaigns: campaigns.length,
      activeShares: shares.filter(s => s.is_active).length
    };
  }, [posts, shares]);

  const statsCards = [
    {
      title: "Total de Posts",
      value: stats.totalPosts,
      icon: Calendar,
      description: "Posts no calendário"
    },
    {
      title: "Aguardando Aprovação",
      value: stats.pending,
      icon: Eye,
      description: "Posts para aprovar"
    },
    {
      title: "Agendados",
      value: stats.approvedScheduled,
      icon: BarChart3,
      description: "Posts agendados"
    },
    {
      title: "Publicados",
      value: stats.posted,
      icon: BarChart3,
      description: "Posts publicados"
    },
    {
      title: "Clientes",
      value: clients.length,
      icon: Users,
      description: "Clientes ativos"
    },
    {
      title: "Links Compartilhados",
      value: stats.activeShares,
      icon: Share2,
      description: "Calendários compartilhados"
    }
  ];

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Calendar className="h-7 w-7 text-primary opacity-60" />
          <div className="space-y-1">
            <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Conteúdo</p>
            <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Social Media</h1>
            <p className="text-sm text-muted-foreground/60 font-normal">Gerencie calendário editorial e linha editorial</p>
          </div>
        </div>
        <Button onClick={() => setIsShareModalOpen(true)}>
          <Share2 className="h-4 w-4 mr-2" />
          Compartilhar Calendário
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {statsCards.map((card, index) => (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-5">
              <CardTitle className="text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-[0.06em]">{card.title}</CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground/40" />
            </CardHeader>
            <CardContent className="pb-5">
              <div className="text-[1.75rem] font-extrabold tracking-[-0.04em] leading-none">{card.value}</div>
              <p className="text-[10px] font-medium text-muted-foreground/50 mt-2">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="calendar">Calendário</TabsTrigger>
          <TabsTrigger value="editorial">Linha Editorial</TabsTrigger>
        </TabsList>
        
        <TabsContent value="calendar" className="space-y-6">
          <SocialMediaCalendar />
        </TabsContent>
        
        <TabsContent value="editorial" className="space-y-6">
          <EditorialLineView />
        </TabsContent>
      </Tabs>

      {/* Share Modal */}
      <ShareCalendarModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        clients={clients}
      />
    </div>
  );
}