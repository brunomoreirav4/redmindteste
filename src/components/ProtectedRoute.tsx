import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useClientAuth } from '@/hooks/useClientAuth';
import { useCurrentUserPagePermission } from '@/hooks/useUserPagePermissions';
import { Navigate, useLocation } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { ForcePasswordChange } from './ForcePasswordChange';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

// Map route paths to page keys
const routeToPageKey: Record<string, string> = {
  '/': 'dashboard',
  '/clients': 'clients',
  '/client-portal': 'client-portal',
  '/leads': 'leads',
  '/sales': 'sales',
  '/monetizacao': 'monetizacao',
  '/churn': 'churn',
  '/receita': 'receita',
  '/client-satisfaction': 'client-satisfaction',
  '/squads': 'squads',
  '/ideas': 'ideas',
  '/features': 'features',
  '/social-media': 'social-media',
  '/anuncios': 'anuncios',
  '/courses': 'courses',
  '/playbooks': 'playbooks',
  '/shortcuts': 'shortcuts',
  '/optimizations': 'optimizations',
  '/optimization-approvals': 'optimization-approvals',
  '/optimization-configs': 'optimization-configs',
  '/growth-planner': 'growth-planner',
  '/ekyte': 'ekyte',
  '/recruitment': 'recruitment',
  '/users': 'users',
  '/ai-usage': 'ai-usage',
  '/historico': 'historico',
  '/page-settings': 'page-settings',
};

export const ProtectedRoute = ({ children, requireAdmin = false }: ProtectedRouteProps) => {
  const { user, loading, isAdmin, isClient: isClientAuth } = useAuth();
  const { isClient: isClientLinked } = useClientAuth();
  const { data: userPagePermission, isLoading: permissionLoading } = useCurrentUserPagePermission();
  const location = useLocation();
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [checkingPassword, setCheckingPassword] = useState(true);

  useEffect(() => {
    const checkMustChangePassword = async () => {
      if (!user) {
        setCheckingPassword(false);
        return;
      }
      try {
        const { data } = await (supabase as any)
          .from('profiles')
          .select('must_change_password')
          .eq('user_id', user.id)
          .maybeSingle();
        
        setMustChangePassword(data?.must_change_password === true);
      } catch (e) {
        console.error('Error checking must_change_password:', e);
      }
      setCheckingPassword(false);
    };
    checkMustChangePassword();
  }, [user]);

  // Only wait for permission loading if user is authenticated and not admin/client
  const shouldWaitForPermissions = user && !isAdmin && !isClientAuth && !isClientLinked;

  if (loading || checkingPassword || (shouldWaitForPermissions && permissionLoading)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Force password change modal
  if (mustChangePassword) {
    return (
      <>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <ForcePasswordChange
            userId={user.id}
            mustChange={true}
            onPasswordChanged={() => setMustChangePassword(false)}
          />
        </div>
      </>
    );
  }

  const isClientPortal = isClientAuth || isClientLinked;

  // Clientes podem acessar portal, social media, cursos e trilha
  if (isClientPortal) {
    const allowedPaths = ['/client-portal', '/social-media', '/courses', '/trilha'];
    const currentPath = location.pathname;
    const isAllowedPath = allowedPaths.some(path => currentPath.startsWith(path));
    
    if (!isAllowedPath) {
      return <Navigate to="/client-portal" replace />;
    }
    return <>{children}</>;
  }

  // Administradores sempre têm acesso total
  if (isAdmin) {
    return <>{children}</>;
  }

  // Verificar permissões de páginas para usuários não-admin
  if (userPagePermission && !userPagePermission.has_all_pages_access) {
    const currentPath = location.pathname;
    const basePath = '/' + (currentPath.split('/').filter(Boolean)[0] || '');
    const pageKey = routeToPageKey[currentPath] || routeToPageKey[basePath];
    
    if (pageKey && !userPagePermission.allowed_pages.includes(pageKey)) {
      const firstAllowedPage = userPagePermission.allowed_pages[0];
      if (firstAllowedPage) {
        const redirectPath = Object.entries(routeToPageKey).find(
          ([, key]) => key === firstAllowedPage
        )?.[0] || '/';
        return <Navigate to={redirectPath} replace />;
      }
      return <Navigate to="/auth" replace />;
    }
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to={isClientPortal ? '/social-media' : '/'} replace />;
  }

  return <>{children}</>;
};
