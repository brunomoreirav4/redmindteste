import { PageSettingsManager } from "@/components/PageSettingsManager";

const PageSettings = () => {
  return (
    <div className="container mx-auto py-10 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="mb-10 space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/50">
            Administração
          </p>
          <h1 className="text-2xl font-bold tracking-tight">Configurações de Páginas</h1>
          <p className="text-sm text-muted-foreground/60">
            Gerencie a visibilidade e os nomes das páginas do sistema
          </p>
        </div>
        <PageSettingsManager />
      </div>
    </div>
  );
};

export default PageSettings;
