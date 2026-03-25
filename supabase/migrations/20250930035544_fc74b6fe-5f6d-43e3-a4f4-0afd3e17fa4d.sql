-- Create table for storing Ekyte tasks
CREATE TABLE public.ekyte_tasks (
  id BIGINT NOT NULL PRIMARY KEY,
  nome TEXT NOT NULL,
  workspace TEXT NOT NULL,
  responsavel TEXT NOT NULL,
  data_entrega DATE,
  data_conclusao DATE,
  status TEXT NOT NULL,
  status_id INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ekyte_tasks ENABLE ROW LEVEL SECURITY;

-- Create policies for viewing tasks
CREATE POLICY "Todos podem visualizar tarefas do Ekyte" 
ON public.ekyte_tasks 
FOR SELECT 
USING (true);

-- Create policies for managing tasks (admin/editor only)
CREATE POLICY "Admins e editores podem gerenciar tarefas do Ekyte" 
ON public.ekyte_tasks 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_ekyte_tasks_updated_at
BEFORE UPDATE ON public.ekyte_tasks
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better performance
CREATE INDEX idx_ekyte_tasks_status ON public.ekyte_tasks(status_id);
CREATE INDEX idx_ekyte_tasks_workspace ON public.ekyte_tasks(workspace);
CREATE INDEX idx_ekyte_tasks_responsavel ON public.ekyte_tasks(responsavel);