-- Corrigir search_path nas funções existentes
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, name, email, setor, cargo, approved)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', NEW.email),
    NEW.email,
    'operacao', -- setor padrão
    'analista',  -- cargo padrão
    false -- novos usuários precisam de aprovação
  );
  
  -- Atribuir role padrão como 'leitor'
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'leitor');
  
  RETURN NEW;
END;
$$;