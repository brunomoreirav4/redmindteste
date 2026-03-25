import { useState } from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/AppSidebar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { RefreshCw, Users, Search, EyeOff, Lock, Copy, Check } from 'lucide-react';
import { useEkyteUsers, type EkyteUser } from '@/hooks/useEkyteUsers';
import { toast } from 'sonner';

function EditableCell({ value, prefix, suffix, onSave, type = 'number', step, min, className = '', hidden = false }: {
  value: number; prefix?: string; suffix?: string;
  onSave: (v: number) => void; type?: string; step?: string; min?: string; className?: string; hidden?: boolean;
}) {
  const [localValue, setLocalValue] = useState(String(value));
  const [dirty, setDirty] = useState(false);

  const handleBlur = () => {
    const num = parseFloat(localValue) || 0;
    if (num !== value) onSave(num);
    setDirty(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
  };

  if (hidden) {
    return (
      <div className="flex items-center gap-1.5">
        {prefix && <span className="text-muted-foreground/60 text-xs">{prefix}</span>}
        <span className="text-sm text-muted-foreground/40 tracking-[0.25em] select-none">••••••</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      {prefix && <span className="text-muted-foreground/60 text-xs">{prefix}</span>}
      <Input
        type={type}
        step={step || '0.01'}
        min={min || '0'}
        value={localValue}
        onChange={e => { setLocalValue(e.target.value); setDirty(true); }}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={`w-28 h-8 text-sm bg-muted/30 border-border/30 ${dirty ? 'border-primary ring-1 ring-primary/20' : ''} ${className}`}
      />
      {suffix && <span className="text-muted-foreground/60 text-xs">{suffix}</span>}
    </div>
  );
}

function CopyableId({ id }: { id: string }) {
  const [copied, setCopied] = useState(false);
  const abbreviated = id.length > 10 ? `${id.slice(0, 5)}…${id.slice(-4)}` : id;

  const handleCopy = () => {
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground/50 hover:text-muted-foreground transition-colors group"
      title={id}
    >
      <span>{abbreviated}</span>
      {copied
        ? <Check className="h-3 w-3 text-emerald-500" />
        : <Copy className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
      }
    </button>
  );
}

const SALARY_PASSWORD = 'Goto200k@';

export default function EkyteUsers() {
  const { users, isLoading, isSyncing, syncUsers, updateMonthlySalary, updatePlannedHours, toggleActive } = useEkyteUsers();
  const [search, setSearch] = useState('');
  const [showInactive, setShowInactive] = useState(false);
  const [salaryUnlocked, setSalaryUnlocked] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');

  const handleUnlockSalary = () => {
    if (passwordInput === SALARY_PASSWORD) {
      setSalaryUnlocked(true);
      setShowPasswordModal(false);
      setPasswordInput('');
      toast.success('Salários desbloqueados.');
    } else {
      toast.error('Senha incorreta.');
      setPasswordInput('');
    }
  };

  const filtered = users.filter(u => {
    if (!showInactive && !u.is_active) return false;
    if (search) {
      const q = search.toLowerCase();
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.ekyte_id.includes(q);
    }
    return true;
  });

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background">
        <AppSidebar />
        <main className="flex-1 px-8 py-6 space-y-6 max-w-full overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Usuários eKyte</h1>
                <p className="text-sm text-muted-foreground/70">
                  Gerencie custo mensal, carga horária prevista e status dos investidores sincronizados do eKyte
                </p>
              </div>
            </div>
            <Button onClick={syncUsers} disabled={isSyncing} variant="outline" size="sm" className="gap-2 rounded-xl">
              <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
              {isSyncing ? 'Sincronizando...' : 'Sincronizar com eKyte'}
            </Button>
          </div>

          {/* Filters bar */}
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground/50" />
              <Input
                placeholder="Buscar por nome, email ou ID..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10 rounded-xl bg-muted/20 border-border/30"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-muted-foreground/70 cursor-pointer select-none">
              <Switch checked={showInactive} onCheckedChange={setShowInactive} />
              Mostrar inativos
            </label>
            <Badge variant="secondary" className="rounded-lg font-normal">
              {filtered.length} usuário{filtered.length !== 1 ? 's' : ''}
            </Badge>
            <div className="flex-1" />
            <Button
              variant={salaryUnlocked ? "secondary" : "outline"}
              size="sm"
              className="gap-2 rounded-xl"
              onClick={() => {
                if (salaryUnlocked) {
                  setSalaryUnlocked(false);
                } else {
                  setShowPasswordModal(true);
                }
              }}
            >
              {salaryUnlocked ? <EyeOff className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
              {salaryUnlocked ? 'Ocultar Salários' : 'Ver Salários'}
            </Button>
          </div>

          {/* Data Table */}
          <div className="rounded-2xl bg-card border border-border/30 overflow-hidden">
            <ScrollArea className="w-full">
              <table className="w-full text-sm" style={{ minWidth: '960px' }}>
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="text-left px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '200px', minWidth: '200px' }}>
                      Nome
                    </th>
                    <th className="text-left px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '260px', minWidth: '250px' }}>
                      Email
                    </th>
                    <th className="text-left px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '120px', minWidth: '100px' }}>
                      ID
                    </th>
                    <th className="text-right px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '180px', minWidth: '160px' }}>
                      <div className="flex items-center justify-end gap-1.5">
                        Salário Mensal
                        {!salaryUnlocked && <Lock className="h-3 w-3" />}
                      </div>
                    </th>
                    <th className="text-right px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '140px', minWidth: '120px' }}>
                      Horas Prev.
                    </th>
                    <th className="text-right px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '140px', minWidth: '120px' }}>
                      Custo/Hora
                    </th>
                    <th className="text-center px-5 py-3.5 font-medium text-muted-foreground/70 text-xs uppercase tracking-wider" style={{ width: '80px', minWidth: '70px' }}>
                      Ativo
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/20">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-16 text-muted-foreground/50">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-muted-foreground/30" />
                        Carregando...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-16 text-muted-foreground/50">
                        {users.length === 0
                          ? 'Nenhum usuário sincronizado. Clique em "Sincronizar com eKyte" para começar.'
                          : 'Nenhum usuário encontrado com os filtros atuais.'}
                      </td>
                    </tr>
                  ) : (
                    filtered.map(user => {
                      const plannedRate = user.planned_monthly_hours > 0
                        ? (user.monthly_salary / user.planned_monthly_hours)
                        : 0;
                      return (
                        <tr
                          key={user.id}
                          className={`hover:bg-muted/20 transition-colors ${!user.is_active ? 'opacity-40' : ''}`}
                        >
                          <td className="px-5 py-4">
                            <span className="font-medium text-foreground">{user.name}</span>
                          </td>
                          <td className="px-5 py-4">
                            <span className="text-muted-foreground truncate block max-w-[240px]" title={user.email}>
                              {user.email}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <CopyableId id={user.ekyte_id} />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end">
                              <EditableCell
                                value={user.monthly_salary}
                                prefix="R$"
                                hidden={!salaryUnlocked}
                                onSave={(v) => updateMonthlySalary.mutate({ id: user.id, monthly_salary: v })}
                              />
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end">
                              <EditableCell
                                value={user.planned_monthly_hours}
                                suffix="h"
                                step="1"
                                min="1"
                                onSave={(v) => updatePlannedHours.mutate({ id: user.id, planned_monthly_hours: Math.round(v) })}
                              />
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right">
                            {salaryUnlocked ? (
                              <span className="text-xs font-mono text-muted-foreground/70 tabular-nums">
                                R$ {plannedRate.toFixed(2)}/h
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground/30 tracking-[0.25em] select-none">••••••</span>
                            )}
                          </td>
                          <td className="px-5 py-4 text-center">
                            <Switch
                              checked={user.is_active}
                              onCheckedChange={checked => toggleActive.mutate({ id: user.id, is_active: checked })}
                            />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </div>
        </main>
      </div>

      {/* Password Modal */}
      <Dialog open={showPasswordModal} onOpenChange={setShowPasswordModal}>
        <DialogContent className="max-w-sm rounded-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lock className="h-5 w-5 text-primary" />
              Desbloquear Salários
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground/70">
              Insira a senha para visualizar e editar os valores salariais.
            </p>
            <Input
              type="password"
              placeholder="Senha..."
              value={passwordInput}
              onChange={e => setPasswordInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleUnlockSalary(); }}
              className="rounded-xl"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" className="rounded-xl" onClick={() => { setShowPasswordModal(false); setPasswordInput(''); }}>
                Cancelar
              </Button>
              <Button className="rounded-xl" onClick={handleUnlockSalary}>
                Desbloquear
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  );
}
