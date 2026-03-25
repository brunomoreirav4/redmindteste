import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Filter, Palette, Target, Calendar, Eye } from "lucide-react";
import { useSocialMediaPosts } from "@/hooks/useSocialMediaPosts";
import { useClients } from "@/hooks/useClients";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

export function EditorialLineView() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedClient, setSelectedClient] = useState("all");
  const [selectedPlatform, setPlatform] = useState("all");
  const [activeView, setActiveView] = useState("campaigns");

  const { posts } = useSocialMediaPosts();
  const { data: clients = [] } = useClients();

  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const matchesSearch = post.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           post.copy?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           post.campaign?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           post.editorial_theme?.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesClient = selectedClient === "all" || post.client_id === selectedClient;
      const matchesPlatform = selectedPlatform === "all" || post.platform === selectedPlatform;
      
      return matchesSearch && matchesClient && matchesPlatform;
    });
  }, [posts, searchTerm, selectedClient, selectedPlatform]);

  const groupedByCampaign = useMemo(() => {
    const groups: Record<string, typeof filteredPosts> = {};
    
    filteredPosts.forEach(post => {
      const campaign = post.campaign || "Sem Campanha";
      if (!groups[campaign]) {
        groups[campaign] = [];
      }
      groups[campaign].push(post);
    });
    
    return groups;
  }, [filteredPosts]);

  const groupedByTheme = useMemo(() => {
    const groups: Record<string, typeof filteredPosts> = {};
    
    filteredPosts.forEach(post => {
      const theme = post.editorial_theme || "Sem Tema";
      if (!groups[theme]) {
        groups[theme] = [];
      }
      groups[theme].push(post);
    });
    
    return groups;
  }, [filteredPosts]);

  const platforms = [...new Set(posts.map(p => p.platform))];

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'draft': return 'secondary';
      case 'pending': return 'default';
      case 'approved_scheduled': return 'default';
      case 'posted': return 'default';
      case 'late': return 'destructive';
      case 'rejected': return 'destructive';
      case 'cancelled': return 'destructive';
      default: return 'secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'pending': return 'Aguardando';
      case 'approved_scheduled': return 'Agendado';
      case 'posted': return 'Publicado';
      case 'late': return 'Atrasado';
      case 'rejected': return 'Rejeitado';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const PostCard = ({ post }: { post: any }) => (
    <Card className="mb-4">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h4 className="font-medium">{post.title}</h4>
          <div className="flex items-center gap-2">
            <Badge variant={getStatusBadgeVariant(post.status)}>
              {getStatusLabel(post.status)}
            </Badge>
            <Badge variant="outline">{post.platform}</Badge>
          </div>
        </div>
        
        {post.copy && (
          <p className="text-sm text-muted-foreground mb-2 line-clamp-2">
            {post.copy}
          </p>
        )}
        
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{post.client?.name}</span>
          <span>{format(new Date(post.scheduled_date), "dd/MM/yyyy", { locale: ptBR })}</span>
        </div>
        
        {(post.campaign || post.editorial_theme) && (
          <div className="flex gap-2 mt-2">
            {post.campaign && (
              <Badge variant="outline" className="text-xs">
                <Target className="h-3 w-3 mr-1" />
                {post.campaign}
              </Badge>
            )}
            {post.editorial_theme && (
              <Badge variant="outline" className="text-xs">
                <Palette className="h-3 w-3 mr-1" />
                {post.editorial_theme}
              </Badge>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Filtros
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar posts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            
            <Select value={selectedClient} onValueChange={setSelectedClient}>
              <SelectTrigger>
                <SelectValue placeholder="Todos os clientes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os clientes</SelectItem>
                {clients.map((client) => (
                  <SelectItem key={client.id} value={client.id}>
                    {client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedPlatform} onValueChange={setPlatform}>
              <SelectTrigger>
                <SelectValue placeholder="Todas as plataformas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas as plataformas</SelectItem>
                {platforms.map((platform) => (
                  <SelectItem key={platform} value={platform}>
                    {platform}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <div className="text-sm text-muted-foreground flex items-center">
              <Eye className="h-4 w-4 mr-1" />
              {filteredPosts.length} posts encontrados
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Content Tabs */}
      <Tabs value={activeView} onValueChange={setActiveView}>
        <TabsList>
          <TabsTrigger value="campaigns">Por Campanha</TabsTrigger>
          <TabsTrigger value="themes">Por Tema Editorial</TabsTrigger>
          <TabsTrigger value="timeline">Linha do Tempo</TabsTrigger>
        </TabsList>
        
        <TabsContent value="campaigns" className="space-y-6">
          {Object.entries(groupedByCampaign).map(([campaign, campaignPosts]) => (
            <Card key={campaign}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  {campaign}
                  <Badge variant="secondary">{campaignPosts.length} posts</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {campaignPosts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        
        <TabsContent value="themes" className="space-y-6">
          {Object.entries(groupedByTheme).map(([theme, themePosts]) => (
            <Card key={theme}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  {theme}
                  <Badge variant="secondary">{themePosts.length} posts</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {themePosts.map((post) => (
                    <PostCard key={post.id} post={post} />
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
        
        <TabsContent value="timeline" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Linha do Tempo Editorial
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredPosts
                  .sort((a, b) => new Date(a.scheduled_date).getTime() - new Date(b.scheduled_date).getTime())
                  .map((post) => (
                    <div key={post.id} className="flex items-start gap-4 pb-4 border-b border-border last:border-0">
                      <div className="text-sm text-muted-foreground min-w-[100px]">
                        {format(new Date(post.scheduled_date), "dd/MM", { locale: ptBR })}
                        {post.scheduled_time && (
                          <div className="text-xs">
                            {format(new Date(`1970-01-01T${post.scheduled_time}`), 'HH:mm')}
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <PostCard post={post} />
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}