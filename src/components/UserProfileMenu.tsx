import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { ChangePasswordModal } from './ChangePasswordModal';
import { User, Key, LogOut, Award } from 'lucide-react';

export const UserProfileMenu = () => {
  const { user, signOut } = useAuth();
  const { data: profile } = useProfile();
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);

  if (!user) return null;

  const userName = user.user_metadata?.name || user.email;
  const currentLevel = profile?.current_level as any;
  const userInitials = userName
    .split(' ')
    .map((n: string) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Erro ao fazer logout:', error);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="relative h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">
                {userInitials}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <div className="flex items-center justify-start gap-2 p-2">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="text-xs">
                {userInitials}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col space-y-1 leading-none">
              <p className="font-medium text-sm">{userName}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
              <div className="flex gap-1 flex-wrap mt-1">
                {profile?.seniority && (
                  <Badge variant="secondary" className="w-fit text-xs">
                    {profile.seniority.charAt(0).toUpperCase() + profile.seniority.slice(1)}
                  </Badge>
                )}
                {currentLevel && (
                  <Badge variant="outline" className="w-fit text-xs">
                    <Award className="mr-1 h-3 w-3" />
                    {currentLevel.level_name}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={() => setIsChangePasswordOpen(true)}>
            <Key className="mr-2 h-4 w-4" />
            Alterar senha
          </DropdownMenuItem>
          
          <DropdownMenuSeparator />
          
          <DropdownMenuItem onClick={handleSignOut}>
            <LogOut className="mr-2 h-4 w-4" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ChangePasswordModal
        isOpen={isChangePasswordOpen}
        onClose={() => setIsChangePasswordOpen(false)}
        userId={user.id}
        userName={userName}
        isAdminChangingUserPassword={false}
      />
    </>
  );
};