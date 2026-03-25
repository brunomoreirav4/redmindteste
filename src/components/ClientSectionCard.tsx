import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface ClientSectionCardProps {
  icon: LucideIcon;
  title: string;
  subtitle: string;
  onClick: () => void;
  className?: string;
}

export const ClientSectionCard = ({ icon: Icon, title, subtitle, onClick, className }: ClientSectionCardProps) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group relative flex flex-col items-start gap-3 p-6 rounded-2xl",
        "bg-card/60 backdrop-blur-sm",
        "border border-border/10 hover:border-primary/20",
        "transition-all duration-300 ease-out",
        "hover:scale-[1.03] hover:shadow-elevated",
        "text-left cursor-pointer w-full",
        className
      )}
    >
      <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary/8 group-hover:bg-primary/14 transition-colors duration-300">
        <Icon className="w-5 h-5 text-primary/70 group-hover:text-primary transition-colors duration-300" strokeWidth={1.5} />
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-foreground tracking-tight">{title}</h3>
        <p className="text-xs text-muted-foreground/60 leading-relaxed">{subtitle}</p>
      </div>
    </button>
  );
};
