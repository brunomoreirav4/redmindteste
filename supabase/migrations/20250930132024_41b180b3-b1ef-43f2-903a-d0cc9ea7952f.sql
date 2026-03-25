-- Parte 1: Adicionar role 'cliente' ao enum app_role
DO $$ 
BEGIN
  -- Tentar adicionar 'cliente' ao enum se não existir
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum 
    WHERE enumlabel = 'cliente' 
    AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role')
  ) THEN
    ALTER TYPE public.app_role ADD VALUE 'cliente';
  END IF;
END $$;

-- Adicionar coluna email à tabela clients
ALTER TABLE public.clients 
ADD COLUMN IF NOT EXISTS login_email text UNIQUE;

COMMENT ON COLUMN public.clients.login_email IS 'Email usado para login do cliente na plataforma';

-- Criar tabela de vinculação usuário-cliente
CREATE TABLE IF NOT EXISTS public.client_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, client_id)
);

COMMENT ON TABLE public.client_users IS 'Vincula usuários autenticados aos clientes que eles representam';

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_client_users_user_id ON public.client_users(user_id);
CREATE INDEX IF NOT EXISTS idx_client_users_client_id ON public.client_users(client_id);

-- Habilitar RLS
ALTER TABLE public.client_users ENABLE ROW LEVEL SECURITY;