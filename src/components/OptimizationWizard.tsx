import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useOptimizationConfigs } from '@/hooks/useOptimizations';
import { useClients } from '@/hooks/useClients';
import { useUsers } from '@/hooks/useUsers';
import { useAuth } from '@/hooks/useAuth';
import { OptimizationQuestion, OptimizationStep, QuestionOption } from '@/types/optimization';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { toast } from 'sonner';

interface OptimizationWizardProps {
  platform: 'Meta' | 'Google';
  configId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (data: { 
    client_id: string; 
    platform: 'Meta' | 'Google'; 
    optimization_data: Record<string, any>;
    approver_id?: string;
  }) => void;
}

export const OptimizationWizard = ({ platform, configId, open, onOpenChange, onSubmit }: OptimizationWizardProps) => {
  const { data: configs } = useOptimizationConfigs();
  const config = configs?.find(c => c.id === configId);
  const { data: clients } = useClients();
  const { user } = useAuth();
  const { data: users } = useUsers();
  
  const [currentStepIndex, setCurrentStepIndex] = useState(-1); // -1 = initial step
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedClient, setSelectedClient] = useState<string>('');
  const [selectedApprover, setSelectedApprover] = useState<string>('');
  const [formData, setFormData] = useState<Record<string, any>>({});

  const steps = config?.config_json?.steps || [];
  
  const shouldShowQuestion = (question: OptimizationQuestion): boolean => {
    if (!question.condition) return true;
    return formData[question.condition.field] === question.condition.value;
  };
  
  const currentStep = currentStepIndex >= 0 ? steps[currentStepIndex] : null;
  const visibleQuestions = currentStep?.questions.filter(shouldShowQuestion) || [];
  const currentQuestion = visibleQuestions[currentQuestionIndex];

  const handleFieldChange = (fieldId: string, value: any) => {
    setFormData(prev => ({ ...prev, [fieldId]: value }));
  };

  const isCurrentQuestionValid = (): boolean => {
    if (!currentQuestion) return true;
    return !currentQuestion.required || !!formData[currentQuestion.id];
  };

  const handleNext = () => {
    if (currentStepIndex === -1) {
      setCurrentStepIndex(0);
      setCurrentQuestionIndex(0);
      return;
    }

    // Check for next_step_action on non-radio questions
    if (currentQuestion?.next_step_action === 'next_step') {
      // Jump to next step
      if (currentStepIndex < steps.length - 1) {
        setCurrentStepIndex(prev => prev + 1);
        setCurrentQuestionIndex(0);
        return;
      } else {
        handleSubmit();
        return;
      }
    }

    // Check for branching logic on current question
    if (currentQuestion?.type === 'radio' && currentQuestion.options) {
      const currentValue = formData[currentQuestion.id];
      const selectedOption = currentQuestion.options.find(opt => 
        typeof opt === 'object' && opt.label === currentValue
      ) as QuestionOption | undefined;

      if (selectedOption?.next_action) {
        if (selectedOption.next_action.type === 'next_step') {
          // Move to next step
          setCurrentStepIndex(prev => prev + 1);
          setCurrentQuestionIndex(0);
          return;
        } else if (selectedOption.next_action.type === 'next_question' && selectedOption.next_action.question_id) {
          // Jump to specific question
          const targetQuestionIndex = visibleQuestions.findIndex(q => q.id === selectedOption.next_action.question_id);
          if (targetQuestionIndex !== -1) {
            setCurrentQuestionIndex(targetQuestionIndex);
            return;
          }
        }
      }
    }

    // Default sequential navigation
    if (currentQuestionIndex < visibleQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else if (currentStepIndex < steps.length - 1) {
      // Move to next step
      setCurrentStepIndex(prev => prev + 1);
      setCurrentQuestionIndex(0);
    } else {
      handleSubmit();
    }
  };

  const handleBack = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    } else if (currentStepIndex > 0) {
      setCurrentStepIndex(prev => prev - 1);
      const prevStep = steps[currentStepIndex - 1];
      const prevVisibleQuestions = prevStep.questions.filter(shouldShowQuestion);
      setCurrentQuestionIndex(prevVisibleQuestions.length - 1);
    } else if (currentStepIndex === 0) {
      setCurrentStepIndex(-1);
      setCurrentQuestionIndex(0);
    }
  };

  const handleSubmit = () => {
    if (!user?.id) {
      toast.error('Usuário não autenticado');
      return;
    }

    // Build payload with top-level responsible_user_id
    const submissionData: any = {
      client_id: selectedClient,
      platform,
      responsible_user_id: user.id,
      optimization_data: {
        ...formData,
      },
    };

    // Only add approver_id if it's actually selected and not empty
    if (selectedApprover && selectedApprover.trim() !== '') {
      submissionData.approver_id = selectedApprover;
    }

    onSubmit(submissionData);

    // Reset form
    setCurrentStepIndex(-1);
    setCurrentQuestionIndex(0);
    setSelectedClient('');
    setSelectedApprover('');
    setFormData({});
    onOpenChange(false);
  };

  const renderQuestion = (question: OptimizationQuestion) => {
    if (!shouldShowQuestion(question)) return null;

    const value = formData[question.id] || '';
    const getOptionLabel = (opt: string | QuestionOption) => typeof opt === 'string' ? opt : opt.label;

    return (
      <div key={question.id} className="space-y-2">
        <Label htmlFor={question.id}>
          {question.label}
          {question.required && <span className="text-destructive ml-1">*</span>}
        </Label>
        
        {question.type === 'text' && (
          <Input
            id={question.id}
            value={value}
            onChange={(e) => handleFieldChange(question.id, e.target.value)}
          />
        )}

        {question.type === 'textarea' && (
          <Textarea
            id={question.id}
            value={value}
            onChange={(e) => handleFieldChange(question.id, e.target.value)}
            rows={4}
          />
        )}

        {question.type === 'number' && (
          <Input
            id={question.id}
            type="number"
            value={value}
            onChange={(e) => handleFieldChange(question.id, e.target.value)}
          />
        )}

        {question.type === 'radio' && question.options && (
          <RadioGroup
            value={value}
            onValueChange={(val) => handleFieldChange(question.id, val)}
          >
            {question.options.map((option, idx) => {
              const optLabel = getOptionLabel(option);
              return (
                <div key={idx} className="flex items-center space-x-2">
                  <RadioGroupItem value={optLabel} id={`${question.id}-${idx}`} />
                  <Label htmlFor={`${question.id}-${idx}`}>{optLabel}</Label>
                </div>
              );
            })}
          </RadioGroup>
        )}

        {question.type === 'select' && question.options && (
          <Select value={value} onValueChange={(val) => handleFieldChange(question.id, val)}>
            <SelectTrigger>
              <SelectValue placeholder="Selecione uma opção" />
            </SelectTrigger>
            <SelectContent>
              {question.options.map((option, idx) => {
                const optLabel = getOptionLabel(option);
                return (
                  <SelectItem key={idx} value={optLabel}>
                    {optLabel}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {currentStepIndex === -1 
              ? `Nova Otimização - ${platform} Ads`
              : `${currentStep?.title} - Pergunta ${currentQuestionIndex + 1}/${visibleQuestions.length} (Etapa ${currentStepIndex + 1}/${steps.length})`
            }
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {currentStepIndex === -1 ? (
            <div className="space-y-4">
              <div>
                <Label htmlFor="client">
                  Cliente <span className="text-destructive">*</span>
                </Label>
                <Select value={selectedClient} onValueChange={setSelectedClient}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o cliente" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients?.map(client => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="approver">
                  Aprovador da Otimização
                </Label>
                <Select value={selectedApprover} onValueChange={setSelectedApprover}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o aprovador (opcional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {users?.map(user => (
                      <SelectItem key={user.id} value={user.user_id}>
                        {user.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : currentQuestion ? (
            <div className="space-y-4">
              {renderQuestion(currentQuestion)}
            </div>
          ) : null}
        </div>

        <div className="flex justify-between">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            disabled={currentStepIndex === -1}
          >
            <ChevronLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>

          <Button
            type="button"
            onClick={handleNext}
            disabled={currentStepIndex === -1 ? !selectedClient : !isCurrentQuestionValid()}
          >
            {currentStepIndex === steps.length - 1 && currentQuestionIndex === visibleQuestions.length - 1 ? 'Finalizar' : 'Próximo'}
            {!(currentStepIndex === steps.length - 1 && currentQuestionIndex === visibleQuestions.length - 1) && <ChevronRight className="w-4 h-4 ml-2" />}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
