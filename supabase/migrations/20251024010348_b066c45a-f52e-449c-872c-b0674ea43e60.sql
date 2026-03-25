-- Adicionar coluna parent_id para suportar subcategorias
ALTER TABLE public.shortcut_categories 
ADD COLUMN parent_id uuid REFERENCES public.shortcut_categories(id) ON DELETE CASCADE;