-- Parte 2: Funções e Policies (agora que o enum 'cliente' já foi comitado)

-- Função auxiliar para verificar se usuário é cliente
CREATE OR REPLACE FUNCTION public.is_client_user(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = 'cliente'
  )
$$;

-- Função para obter o client_id do usuário logado
CREATE OR REPLACE FUNCTION public.get_user_client_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT client_id
  FROM public.client_users
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- RLS Policies para client_users
CREATE POLICY "Admins podem gerenciar client_users" 
ON public.client_users 
FOR ALL 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Clientes podem ver própria vinculação" 
ON public.client_users 
FOR SELECT 
USING (auth.uid() = user_id);

-- Policy para clientes verem apenas seu próprio registro
CREATE POLICY "Clientes podem ver próprio cliente" 
ON public.clients 
FOR SELECT 
USING (
  has_role(auth.uid(), 'cliente'::app_role) 
  AND id = get_user_client_id(auth.uid())
);

-- Policies para social_media_posts - clientes
CREATE POLICY "Clientes podem ver próprios posts" 
ON public.social_media_posts 
FOR SELECT 
USING (
  is_client_user(auth.uid()) 
  AND client_id = get_user_client_id(auth.uid())
);

CREATE POLICY "Clientes podem atualizar status dos próprios posts" 
ON public.social_media_posts 
FOR UPDATE 
USING (
  is_client_user(auth.uid()) 
  AND client_id = get_user_client_id(auth.uid())
)
WITH CHECK (
  client_id = get_user_client_id(auth.uid())
);

-- Trigger para criar vinculação client_users automaticamente
CREATE OR REPLACE FUNCTION public.handle_new_client_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_client_id uuid;
BEGIN
  -- Verificar se o usuário tem role de cliente
  IF EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = NEW.user_id AND role = 'cliente'
  ) THEN
    -- Buscar o cliente pelo email
    SELECT id INTO v_client_id
    FROM public.clients
    WHERE login_email = NEW.email;
    
    -- Se encontrou o cliente, criar vinculação
    IF v_client_id IS NOT NULL THEN
      INSERT INTO public.client_users (user_id, client_id)
      VALUES (NEW.user_id, v_client_id)
      ON CONFLICT (user_id, client_id) DO NOTHING;
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Trigger na tabela profiles para vincular clientes
DROP TRIGGER IF EXISTS on_profile_created_link_client ON public.profiles;
CREATE TRIGGER on_profile_created_link_client
  AFTER INSERT ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_client_user();