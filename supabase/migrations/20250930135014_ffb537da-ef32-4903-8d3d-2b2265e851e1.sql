-- Corrigir role do usuário bruno.gomes@v4company.com para admin
-- Buscar o user_id baseado no email
DO $$
DECLARE
  v_user_id uuid;
BEGIN
  -- Buscar user_id do bruno.gomes@v4company.com
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'bruno.gomes@v4company.com';

  IF v_user_id IS NOT NULL THEN
    -- Remover role de cliente se existir
    DELETE FROM public.user_roles
    WHERE user_id = v_user_id AND role = 'cliente';

    -- Adicionar/garantir role de admin
    INSERT INTO public.user_roles (user_id, role)
    VALUES (v_user_id, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;

    -- Remover vinculação com client_users se existir
    DELETE FROM public.client_users
    WHERE user_id = v_user_id;

    RAISE NOTICE 'Usuário bruno.gomes@v4company.com atualizado para admin';
  ELSE
    RAISE NOTICE 'Usuário bruno.gomes@v4company.com não encontrado';
  END IF;
END $$;