import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card } from '@/components/ui/card';
import { Plus, Trash2, MoveUp, MoveDown, Settings2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { QuestionOption } from '@/types/optimization';

interface OptimizationConfigModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config?: any;
  onSuccess: () => void;
}

export function OptimizationConfigModal({
  open,
  onOpenChange,
  config,
  onSuccess,
}: OptimizationConfigModalProps) {
  const [title, setTitle] = useState('');
  const [platform, setPlatform] = useState<'Meta' | 'Google'>('Meta');
  const [isActive, setIsActive] = useState(true);
  const [steps, setSteps] = useState<any[]>([]);

  useEffect(() => {
    if (config) {
      setTitle(config.title);
      setPlatform(config.platform);
      setIsActive(config.is_active);
      setSteps(config.config_json?.steps || []);
    } else {
      setTitle('');
      setPlatform('Meta');
      setIsActive(true);
      setSteps([]);
    }
  }, [config, open]);

  const addStep = () => {
    setSteps([
      ...steps,
      {
        id: `step-${Date.now()}`,
        title: 'Nova Etapa',
        questions: [],
      },
    ]);
  };

  const removeStep = (index: number) => {
    setSteps(steps.filter((_, i) => i !== index));
  };

  const updateStep = (index: number, field: string, value: any) => {
    const newSteps = [...steps];
    newSteps[index] = { ...newSteps[index], [field]: value };
    setSteps(newSteps);
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const newSteps = [...steps];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newSteps[index], newSteps[targetIndex]] = [newSteps[targetIndex], newSteps[index]];
    setSteps(newSteps);
  };

  const addQuestion = (stepIndex: number) => {
    const newSteps = [...steps];
    newSteps[stepIndex].questions.push({
      id: `question-${Date.now()}`,
      label: 'Nova Pergunta',
      type: 'text',
      required: false,
    });
    setSteps(newSteps);
  };

  const removeQuestion = (stepIndex: number, questionIndex: number) => {
    const newSteps = [...steps];
    newSteps[stepIndex].questions = newSteps[stepIndex].questions.filter(
      (_: any, i: number) => i !== questionIndex
    );
    setSteps(newSteps);
  };

  const updateQuestion = (stepIndex: number, questionIndex: number, field: string, value: any) => {
    const newSteps = [...steps];
    newSteps[stepIndex].questions[questionIndex] = {
      ...newSteps[stepIndex].questions[questionIndex],
      [field]: value,
    };
    setSteps(newSteps);
  };

  const handleSubmit = async () => {
    if (!title || !platform || steps.length === 0) {
      toast({
        title: 'Campos obrigatórios',
        description: 'Preencha todos os campos e adicione pelo menos uma etapa.',
        variant: 'destructive',
      });
      return;
    }

    const configData = {
      title,
      platform,
      is_active: isActive,
      config_json: { steps },
    };

    console.log('Dados a serem salvos:', configData);

    try {
      if (config) {
        const { data, error } = await (supabase as any)
          .from('optimization_form_config')
          .update(configData)
          .eq('id', config.id)
          .select();

        if (error) {
          console.error('Erro de atualização:', error);
          toast({
            title: 'Erro ao atualizar',
            description: error.message || 'Não foi possível atualizar a configuração.',
            variant: 'destructive',
          });
          return;
        }

        console.log('Atualizado com sucesso:', data);
      } else {
        const { data, error } = await (supabase as any)
          .from('optimization_form_config')
          .insert(configData)
          .select()
          .maybeSingle();

        if (error) {
          console.error('Erro de inserção:', error);
          toast({
            title: 'Erro ao criar',
            description: error.message || 'Não foi possível criar a configuração.',
            variant: 'destructive',
          });
          return;
        }

        console.log('Criado com sucesso:', data);
      }

      toast({
        title: config ? 'Configuração atualizada' : 'Configuração criada',
        description: 'As alterações foram salvas com sucesso.',
      });

      onSuccess();
    } catch (error: any) {
      console.error('Erro ao salvar:', error);
      toast({
        title: 'Erro ao salvar',
        description: error?.message || 'Não foi possível salvar a configuração.',
        variant: 'destructive',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {config ? 'Editar Configuração' : 'Nova Configuração'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Título</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex: Formulário Meta Ads"
              />
            </div>

            <div>
              <Label>Plataforma</Label>
              <Select value={platform} onValueChange={(val: any) => setPlatform(val)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Meta">Meta Ads</SelectItem>
                  <SelectItem value="Google">Google Ads</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Switch checked={isActive} onCheckedChange={setIsActive} />
            <Label>Formulário Ativo</Label>
          </div>

          <div className="space-y-4">
            <div className="sticky top-0 z-10 bg-background pb-4 flex justify-between items-center border-b">
              <h3 className="text-lg font-semibold">Etapas do Formulário</h3>
              <Button onClick={addStep} size="sm">
                <Plus className="mr-2 h-4 w-4" />
                Adicionar Etapa
              </Button>
            </div>

            {steps.map((step, stepIndex) => (
              <Card key={stepIndex} className="p-4 space-y-4">
                <div className="flex justify-between items-start gap-4">
                  <div className="flex-1">
                    <Label>Título da Etapa</Label>
                    <Input
                      value={step.title}
                      onChange={(e) => updateStep(stepIndex, 'title', e.target.value)}
                      placeholder="Ex: Configurações de Campanha"
                    />
                  </div>
                  <div className="flex gap-2">
                    {stepIndex > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => moveStep(stepIndex, 'up')}
                      >
                        <MoveUp className="h-4 w-4" />
                      </Button>
                    )}
                    {stepIndex < steps.length - 1 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => moveStep(stepIndex, 'down')}
                      >
                        <MoveDown className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => removeStep(stepIndex)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="sticky top-16 z-10 bg-muted/50 backdrop-blur-sm py-2 flex justify-between items-center">
                    <Label className="text-sm">Perguntas</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => addQuestion(stepIndex)}
                    >
                      <Plus className="mr-2 h-3 w-3" />
                      Pergunta
                    </Button>
                  </div>

                  {step.questions?.map((question: any, questionIndex: number) => (
                    <Card key={questionIndex} className="p-3 bg-muted/50 space-y-2">
                      <div className="flex gap-2">
                        <div className="flex-1">
                          <Input
                            value={question.label}
                            onChange={(e) =>
                              updateQuestion(stepIndex, questionIndex, 'label', e.target.value)
                            }
                            placeholder="Texto da pergunta"
                            className="text-sm"
                          />
                        </div>
                        <Select
                          value={question.type}
                          onValueChange={(val) =>
                            updateQuestion(stepIndex, questionIndex, 'type', val)
                          }
                        >
                          <SelectTrigger className="w-32">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="text">Texto</SelectItem>
                            <SelectItem value="textarea">Texto Longo</SelectItem>
                            <SelectItem value="number">Número</SelectItem>
                            <SelectItem value="radio">Escolha Única</SelectItem>
                            <SelectItem value="select">Seleção</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeQuestion(stepIndex, questionIndex)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {question.type === 'radio' && (
                        <div className="space-y-2">
                          <Label className="text-xs">Opções com Lógica Condicional</Label>
                          {(Array.isArray(question.options) ? question.options : []).map((opt: string | QuestionOption, optIdx: number) => {
                            const option = typeof opt === 'string' ? { label: opt } : opt;
                            return (
                              <Card key={optIdx} className="p-2 bg-background space-y-2">
                                <div className="flex gap-2 items-start">
                                  <div className="flex-1">
                                    <Input
                                      value={option.label}
                                      onChange={(e) => {
                                        const newOptions = [...(question.options || [])];
                                        newOptions[optIdx] = { ...option, label: e.target.value };
                                        updateQuestion(stepIndex, questionIndex, 'options', newOptions);
                                      }}
                                      placeholder="Texto da opção"
                                      className="text-xs"
                                    />
                                  </div>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => {
                                      const newOptions = (question.options || []).filter((_: any, i: number) => i !== optIdx);
                                      updateQuestion(stepIndex, questionIndex, 'options', newOptions);
                                    }}
                                    className="h-8 px-2"
                                  >
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                  </Button>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <Select
                                    value={option.next_action?.type || 'none'}
                                    onValueChange={(val) => {
                                      const newOptions = [...(question.options || [])];
                                      if (val === 'none') {
                                        const { next_action, ...rest } = option;
                                        newOptions[optIdx] = rest;
                                      } else {
                                        newOptions[optIdx] = {
                                          ...option,
                                          next_action: { type: val as 'next_question' | 'next_step' }
                                        };
                                      }
                                      updateQuestion(stepIndex, questionIndex, 'options', newOptions);
                                    }}
                                  >
                                    <SelectTrigger className="text-xs h-8">
                                      <SelectValue placeholder="Ação" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="none">Próxima (padrão)</SelectItem>
                                      <SelectItem value="next_question">Ir para pergunta</SelectItem>
                                      <SelectItem value="next_step">Próxima etapa</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  {option.next_action?.type === 'next_question' && (
                                    <Select
                                      value={option.next_action.question_id || ''}
                                      onValueChange={(val) => {
                                        const newOptions = [...(question.options || [])];
                                        newOptions[optIdx] = {
                                          ...option,
                                          next_action: { ...option.next_action!, question_id: val }
                                        };
                                        updateQuestion(stepIndex, questionIndex, 'options', newOptions);
                                      }}
                                    >
                                      <SelectTrigger className="text-xs h-8">
                                        <SelectValue placeholder="Pergunta" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {step.questions
                                          .filter((_: any, idx: number) => idx !== questionIndex)
                                          .map((q: any, idx: number) => (
                                            <SelectItem key={q.id} value={q.id}>
                                              {q.label || `Pergunta ${idx + 1}`}
                                            </SelectItem>
                                          ))}
                                      </SelectContent>
                                    </Select>
                                  )}
                                </div>
                              </Card>
                            );
                          })}
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              const newOptions = [...(question.options || []), { label: 'Nova opção' }];
                              updateQuestion(stepIndex, questionIndex, 'options', newOptions);
                            }}
                            className="w-full text-xs h-8"
                          >
                            <Plus className="h-3 w-3 mr-1" />
                            Adicionar Opção
                          </Button>
                        </div>
                      )}

                      {question.type === 'select' && (
                        <Textarea
                          value={Array.isArray(question.options) 
                            ? question.options.map((o: any) => typeof o === 'string' ? o : o.label).join('\n') 
                            : ''}
                          onChange={(e) =>
                            updateQuestion(
                              stepIndex,
                              questionIndex,
                              'options',
                              e.target.value.split('\n').filter(Boolean)
                            )
                          }
                          placeholder="Uma opção por linha"
                          className="text-sm"
                          rows={3}
                        />
                      )}

                      {/* Next Action for non-radio questions */}
                      {question.type !== 'radio' && (
                        <div className="space-y-2 p-2 border rounded-md bg-background">
                          <Label className="text-xs">Após responder, ir para:</Label>
                          <Select
                            value={question.next_step_action || 'next'}
                            onValueChange={(val) =>
                              updateQuestion(stepIndex, questionIndex, 'next_step_action', val)
                            }
                          >
                            <SelectTrigger className="text-xs h-8">
                              <SelectValue placeholder="Próxima (padrão)" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="next">Próxima pergunta (padrão)</SelectItem>
                              <SelectItem value="next_step">Próxima etapa</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <Switch
                          checked={question.required || false}
                          onCheckedChange={(val) =>
                            updateQuestion(stepIndex, questionIndex, 'required', val)
                          }
                        />
                        <Label className="text-xs">Obrigatória</Label>
                      </div>
                    </Card>
                  ))}
                </div>
              </Card>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button onClick={handleSubmit}>Salvar</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
