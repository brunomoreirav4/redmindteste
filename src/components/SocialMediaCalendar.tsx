import { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar, ChevronLeft, ChevronRight, Plus, Share2, Eye, Check, X } from "lucide-react";
import { useSocialMediaPosts, SocialMediaPost } from "@/hooks/useSocialMediaPosts";
import { useClients } from "@/hooks/useClients";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { PostModal } from "./PostModal";
import { PostDetailModal } from "./PostDetailModal";

interface SocialMediaCalendarProps {
  clientId?: string;
  readOnly?: boolean;
}

export function SocialMediaCalendar({ clientId, readOnly = false }: SocialMediaCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedClient, setSelectedClient] = useState<string>(clientId || 'all');
  const [isPostModalOpen, setIsPostModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState<SocialMediaPost | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

const { posts, loading, refetch, createPost, updatePost, deletePost, approvePost, rejectPost } = useSocialMediaPosts();
const { data: clients = [] } = useClients();

useEffect(() => {
  if (clientId) {
    setSelectedClient(clientId);
    refetch(clientId);
  }
}, [clientId]);

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const postDate = new Date(post.scheduled_date);
      const isInMonth = postDate >= monthStart && postDate <= monthEnd;
      const matchesClient = selectedClient === 'all' || post.client_id === selectedClient;
      return isInMonth && matchesClient;
    });
  }, [posts, monthStart, monthEnd, selectedClient]);

  const getPostsForDay = (day: Date) => {
    return filteredPosts.filter(post => 
      isSameDay(new Date(post.scheduled_date), day)
    );
  };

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-400 text-gray-900';
      case 'pending': return 'bg-yellow-500 text-yellow-950';
      case 'approved_scheduled': return 'bg-blue-400 text-blue-950';
      case 'posted': return 'bg-green-600 text-white';
      case 'late': return 'bg-orange-500 text-orange-950';
      case 'rejected': return 'bg-red-500 text-white';
      case 'cancelled': return 'bg-red-600 text-white';
      default: return 'bg-gray-400 text-gray-900';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Rascunho';
      case 'pending': return 'Pendente';
      case 'approved_scheduled': return 'Agendado';
      case 'posted': return 'Postado';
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

  const handleCreatePost = async (postData: any) => {
    try {
      await createPost({
        ...postData,
        client_id: selectedClient !== 'all' ? selectedClient : postData.client_id
      });
      setIsPostModalOpen(false);
    } catch (error) {
      console.error('Erro ao criar post:', error);
    }
  };

  const handlePostClick = (post: SocialMediaPost) => {
    setSelectedPost(post);
    setIsDetailModalOpen(true);
  };

  const handleUpdatePost = async (postData: any) => {
    if (!selectedPost) return;
    
    try {
      await updatePost(selectedPost.id, postData);
      // Aguardar o refetch completar antes de fechar o modal
      await refetch(clientId, format(currentDate, 'yyyy-MM'));
      setIsDetailModalOpen(false);
      setSelectedPost(null);
    } catch (error) {
      console.error('Erro ao atualizar post:', error);
    }
  };

  const handleApprove = async (postId: string, clientComments?: string) => {
    try {
      if (clientComments) {
        await updatePost(postId, { 
          status: 'approved_scheduled', 
          client_comments: clientComments,
          client_feedback_at: new Date().toISOString()
        });
      } else {
        await approvePost(postId);
      }
      // Aguardar o refetch completar antes de fechar o modal
      await refetch(clientId, format(currentDate, 'yyyy-MM'));
      setIsDetailModalOpen(false);
      setSelectedPost(null);
    } catch (error) {
      console.error('Erro ao aprovar post:', error);
    }
  };

  const handleReject = async (postId: string, reason?: string) => {
    try {
      await rejectPost(postId, reason);
      // Aguardar o refetch completar antes de fechar o modal
      await refetch(clientId, format(currentDate, 'yyyy-MM'));
      setIsDetailModalOpen(false);
      setSelectedPost(null);
    } catch (error) {
      console.error('Erro ao rejeitar post:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <Calendar className="h-6 w-6" />
            Calendário Editorial
          </h2>
          <p className="text-muted-foreground">
            Gerencie posts de social media
          </p>
        </div>
{!readOnly && (
  <div className="flex items-center gap-4">
    <Select value={selectedClient} onValueChange={setSelectedClient}>
      <SelectTrigger className="w-48">
        <SelectValue placeholder="Selecionar cliente" />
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
    <Button onClick={() => setIsPostModalOpen(true)}>
      <Plus className="h-4 w-4 mr-2" />
      Novo Post
    </Button>
  </div>
)}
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
                        onClick={() => handlePostClick(post)}
                      >
                        <div className="text-xs p-2 rounded bg-card border hover:shadow-sm transition-shadow space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${getStatusColor(post.status)}`}>
                              {getStatusLabel(post.status)}
                            </span>
                            <span className="font-medium truncate flex-1">{post.title}</span>
                          </div>
                          <div className="text-muted-foreground">
                            {post.platform}
                            {post.scheduled_time && (
                              <span className="ml-1">
                                {format(new Date(`1970-01-01T${post.scheduled_time}`), 'HH:mm')}
                              </span>
                            )}
                          </div>
                          {post.client?.name && (
                            <div className="text-xs text-muted-foreground">
                              {post.client.name}
                            </div>
                          )}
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

      {/* Modals */}
      {!readOnly && (
        <PostModal
          isOpen={isPostModalOpen}
          onClose={() => setIsPostModalOpen(false)}
          onSave={handleCreatePost}
          clients={clients}
          defaultClientId={selectedClient !== 'all' ? selectedClient : undefined}
        />
      )}

      <PostDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedPost(null);
        }}
        post={selectedPost}
        onSave={handleUpdatePost}
        onApprove={handleApprove}
        onReject={handleReject}
        onDelete={deletePost}
        clients={clients}
        isClientView={!readOnly && selectedClient !== 'all'}
        readOnly={readOnly}
      />
    </div>
  );
}