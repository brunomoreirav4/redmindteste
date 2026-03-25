import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, CheckCircle, Clock, XCircle, LogOut, Key } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useClientAuth } from "@/hooks/useClientAuth";
import { useSocialMediaPosts } from "@/hooks/useSocialMediaPosts";
import { PostDetailModal } from "@/components/PostDetailModal";
import { ChangePasswordModal } from "@/components/ChangePasswordModal";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

export default function ClientDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { clientData, loading: clientLoading } = useClientAuth();
  const { posts, loading: postsLoading, refetch, approvePost, rejectPost } = useSocialMediaPosts();
  const [selectedPost, setSelectedPost] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);

  useEffect(() => {
    if (!clientLoading && !clientData) {
      navigate("/auth");
    }
  }, [clientData, clientLoading, navigate]);

  useEffect(() => {
    if (clientData?.client_id) {
      refetch(clientData.client_id);
    }
  }, [clientData]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const handlePostClick = (post: any) => {
    setSelectedPost(post);
    setIsModalOpen(true);
  };

  const handleApprove = async (postId: string, clientComments?: string) => {
    await approvePost(postId, clientComments);
    setIsModalOpen(false);
    refetch(clientData?.client_id);
  };

  const handleReject = async (postId: string, reason?: string) => {
    await rejectPost(postId, reason);
    setIsModalOpen(false);
    refetch(clientData?.client_id);
  };

  if (clientLoading || postsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!clientData) {
    return null;
  }

  const pendingPosts = posts.filter(p => p.status === 'pending_approval' || p.status === 'draft');
  const approvedPosts = posts.filter(p => p.status === 'approved');
  const upcomingPosts = posts.filter(p => 
    new Date(p.scheduled_date) >= new Date() && p.status === 'approved'
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'secondary';
      case 'pending_approval': return 'default';
      case 'approved': return 'default';
      case 'rejected': return 'destructive';
      case 'published': return 'default';
      default: return 'secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'pending_approval': return 'Aguardando Aprovação';
      case 'approved': return 'Aprovado';
      case 'rejected': return 'Rejeitado';
      case 'published': return 'Publicado';
      default: return status;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="border-b bg-card">
        <div className="container mx-auto py-6 px-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {clientData.client?.logo_url && (
                <img 
                  src={clientData.client.logo_url} 
                  alt={clientData.client.name}
                  className="h-12 w-12 object-contain"
                />
              )}
              <div>
                <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Portal do Cliente</p>
                <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">{clientData.client?.name}</h1>
                <p className="text-sm text-muted-foreground/60 font-normal">Calendário Editorial</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowChangePassword(true)}>
                <Key className="h-4 w-4 mr-2" />
                Alterar Senha
              </Button>
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto py-8 px-4 space-y-8">
        {/* Estatísticas */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { label: "Aguardando Aprovação", value: pendingPosts.length, icon: Clock },
            { label: "Aprovados", value: approvedPosts.length, icon: CheckCircle },
            { label: "Próximas Publicações", value: upcomingPosts.length, icon: Calendar },
            { label: "Total de Posts", value: posts.length, icon: Calendar },
          ].map((stat) => (
            <Card key={stat.label}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 pt-5">
                <CardTitle className="text-[11px] font-semibold text-muted-foreground/50 uppercase tracking-[0.06em]">{stat.label}</CardTitle>
                <stat.icon className="h-4 w-4 text-muted-foreground/40" />
              </CardHeader>
              <CardContent className="pb-5">
                <div className="text-[1.75rem] font-extrabold tracking-[-0.04em] leading-none">{stat.value}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Posts Aguardando Aprovação */}
        {pendingPosts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Posts Aguardando Sua Aprovação</CardTitle>
              <CardDescription>
                Revise e aprove os criativos abaixo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {pendingPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer"
                    onClick={() => handlePostClick(post)}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{post.title}</h3>
                        <Badge variant={getStatusColor(post.status)}>
                          {getStatusLabel(post.status)}
                        </Badge>
                        <Badge variant="outline">{post.platform}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Publicação: {format(new Date(post.scheduled_date), "PPP", { locale: ptBR })}
                        {post.scheduled_time && ` às ${post.scheduled_time}`}
                      </p>
                    </div>
                    <Button variant="outline">
                      Ver Detalhes
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Próximas Publicações Aprovadas */}
        <Card>
          <CardHeader>
            <CardTitle>Próximas Publicações</CardTitle>
            <CardDescription>
              Posts aprovados que serão publicados em breve
            </CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingPosts.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Nenhuma publicação agendada no momento
              </p>
            ) : (
              <div className="space-y-4">
                {upcomingPosts.map((post) => (
                  <div
                    key={post.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent cursor-pointer"
                    onClick={() => handlePostClick(post)}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold">{post.title}</h3>
                        <Badge variant="outline">{post.platform}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(post.scheduled_date), "PPP", { locale: ptBR })}
                        {post.scheduled_time && ` às ${post.scheduled_time}`}
                      </p>
                    </div>
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modal de Detalhes */}
      <PostDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        post={selectedPost}
        onSave={() => {}}
        onApprove={handleApprove}
        onReject={handleReject}
        onDelete={() => {}}
        clients={[]}
        isClientView={true}
      />

      {/* Modal de Alteração de Senha */}
      <ChangePasswordModal
        open={showChangePassword}
        onOpenChange={setShowChangePassword}
      />
    </div>
  );
}
