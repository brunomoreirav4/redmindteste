INSERT INTO public.cargos (nome) VALUES 
  ('Coordenador de PE&G'),
  ('CS/CX'),
  ('Coordenador de Adm'),
  ('P&P'),
  ('Analista Financeiro')
ON CONFLICT DO NOTHING;