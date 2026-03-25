import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ExternalLink, Eye, Download, Clock, Edit3, Key, Trash2, Save, TrendingUp, Heart, Users, UserCheck } from "lucide-react";
import { Client } from "@/types/client";

import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useUpdateClient } from "@/hooks/useClients";
import { useClientLead } from "@/hooks/useClientLead";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useState } from "react";
import { ClientHealthModal } from "./ClientHealthModal";
import { ClientTeamModal } from "./ClientTeamModal";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface ClientCardProps {
  client: Client;
  onViewDetails: () => void;
  onExportPdf: () => void;
  onEditName: () => void;
  onDelete?: () => void;
  onHealthUpdate?: () => void;
}

import React from "react";

const getAvatarColor = (index: number) => {
  const colors = [
    'bg-v4-red-secondary',
    'bg-v4-red-tertiary', 
    'bg-v4-red-primary',
    'bg-v4-red-dark',
    'bg-v4-gray-light'
  ];
  return colors[index % colors.length];
};

export const ClientCard = React.memo(({ client, onViewDetails, onExportPdf, onEditName, onDelete, onHealthUpdate }: ClientCardProps) => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const avatarColorClass = getAvatarColor(client.name.charCodeAt(0));
  const initials = client.name.substring(0, 2).toUpperCase();
  
  const { data: originLead } = useClientLead(client.id);

  const getFlagColor = (flag?: string | null) => {
    switch (flag) {
      case 'Safe':
        return 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border-emerald-500/50';
      case 'Care':
        return 'bg-amber-500/20 text-amber-700 dark:text-amber-400 border-amber-500/50';
      case 'Danger':
        return 'bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/50';
      case 'Onboarding':
        return 'bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/50';
      default:
        return 'bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/50';
    }
  };

  const getFlagLabel = (flag?: string | null) => {
    const labels: Record<string, string> = {
      'Safe': 'Safe',
      'Care': 'Care',
      'Danger': 'Danger',
      'Onboarding': 'Onboarding',
    };
    return labels[flag || ''] || 'No rating';
  };

  return (
    <Card className="group bento-card border-0 bg-secondary/40 dark:bg-secondary/30 flex flex-col h-full overflow-hidden">
      {/* Header: Avatar + Name + Badges */}
      <CardHeader className="p-5 pb-4">
        <div className="flex gap-3">
          {/* Avatar */}
          <Avatar className="h-10 w-10 flex-shrink-0 rounded-xl">
            <AvatarImage src={client.logo_url} alt={client.name} className="object-contain p-0.5" />
            <AvatarFallback className={`${avatarColorClass} text-white font-semibold text-xs rounded-xl`}>
              {initials}
            </AvatarFallback>
          </Avatar>

          {/* Name + Manager */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="font-semibold text-sm text-foreground truncate flex-1 min-w-0">
                {client.name}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 rounded-lg"
                onClick={(e) => {
                  e.stopPropagation();
                  onEditName();
                }}
              >
                <Edit3 className="h-3 w-3" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground/60 truncate mt-0.5">{client.manager || 'Sem gestor'}</p>
          </div>
        </div>

        {/* Badges row — always wraps cleanly */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          <Badge 
            variant={client.status === 'Ativo' ? 'default' : 'secondary'}
            className={`text-[10px] px-2 py-0.5 whitespace-nowrap flex-shrink-0 ${client.status === 'Ativo' ? 'bg-emerald-500 hover:bg-emerald-600 border-0' : ''}`}
          >
            {client.status}
          </Badge>
          <Badge variant="outline" className="text-[10px] px-2 py-0.5 whitespace-nowrap flex-shrink-0">
            {client.type}
          </Badge>
          {client.login_email && (
            <Badge variant="outline" className="text-[10px] px-2 py-0.5 whitespace-nowrap flex-shrink-0 bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30">
              <Key className="h-2.5 w-2.5 mr-1 flex-shrink-0" />
              Acesso
            </Badge>
          )}
          <Badge 
            variant="outline" 
            className={`text-[10px] px-2 py-0.5 font-semibold whitespace-nowrap flex-shrink-0 cursor-pointer hover:opacity-80 transition-opacity ${getFlagColor(client.flag_saude)}`}
            onClick={(e) => {
              e.stopPropagation();
              setShowHealthModal(true);
            }}
          >
            <Heart className="h-2.5 w-2.5 mr-1 flex-shrink-0" />
            {getFlagLabel(client.flag_saude)}
            {client.nota_final !== null && client.nota_final !== undefined && (
              <span className="ml-1">({client.nota_final.toFixed(1)})</span>
            )}
          </Badge>
        </div>
      </CardHeader>
      
      {/* Content: grows to fill, pushes actions to bottom */}
      <CardContent className="px-5 pb-5 pt-0 flex-1 flex flex-col">
        <div className="flex-1 space-y-3">
          {/* Goals */}
          <div className="min-h-[2.5rem]">
              <p className="text-xs text-muted-foreground/60 line-clamp-2 leading-relaxed">
                {client.metas 
                  ? client.metas.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
                  : "Clique para adicionar metas e objetivos do cliente."}
              </p>
          </div>

          {/* Links */}
          {client.links && client.links.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {client.links.slice(0, 3).map((link, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  className="h-6 px-2 text-[10px] rounded-lg"
                  onClick={(e) => {
                    e.stopPropagation();
                    window.open(link.url, '_blank');
                  }}
                >
                  <ExternalLink className="h-2.5 w-2.5 mr-1 flex-shrink-0" />
                  <span className="truncate max-w-[80px]">{link.name}</span>
                </Button>
              ))}
              {client.links.length > 3 && (
                <span className="text-[10px] text-muted-foreground/50 self-center">
                  +{client.links.length - 3} mais
                </span>
              )}
            </div>
          )}
        </div>

        {/* Actions — pinned to bottom via mt-auto */}
        <div className="flex items-center flex-wrap gap-2 mt-4 pt-3 border-t border-border/30 w-full max-w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/clients/${client.id}`)}
            className="flex-1 h-8 text-xs rounded-xl"
          >
            <Eye className="h-3.5 w-3.5 mr-1.5 flex-shrink-0" />
            Detalhes
          </Button>
          {originLead && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/leads/${originLead.id}`);
                    }}
                    className="h-8 w-8 p-0 flex-shrink-0 rounded-xl border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground"
                    title="Ver lead de origem"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Lead de origem: {originLead.empresa || originLead.nome}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              setShowTeamModal(true);
            }}
            className="h-8 w-8 p-0 flex-shrink-0 rounded-xl"
            title="Configurar equipe"
          >
            <Users className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={onExportPdf}
            className="h-8 w-8 p-0 flex-shrink-0 rounded-xl"
            title="Exportar PDF"
          >
            <Download className="h-3.5 w-3.5" />
          </Button>
          {isAdmin && onDelete && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                setShowDeleteDialog(true);
              }}
              className="h-8 w-8 p-0 flex-shrink-0 rounded-xl text-destructive hover:bg-destructive hover:text-destructive-foreground"
              title="Deletar cliente"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </CardContent>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação não pode ser desfeita. Isso excluirá permanentemente o cliente{' '}
              <span className="font-semibold">{client.name}</span> e todos os seus dados associados.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                onDelete?.();
                setShowDeleteDialog(false);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Excluir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ClientHealthModal
        client={client}
        open={showHealthModal}
        onOpenChange={setShowHealthModal}
        onUpdate={() => {
          onHealthUpdate?.();
        }}
      />

      <ClientTeamModal
        client={client}
        open={showTeamModal}
        onOpenChange={setShowTeamModal}
        onUpdate={() => {
          onHealthUpdate?.();
        }}
      />
    </Card>
  );
});

ClientCard.displayName = "ClientCard";
