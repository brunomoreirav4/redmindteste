import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Check, X, ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

// Cliente Supabase para acesso público (sem autenticação)
const supabasePublic = supabase;

interface CalendarShareData {
  id: string;
  client_id: string;
  client: {
    name: string;
  };
  expires_at: string | null;
  is_active: boolean;
}

interface SocialMediaPost {
  id: string;
  title: string;
  copy: string | null;
  info: string | null;
  campaign: string | null;
  editorial_theme: string | null;
  creative_link: string | null;
  client_comments: string | null;
  scheduled_date: string;
  scheduled_time: string | null;
  platform: string;
  post_type: string;
  status: string;
  rejection_reason: string | null;
}

export default function CalendarShare() {
  const { token } = useParams<{ token: string }>();
  const [shareData, setShareData] = useState<CalendarShareData | null>(null);
  const [posts, setPosts] = useState<SocialMediaPost[]>([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<SocialMediaPost | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [clientComments, setClientComments] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (token) {
      fetchCalendarData();
    }
  }, [token]);

  const fetchCalendarData = async () => {
    try {
      // Buscar dados do compartilhamento usando cliente público
      const { data: share, error: shareError } = await (supabasePublic as any)
        .from('calendar_shares')
        .select(`
          *,
          client:clients(id, name)
        `)
        .eq('share_token', token)
        .eq('is_active', true)
        .single();

      if (shareError) throw shareError;

      // Verificar se o link não expirou
      if (share.expires_at && new Date(share.expires_at) < new Date()) {
        throw new Error('Link expirado');
      }

      setShareData(share);

      // Buscar posts do cliente usando cliente público
      const { data: postsData, error: postsError } = await supabasePublic
        .from('social_media_posts')
        .select('*')
        .eq('client_id', share.client_id)
        .order('scheduled_date', { ascending: true });

      if (postsError) throw postsError;

      setPosts(postsData || []);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
      toast({
        title: "Erro",
        description: "Erro ao carregar calendário. Verifique se o link é válido.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const getPostsForDay = (day: Date) => {
    return posts.filter(post => 
      isSameDay(new Date(post.scheduled_date), day)
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-400';
      case 'pending': return 'bg-yellow-500';
      case 'approved_scheduled': return 'bg-blue-400';
      case 'posted': return 'bg-green-600';
      case 'late': return 'bg-orange-500';
      case 'rejected': return 'bg-red-500';
      case 'cancelled': return 'bg-red-600';
      default: return 'bg-gray-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'pending': return 'Aguardando Aprovação';
      case 'approved_scheduled': return 'Aprovado e Agendado';
      case 'posted': return 'Publicado';
      case 'late': return 'Atrasado';
      case 'rejected': return 'Rejeitado';
      case 'cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1));
  };

  const handleApprove = async (postId: string) => {
    try {
      const { error } = await supabasePublic
        .from('social_media_posts')
        .update({ 
          status: 'approved_scheduled', 
          approved_at: new Date().toISOString(),
          client_comments: clientComments || null,
          client_feedback_at: new Date().toISOString()
        })
        .eq('id', postId);

      if (error) throw error;

      setPosts(prev => prev.map(post => 
        post.id === postId ? { 
          ...post, 
          status: 'approved_scheduled', 
          client_comments: clientComments || null 
        } : post
      ));

      toast({
        title: "Sucesso",
        description: "Post aprovado e agendado!",
      });

      setSelectedPost(null);
      setClientComments("");
      setShowApprovalForm(false);
    } catch (error) {
      console.error('Erro ao aprovar post:', error);
      toast({
        title: "Erro",
        description: "Erro ao aprovar post",
        variant: "destructive",
      });
    }
  };

  const handleReject = async (postId: string) => {
    try {
      const { error } = await supabasePublic
        .from('social_media_posts')
        .update({ 
          status: 'rejected',
          rejection_reason: rejectReason,
          client_comments: clientComments || null,
          client_feedback_at: new Date().toISOString()
        })
        .eq('id', postId);

      if (error) throw error;

      setPosts(prev => prev.map(post => 
        post.id === postId ? { 
          ...post, 
          status: 'rejected', 
          rejection_reason: rejectReason,
          client_comments: clientComments || null
        } : post
      ));

      toast({
        title: "Post rejeitado",
        description: "Feedback enviado com sucesso",
      });

      setSelectedPost(null);
      setRejectReason("");
      setClientComments("");
      setShowRejectForm(false);
    } catch (error) {
      console.error('Erro ao rejeitar post:', error);
      toast({
        title: "Erro",
        description: "Erro ao rejeitar post",
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando calendário...</p>
        </div>
      </div>
    );
  }

  if (!shareData) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Link inválido ou expirado</h1>
          <p className="text-muted-foreground">
            Não foi possível acessar o calendário. Verifique se o link é válido.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold flex items-center justify-center gap-2 mb-2">
            <Calendar className="h-8 w-8" />
            Calendário Editorial
          </h1>
          <p className="text-xl text-muted-foreground mb-2">
            {shareData.client.name}
          </p>
          <p className="text-sm text-muted-foreground">
            Visualize e aprove os posts programados para suas redes sociais
          </p>
        </div>

        {/* Calendar Navigation */}
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold">
            {format(currentDate, 'MMMM yyyy', { locale: ptBR })}
          </h3>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={previousMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={nextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Calendar Grid */}
        <Card>
          <CardContent className="p-6">
            <div className="grid grid-cols-7 gap-2 mb-4">
              {['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(day => (
                <div key={day} className="text-center font-medium text-sm text-muted-foreground py-2">
                  {day}
                </div>
              ))}
            </div>
            
            <div className="grid grid-cols-7 gap-2">
              {monthDays.map(day => {
                const dayPosts = getPostsForDay(day);
                const isToday = isSameDay(day, new Date());
                
                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[120px] p-2 border rounded-lg ${
                      isToday ? 'border-primary bg-primary/5' : 'border-border'
                    }`}
                  >
                    <div className="text-sm font-medium mb-2">
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-1">
                      {dayPosts.map(post => (
                        <div
                          key={post.id}
                          className="cursor-pointer"
                          onClick={() => setSelectedPost(post)}
                        >
                          <div className="text-xs p-2 rounded bg-card border hover:shadow-sm transition-shadow">
                            <div className="flex items-center gap-1 mb-1">
                              <div className={`w-2 h-2 rounded-full ${getStatusColor(post.status)}`} />
                              <span className="font-medium truncate">{post.title}</span>
                            </div>
                            <div className="text-muted-foreground">
                              {post.platform}
                              {post.scheduled_time && (
                                <span className="ml-1">
                                  {format(new Date(`1970-01-01T${post.scheduled_time}`), 'HH:mm')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Post Detail Modal */}
        {selectedPost && (
          <Card className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-background border rounded-lg p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold">{selectedPost.title}</h2>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{selectedPost.platform}</Badge>
                  <Badge>{getStatusLabel(selectedPost.status)}</Badge>
                  <Button variant="outline" size="sm" onClick={() => setSelectedPost(null)}>
                    ✕
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <h3 className="font-medium mb-2">Data de Publicação</h3>
                  <p className="text-sm text-muted-foreground">
                    {format(new Date(selectedPost.scheduled_date), "PPP", { locale: ptBR })}
                    {selectedPost.scheduled_time && ` às ${selectedPost.scheduled_time}`}
                  </p>
                </div>

                {selectedPost.copy && (
                  <div>
                    <h3 className="font-medium mb-2">Texto do Post</h3>
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">{selectedPost.copy}</p>
                    </div>
                  </div>
                )}

                {selectedPost.info && (
                  <div>
                    <h3 className="font-medium mb-2">Informações Adicionais</h3>
                    <div className="p-4 bg-muted rounded-lg">
                      <p className="text-sm whitespace-pre-wrap">{selectedPost.info}</p>
                    </div>
                  </div>
                )}

                {(selectedPost.campaign || selectedPost.editorial_theme) && (
                  <div>
                    <h3 className="font-medium mb-2">Categorização</h3>
                    <div className="flex gap-2">
                      {selectedPost.campaign && (
                        <Badge variant="outline">Campanha: {selectedPost.campaign}</Badge>
                      )}
                      {selectedPost.editorial_theme && (
                        <Badge variant="outline">Tema: {selectedPost.editorial_theme}</Badge>
                      )}
                    </div>
                  </div>
                 )}

                 {selectedPost.creative_link && (
                   <div>
                     <h3 className="font-medium mb-2">Link do Criativo</h3>
                     <a 
                       href={selectedPost.creative_link} 
                       target="_blank" 
                       rel="noopener noreferrer"
                       className="text-sm text-primary hover:underline break-all"
                     >
                       {selectedPost.creative_link}
                     </a>
                   </div>
                 )}

                 {selectedPost.client_comments && (
                   <div>
                     <h3 className="font-medium mb-2">Comentários do Cliente</h3>
                     <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                       <p className="text-sm">{selectedPost.client_comments}</p>
                     </div>
                   </div>
                 )}

                  {(selectedPost.status === 'pending_approval' || selectedPost.status === 'draft') && (
                    <div className="space-y-4 pt-4 border-t">
                      <div className="text-center mb-4">
                        <h3 className="text-lg font-semibold mb-2">Aprovação do Cliente</h3>
                        <p className="text-sm text-muted-foreground">
                          {selectedPost.status === 'draft' 
                            ? 'Este post está em rascunho. Você pode revisar e aprovar ou solicitar alterações.'
                            : 'Por favor, revise o conteúdo e aprove ou solicite alterações.'
                          }
                        </p>
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-medium">Comentários (opcional)</h3>
                        <Textarea
                          value={clientComments}
                          onChange={(e) => setClientComments(e.target.value)}
                          placeholder="Deixe seus comentários, sugestões ou aprovação..."
                          rows={3}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={() => setShowApprovalForm(true)} className="flex-1">
                          <Check className="h-4 w-4 mr-2" />
                          Aprovar
                        </Button>
                        <Button 
                          variant="destructive" 
                          onClick={() => setShowRejectForm(true)}
                          className="flex-1"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Solicitar Alterações
                        </Button>
                      </div>
                    </div>
                  )}

                 {showApprovalForm && (
                   <div className="space-y-4 p-4 border rounded-lg bg-green-50">
                     <h3 className="font-medium text-green-800">Confirmar Aprovação</h3>
                     <p className="text-sm text-green-700">
                       Você está aprovando este post. {clientComments && 'Seus comentários serão salvos junto com a aprovação.'}
                     </p>
                     <div className="flex gap-2">
                       <Button onClick={() => handleApprove(selectedPost.id)} className="bg-green-600 hover:bg-green-700">
                         Confirmar Aprovação
                       </Button>
                       <Button variant="outline" onClick={() => setShowApprovalForm(false)}>
                         Cancelar
                       </Button>
                     </div>
                   </div>
                 )}

                 {showRejectForm && (
                  <div className="space-y-4 p-4 border rounded-lg">
                    <h3 className="font-medium">Motivo da Rejeição</h3>
                    <Textarea
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Descreva o motivo da rejeição ou sugestões de melhoria..."
                      rows={3}
                    />
                    <div className="flex gap-2">
                      <Button onClick={() => handleReject(selectedPost.id)}>
                        Confirmar Rejeição
                      </Button>
                      <Button variant="outline" onClick={() => setShowRejectForm(false)}>
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}

                {selectedPost.status === 'rejected' && selectedPost.rejection_reason && (
                  <div>
                    <h3 className="font-medium text-destructive mb-2">Motivo da Rejeição</h3>
                    <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
                      <p className="text-sm">{selectedPost.rejection_reason}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}