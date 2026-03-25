import {
  Building2, Lightbulb, Users, LayoutDashboard, LogOut, DollarSign,
  Target, TrendingUp, TrendingDown, UserCheck, Rocket, Activity,
  Calendar, Moon, Sun, Home, Settings, Zap, SlidersHorizontal,
  CheckSquare, UserPlus, BarChart3, UserCog, Wallet, Brain, BookOpen,
  ChevronRight,
} from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useProfile } from "@/hooks/useProfile";
import { useClientAuth } from "@/hooks/useClientAuth";
import { usePageSettings } from "@/hooks/usePageSettings";
import { useCurrentUserPagePermission } from "@/hooks/useUserPagePermissions";
import { PageSettingsModal } from "./PageSettingsModal";
import v4Logo from "@/assets/v4-logo.png";

import {
  Sidebar,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useTheme } from "next-themes";

interface NavItem {
  title: string;
  url: string;
  icon: React.ElementType;
  key: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
  defaultOpen?: boolean;
}

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const location = useLocation();
  const { isAdmin, signOut, isClient: isClientAuth } = useAuth();
  const { data: profile } = useProfile();
  const { isClient: isClientLinked } = useClientAuth();
  const { data: pageSettings } = usePageSettings();
  const { data: userPagePermission } = useCurrentUserPagePermission();
  const [showPageSettings, setShowPageSettings] = useState(false);
  const isClient = isClientAuth || isClientLinked;
  const currentPath = location.pathname;
  const { theme, setTheme } = useTheme();

  const pageSettingsMap = pageSettings?.reduce((acc, page) => {
    acc[page.page_key] = page;
    return acc;
  }, {} as Record<string, any>) || {};

  // ── Client-only items ──
  const clientItems: NavItem[] = [
    { title: "Portal", url: "/client-portal", icon: Home, key: "client-portal" },
    { title: "Social Media", url: "/social-media", icon: Calendar, key: "social-media" },
  ];

  // ── Internal navigation groups ──
  const topItems: NavItem[] = [
    { title: "Dashboard", url: "/", icon: LayoutDashboard, key: "dashboard" },
    { title: "Clientes", url: "/clients", icon: Building2, key: "clients" },
    { title: "Leads", url: "/leads", icon: Target, key: "leads" },
  ];

  const groups: NavGroup[] = [
    {
      label: "Financeiro",
      defaultOpen: true,
      items: [
        { title: "Vendas", url: "/sales", icon: DollarSign, key: "sales" },
        { title: "Monetização", url: "/monetizacao", icon: TrendingUp, key: "monetizacao" },
        { title: "Receita", url: "/receita", icon: Wallet, key: "receita" },
        { title: "Churn", url: "/churn", icon: TrendingDown, key: "churn" },
      ],
    },
    {
      label: "Operações",
      items: [
        { title: "Portal Cliente", url: "/client-portal", icon: Home, key: "client-portal" },
        { title: "Squads", url: "/squads", icon: UserCog, key: "squads" },
        { title: "Ideias", url: "/ideas", icon: Lightbulb, key: "ideas" },
        { title: "Features", url: "/features", icon: Rocket, key: "features" },
        { title: "Aprovações", url: "/optimization-approvals", icon: CheckSquare, key: "optimization-approvals" },
      ],
    },
    {
      label: "Marketing",
      items: [
        { title: "Social Media", url: "/social-media", icon: Calendar, key: "social-media" },
        { title: "SM Insights", url: "/social-media-insights", icon: TrendingUp, key: "social-media-insights" },
        { title: "Anúncios", url: "/anuncios", icon: BarChart3, key: "anuncios" },
        { title: "Otimizações", url: "/optimizations", icon: Zap, key: "optimizations" },
      ],
    },
    {
      label: "Gestão",
      items: [
        { title: "Satisfação", url: "/client-satisfaction", icon: UserCheck, key: "client-satisfaction" },
        ...(isAdmin || (profile?.cargo === 'coordenador' && profile?.setor === 'administrativo') ? [
          { title: "Recrutamento", url: "/recruitment", icon: UserPlus, key: "recruitment" },
        ] : []),
        ...(isAdmin ? [
          { title: "Usuários", url: "/users", icon: Users, key: "users" },
          { title: "Uso de IA", url: "/ai-usage", icon: Brain, key: "ai-usage" },
        ] : []),
      ],
    },
  ];

  // ── System group (fixed at bottom of scroll area) ──
  const systemItems: NavItem[] = [
    ...(isAdmin ? [
      { title: "Configurar Páginas", url: "/page-settings", icon: Settings, key: "page-settings" },
      { title: "Webhook Docs", url: "/webhook-docs", icon: BookOpen, key: "webhook-docs" },
      { title: "Histórico", url: "/historico", icon: Activity, key: "historico" },
    ] : []),
    ...(isAdmin || profile?.cargo?.toLowerCase().startsWith('coordenador') ? [
      { title: "eKyte", url: "/ekyte", icon: Activity, key: "performance" },
      { title: "Usuários eKyte", url: "/users-ekyte", icon: UserCog, key: "users-ekyte" },
    ] : []),
    { title: "Insights Vendas", url: "/sales-team-insights", icon: Activity, key: "sales-team-insights" },
    { title: "Config. Otimizações", url: "/optimization-configs", icon: SlidersHorizontal, key: "optimization-configs" },
  ];

  // ── Visibility / permission filter ──
  const filterItems = (items: NavItem[]): NavItem[] =>
    items
      .filter(item => {
        const setting = pageSettingsMap[item.key];
        const isVisibleGlobally = setting ? setting.is_visible : true;
        if (!isVisibleGlobally) return false;
        if (isAdmin) return true;
        if (isClient) return true;
        if (!userPagePermission || userPagePermission.has_all_pages_access) return true;
        return userPagePermission.allowed_pages.includes(item.key);
      })
      .map(item => {
        const setting = pageSettingsMap[item.key];
        return { ...item, title: setting?.display_name || item.title };
      });

  const isActive = (url: string) => {
    if (url === "/") return currentPath === "/";
    return currentPath.startsWith(url);
  };

  // Check if any item in a group is active (to auto-open)
  const groupHasActive = (items: NavItem[]) => items.some(i => isActive(i.url));

  const renderItem = (item: NavItem) => (
    <SidebarMenuItem key={item.key}>
      <SidebarMenuButton asChild className="h-8 text-[13px] px-2">
        <NavLink
          to={item.url}
          end={item.url === "/"}
          className={({ isActive: active }) =>
            cn(
              "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition-all duration-200",
              active
                ? "bg-zinc-800/50 text-foreground font-medium"
                : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30"
            )
          }
        >
          <item.icon className="h-[18px] w-[18px] flex-shrink-0" />
          <span className={cn(
            "transition-all duration-200",
            collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100 w-auto"
          )}>{item.title}</span>
        </NavLink>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  const renderGroup = (group: NavGroup) => {
    const filtered = filterItems(group.items);
    if (filtered.length === 0) return null;
    const hasActive = groupHasActive(filtered);

    return (
      <Collapsible
        key={group.label}
        defaultOpen={group.defaultOpen || hasActive}
        className="mb-1"
      >
        <CollapsibleTrigger
          className={cn(
            "flex w-full items-center gap-1 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 hover:text-zinc-400 transition-colors cursor-pointer select-none",
            collapsed && "justify-center"
          )}
        >
          {!collapsed && (
            <>
              <ChevronRight className="h-3 w-3 transition-transform duration-200 [[data-state=open]>&]:rotate-90" />
              <span>{group.label}</span>
            </>
          )}
          {collapsed && <span className="w-5 h-px bg-zinc-700 rounded" />}
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenu className="space-y-px px-1.5">
            {filtered.map(renderItem)}
          </SidebarMenu>
        </CollapsibleContent>
      </Collapsible>
    );
  };

  // ── Client view ──
  if (isClient) {
    return (
      <Sidebar collapsible="icon" variant="floating">
        <SidebarContent className="sidebar-glass overflow-y-auto overflow-x-hidden">
          <SidebarHeader collapsed={collapsed} />
          <SidebarMenu className="space-y-px px-1.5 mt-2">
            {filterItems(clientItems).map(renderItem)}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="sidebar-glass">
          <FooterContent
            profile={profile}
            isAdmin={false}
            collapsed={collapsed}
            theme={theme}
            setTheme={setTheme}
            signOut={signOut}
            onManagePages={() => setShowPageSettings(true)}
          />
          <PageSettingsModal open={showPageSettings} onOpenChange={setShowPageSettings} />
        </SidebarFooter>
      </Sidebar>
    );
  }

  const filteredTop = filterItems(topItems);
  const filteredSystem = filterItems(systemItems);

  return (
    <Sidebar collapsible="icon" variant="floating">
      <SidebarContent className="sidebar-glass overflow-y-auto overflow-x-hidden">
        {/* Brand */}
        <SidebarHeader collapsed={collapsed} />

        {/* Top-level items */}
        <SidebarMenu className="space-y-px px-1.5 mt-1 mb-2">
          {filteredTop.map(renderItem)}
        </SidebarMenu>

        {/* Grouped sections */}
        <div className="flex-1 space-y-1">
          {groups.map(renderGroup)}
        </div>

        {/* System group */}
        {filteredSystem.length > 0 && (
          <Collapsible defaultOpen={groupHasActive(filteredSystem)} className="mb-2 mt-1">
            <CollapsibleTrigger
              className={cn(
                "flex w-full items-center gap-1 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 hover:text-zinc-400 transition-colors cursor-pointer select-none",
                collapsed && "justify-center"
              )}
            >
              {!collapsed && (
                <>
                  <ChevronRight className="h-3 w-3 transition-transform duration-200 [[data-state=open]>&]:rotate-90" />
                  <span>Sistema</span>
                </>
              )}
              {collapsed && <span className="w-5 h-px bg-zinc-700 rounded" />}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenu className="space-y-px px-1.5">
                {filteredSystem.map(renderItem)}
              </SidebarMenu>
            </CollapsibleContent>
          </Collapsible>
        )}
      </SidebarContent>

      <SidebarFooter className="sidebar-glass">
        <FooterContent
          profile={profile}
          isAdmin={isAdmin}
          collapsed={collapsed}
          theme={theme}
          setTheme={setTheme}
          signOut={signOut}
          onManagePages={() => setShowPageSettings(true)}
        />
        <PageSettingsModal open={showPageSettings} onOpenChange={setShowPageSettings} />
      </SidebarFooter>
    </Sidebar>
  );
}

