import React, { Suspense, lazy } from "react";
import { useProfile } from "@/hooks/useProfile";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "next-themes";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { useAuth } from "@/hooks/useAuth";
import { useCurrentUserPagePermission } from "@/hooks/useUserPagePermissions";
import { Loader2 } from "lucide-react";

// Lazy-loaded pages
const Index = lazy(() => import("./pages/Index"));
const ClientDetails = lazy(() => import("./pages/ClientDetails"));
const Auth = lazy(() => import("./pages/Auth"));
const Users = lazy(() => import("./pages/Users"));
const Ideas = lazy(() => import("./pages/Ideas"));
const Leads = lazy(() => import("./pages/Leads"));
const LeadDetails = lazy(() => import("./pages/LeadDetails"));
const Sales = lazy(() => import("./pages/Sales"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Monetizacao = lazy(() => import("./pages/Monetizacao"));
const Churn = lazy(() => import("./pages/Churn"));
const Features = lazy(() => import("./pages/Features"));
const Historico = lazy(() => import("./pages/Historico"));
const SocialMedia = lazy(() => import("./pages/SocialMedia"));
const CalendarShare = lazy(() => import("./pages/CalendarShare"));
const ClientDashboard = lazy(() => import("./pages/ClientDashboard"));
const KickoffPublicForm = lazy(() => import("./pages/KickoffPublicForm"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ClientPortal = lazy(() => import("./pages/ClientPortal"));
const PageSettings = lazy(() => import("./pages/PageSettings"));
const Optimizations = lazy(() => import("./pages/Optimizations"));
const OptimizationHistory = lazy(() => import("./pages/OptimizationHistory"));
const OptimizationConfigs = lazy(() => import("./pages/OptimizationConfigs"));
const OptimizationApprovals = lazy(() => import("./pages/OptimizationApprovals"));
const Recruitment = lazy(() => import("./pages/Recruitment"));
const MetaAds = lazy(() => import("./pages/MetaAds"));
const GoogleAds = lazy(() => import("./pages/GoogleAds"));
const Anuncios = lazy(() => import("./pages/Anuncios"));
const ClientSatisfaction = lazy(() => import("./pages/ClientSatisfaction"));
const Squads = lazy(() => import("./pages/Squads"));
const Receita = lazy(() => import("./pages/Receita"));
const AIUsageManagement = lazy(() => import("./pages/AIUsageManagement"));
const WebhookLogs = lazy(() => import("./pages/WebhookLogs"));
const WebhookDocs = lazy(() => import("./pages/WebhookDocs"));
const SocialMediaInsights = lazy(() => import("./pages/SocialMediaInsights"));
const SalesTeamInsights = lazy(() => import("./pages/SalesTeamInsights"));
const PerformanceAnalysis = lazy(() => import("./pages/PerformanceAnalysis"));
const EkyteUsers = lazy(() => import("./pages/EkyteUsers"));
const EkyteApiDocs = lazy(() => import("./pages/EkyteApiDocs"));
const ApiClientesDocs = lazy(() => import("./pages/ApiClientesDocs"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2,
      gcTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
    },
  },
});

const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <Loader2 className="h-8 w-8 animate-spin text-primary/50" />
  </div>
);

const AppContent = () => {
  const { isAdmin, isClient } = useAuth();
  const { data: profile } = useProfile();
  const { data: userPagePermission } = useCurrentUserPagePermission();
  
  const isCoordAdm = profile?.cargo === 'coordenador' && profile?.setor === 'administrativo';
  
  if (isClient && !isAdmin) {
    return <Navigate to="/client-portal" replace />;
  }

  const canAccessByPermission = (pageKey: string) => {
    if (isAdmin) return true;
    if (!userPagePermission) return true;
    if (userPagePermission.has_all_pages_access) return true;
    return (userPagePermission.allowed_pages || []).includes(pageKey);
  };
  
  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 flex items-center justify-between bg-background/60 backdrop-blur-xl backdrop-saturate-150 sticky top-0 z-30 px-8 mx-4 mt-3 squircle border border-border/10">
          <SidebarTrigger className="ml-0" />
          <UserProfileMenu />
        </header>
        <main className="flex-1 overflow-y-auto px-8 py-6">
          <Suspense fallback={<PageLoader />}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/leads" element={<Leads />} />
              <Route path="/leads/:leadId" element={<LeadDetails />} />
              <Route path="/clients" element={<Index />} />
              <Route path="/clients/:clientId" element={<ClientDetails />} />
              <Route path="/sales" element={<Sales />} />
              <Route path="/sales-team-insights" element={<SalesTeamInsights />} />
              <Route path="/ideas" element={<Ideas />} />
              <Route path="/monetizacao" element={<Monetizacao />} />
              <Route path="/churn" element={<Churn />} />
              <Route path="/receita" element={<Receita />} />
              <Route path="/features" element={<Features />} />
              <Route path="/social-media" element={<SocialMedia />} />
              <Route path="/social-media-insights" element={<SocialMediaInsights />} />
              <Route path="/users" element={
                canAccessByPermission('users') ? <Users /> : <Navigate to="/" replace />
              } />
              <Route path="/historico" element={
                isAdmin ? <Historico /> : <Navigate to="/" replace />
              } />
              <Route path="/page-settings" element={
                isAdmin ? <PageSettings /> : <Navigate to="/" replace />
              } />
              <Route path="/optimizations" element={<Optimizations />} />
              <Route path="/optimization-history" element={<OptimizationHistory />} />
              <Route path="/optimization-approvals" element={<OptimizationApprovals />} />
              <Route path="/optimization-configs" element={
                isAdmin ? <OptimizationConfigs /> : <Navigate to="/" replace />
              } />
              <Route path="/recruitment" element={
                (isAdmin || isCoordAdm) ? <Recruitment /> : <Navigate to="/" replace />
              } />
              <Route path="/anuncios" element={<Anuncios />} />
              <Route path="/meta-ads" element={<MetaAds />} />
              <Route path="/google-ads" element={<GoogleAds />} />
              <Route path="/client-satisfaction" element={<ClientSatisfaction />} />
              <Route path="/squads" element={<Squads />} />
              <Route path="/ai-usage" element={
                isAdmin ? <AIUsageManagement /> : <Navigate to="/" replace />
              } />
              <Route path="/webhook-logs" element={<WebhookLogs />} />
              <Route path="/webhook-docs" element={<WebhookDocs />} />
              <Route path="/ekyte" element={<PerformanceAnalysis />} />
              <Route path="/users-ekyte" element={
                (isAdmin || isCoordAdm) ? <EkyteUsers /> : <Navigate to="/" replace />
              } />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </div>
    </div>
  );
};

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <SidebarProvider>
            <div className="min-h-screen flex w-full">
              <div className="flex-1 w-full">
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    <Route path="/auth" element={<Auth />} />
                    <Route path="/api/ekyte-docs" element={<EkyteApiDocs />} />
                    <Route path="/api-clientes" element={<ApiClientesDocs />} />
                    <Route path="/calendar-share/:token" element={<CalendarShare />} />
                    <Route path="/kickoff/public/:clientId" element={<KickoffPublicForm />} />
                    <Route path="/client-portal" element={
                      <ProtectedRoute>
                        <ClientPortal />
                      </ProtectedRoute>
                    } />
                    <Route path="/social-media" element={
                      <ProtectedRoute>
                        <SocialMedia />
                      </ProtectedRoute>
                    } />
                    <Route path="/client-dashboard" element={
                      <ProtectedRoute>
                        <ClientDashboard />
                      </ProtectedRoute>
                    } />
                    <Route path="/*" element={
                      <ProtectedRoute>
                        <AppContent />
                      </ProtectedRoute>
                    } />
                  </Routes>
                </Suspense>
              </div>
            </div>
          </SidebarProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
