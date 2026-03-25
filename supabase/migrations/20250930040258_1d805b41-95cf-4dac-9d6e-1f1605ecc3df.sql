-- Create table for Ekyte workspaces
CREATE TABLE public.ekyte_workspaces (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  nome TEXT NOT NULL UNIQUE,
  descricao TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.ekyte_workspaces ENABLE ROW LEVEL SECURITY;

-- Create policies for viewing workspaces
CREATE POLICY "Todos podem visualizar workspaces" 
ON public.ekyte_workspaces 
FOR SELECT 
USING (true);

-- Create policies for managing workspaces (admin/editor only)
CREATE POLICY "Admins e editores podem gerenciar workspaces" 
ON public.ekyte_workspaces 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'editor'::app_role));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_ekyte_workspaces_updated_at
BEFORE UPDATE ON public.ekyte_workspaces
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add workspace reference to clients table
ALTER TABLE public.clients 
ADD COLUMN ekyte_workspace_id UUID REFERENCES public.ekyte_workspaces(id);

-- Create index for better performance
CREATE INDEX idx_clients_ekyte_workspace ON public.clients(ekyte_workspace_id);