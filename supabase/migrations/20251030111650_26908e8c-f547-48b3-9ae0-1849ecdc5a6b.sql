-- Adicionar campos de aprovação na tabela optimization_submissions
ALTER TABLE public.optimization_submissions
ADD COLUMN approver_id uuid REFERENCES auth.users(id),
ADD COLUMN approval_status text NOT NULL DEFAULT 'Pendente',
ADD COLUMN rejection_reason text,
ADD COLUMN approved_at timestamp with time zone;

-- Adicionar índice para melhorar performance de consultas de aprovação
CREATE INDEX idx_optimization_submissions_approver 
ON public.optimization_submissions(approver_id, approval_status);

-- Adicionar constraint para garantir que rejection_reason existe quando reprovado
ALTER TABLE public.optimization_submissions
ADD CONSTRAINT check_rejection_reason 
CHECK (
  (approval_status = 'Reprovado' AND rejection_reason IS NOT NULL) OR 
  (approval_status != 'Reprovado')
);