// ── Sub-components ──

function SidebarHeader({ collapsed }: { collapsed: boolean }) {
  return (
    <div className="p-5 pb-3 flex items-center gap-2.5 overflow-hidden">
      <img
        src={v4Logo}
        alt="RedMind"
        className={cn(
          "flex-shrink-0 transition-all duration-300",
          collapsed ? "h-7 w-7 object-contain" : "h-8 w-auto"
        )}
      />
      <h2 className={cn(
        "font-bold text-lg tracking-tight text-foreground whitespace-nowrap transition-all duration-300",
        collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100 w-auto"
      )}>
        Red<span className="text-primary">Mind</span>
      </h2>
    </div>
  );
}

function FooterContent({
  profile,
  isAdmin,
  collapsed,
  theme,
  setTheme,
  signOut,
  onManagePages,
}: {
  profile: any;
  isAdmin: boolean;
  collapsed: boolean;
  theme: string | undefined;
  setTheme: (t: string) => void;
  signOut: () => void;
  onManagePages: () => void;
}) {
  return (
    <div className="p-3 space-y-0.5">
      <div className={cn(
        "mb-2 px-3 text-[11px] font-medium text-zinc-500 pt-2 transition-all duration-300",
        collapsed ? "opacity-0 h-0 overflow-hidden mb-0 pt-0" : "opacity-100"
      )}>
        {profile?.name || 'Usuário'}
      </div>
      {isAdmin && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onManagePages}
          className={cn(
            "w-full rounded-lg h-8 text-[13px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 transition-all duration-200",
            collapsed ? "justify-center" : "justify-start"
          )}
          title="Gerenciar Páginas"
        >
          <Settings className="h-[18px] w-[18px] flex-shrink-0" />
          <span className={cn(
            "ml-2 transition-all duration-200",
            collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100 w-auto"
          )}>Gerenciar Páginas</span>
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className={cn(
          "w-full rounded-lg h-8 text-[13px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 transition-all duration-200",
          collapsed ? "justify-center" : "justify-start"
        )}
        title={theme === "dark" ? "Modo claro" : "Modo escuro"}
      >
        {theme === "dark" ? (
          <Sun className="h-[18px] w-[18px] flex-shrink-0" />
        ) : (
          <Moon className="h-[18px] w-[18px] flex-shrink-0" />
        )}
        <span className={cn(
          "ml-2 transition-all duration-200",
          collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100 w-auto"
        )}>{theme === "dark" ? "Modo Claro" : "Modo Escuro"}</span>
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={signOut}
        className={cn(
          "w-full rounded-lg h-8 text-[13px] text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/30 transition-all duration-200",
          collapsed ? "justify-center" : "justify-start"
        )}
      >
        <LogOut className="h-[18px] w-[18px] flex-shrink-0" />
        <span className={cn(
          "ml-2 transition-all duration-200",
          collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100 w-auto"
        )}>Sair</span>
      </Button>
    </div>
  );
}
