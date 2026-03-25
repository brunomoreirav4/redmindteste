-- Create table for shortcut categories
CREATE TABLE public.shortcut_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon TEXT,
  color TEXT,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for shortcuts
CREATE TABLE public.shortcuts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID REFERENCES public.shortcut_categories(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  url TEXT NOT NULL,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.shortcut_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shortcuts ENABLE ROW LEVEL SECURITY;

-- Create policies for shortcut_categories
CREATE POLICY "Anyone can view categories"
ON public.shortcut_categories
FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create categories"
ON public.shortcut_categories
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update categories"
ON public.shortcut_categories
FOR UPDATE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete categories"
ON public.shortcut_categories
FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Create policies for shortcuts
CREATE POLICY "Anyone can view shortcuts"
ON public.shortcuts
FOR SELECT
USING (true);

CREATE POLICY "Authenticated users can create shortcuts"
ON public.shortcuts
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update shortcuts"
ON public.shortcuts
FOR UPDATE
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete shortcuts"
ON public.shortcuts
FOR DELETE
USING (auth.uid() IS NOT NULL);

-- Create indexes
CREATE INDEX idx_shortcuts_category_id ON public.shortcuts(category_id);
CREATE INDEX idx_shortcuts_display_order ON public.shortcuts(display_order);
CREATE INDEX idx_shortcut_categories_display_order ON public.shortcut_categories(display_order);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_shortcut_categories_updated_at
BEFORE UPDATE ON public.shortcut_categories
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_shortcuts_updated_at
BEFORE UPDATE ON public.shortcuts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();