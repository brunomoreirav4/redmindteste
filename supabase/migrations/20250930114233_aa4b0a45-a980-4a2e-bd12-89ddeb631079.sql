-- Adicionar CPF para usuários (unique)
ALTER TABLE public.profiles ADD COLUMN cpf TEXT;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_cpf_unique UNIQUE (cpf);

-- Adicionar CNPJ para clientes (unique)
ALTER TABLE public.clients ADD COLUMN cnpj TEXT;
ALTER TABLE public.clients ADD CONSTRAINT clients_cnpj_unique UNIQUE (cnpj);

-- Criar tabela para playbooks
CREATE TABLE public.playbooks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL,
  conteudo JSONB,
  created_by UUID REFERENCES auth.users(id) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  is_public BOOLEAN DEFAULT false,
  tags TEXT[]
);

-- Enable RLS
ALTER TABLE public.playbooks ENABLE ROW LEVEL SECURITY;

-- Create policies for playbooks
CREATE POLICY "Usuários podem ver playbooks públicos ou próprios" 
ON public.playbooks 
FOR SELECT 
USING (is_public = true OR auth.uid() = created_by);

CREATE POLICY "Usuários podem criar seus próprios playbooks" 
ON public.playbooks 
FOR INSERT 
WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Usuários podem atualizar seus próprios playbooks" 
ON public.playbooks 
FOR UPDATE 
USING (auth.uid() = created_by);

CREATE POLICY "Usuários podem deletar seus próprios playbooks" 
ON public.playbooks 
FOR DELETE 
USING (auth.uid() = created_by);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_playbooks_updated_at
BEFORE UPDATE ON public.playbooks
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Dados de exemplo para playbooks
INSERT INTO public.playbooks (titulo, conteudo, created_by, is_public, tags) VALUES
('Onboarding de Novos Clientes', '{"type":"doc","content":[{"type":"heading","attrs":{"level":1},"content":[{"type":"text","text":"Processo de Onboarding"}]},{"type":"paragraph","content":[{"type":"text","text":"Este playbook descreve o processo completo de onboarding de novos clientes da RedMind."}]}]}', (SELECT user_id FROM public.profiles LIMIT 1), true, ARRAY['onboarding', 'clientes']),
('Gestão de Crises de Comunicação', '{"type":"doc","content":[{"type":"heading","attrs":{"level":1},"content":[{"type":"text","text":"Protocolo de Crise"}]},{"type":"paragraph","content":[{"type":"text","text":"Procedimentos para lidar com crises de comunicação e reputação online."}]}]}', (SELECT user_id FROM public.profiles LIMIT 1), true, ARRAY['crise', 'comunicacao']);