import { SocialMediaDashboard } from "@/components/SocialMediaDashboard";
import { SocialMediaCalendar } from "@/components/SocialMediaCalendar";
import { useAuth } from "@/hooks/useAuth";
import { useClientAuth } from "@/hooks/useClientAuth";

export default function SocialMedia() {
  const { isClient: isClientAuth, clientId: authClientId } = useAuth();
  const { isClient: isClientLinked, clientData } = useClientAuth();
  const isClient = isClientAuth || isClientLinked;
  const clientId = authClientId || clientData?.client_id;

  if (isClient) {
    return (
      <div className="container mx-auto py-8 space-y-6">
        <div className="space-y-1">
          <p className="text-[11px] font-medium text-muted-foreground/50 uppercase tracking-[0.08em]">Conteúdo</p>
          <h1 className="text-[2rem] font-extrabold tracking-[-0.03em] leading-[1.1] text-foreground">Social Media</h1>
          <p className="text-sm text-muted-foreground/60 font-normal">Visualização do calendário do seu projeto</p>
        </div>
        <SocialMediaCalendar clientId={clientId || undefined} readOnly />
      </div>
    );
  }

  return <SocialMediaDashboard />;
}