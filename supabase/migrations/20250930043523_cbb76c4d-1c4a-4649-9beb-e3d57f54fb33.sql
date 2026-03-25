-- Inserir dados de exemplo na tabela leads com tipos corretos
INSERT INTO public.leads (
  origin, empresa, nome, status, segmento, sdr, closer,
  data_agendamento, data_reuniao, data_venda, valor_venda, recomendacoes,
  created_at
) VALUES 
-- Auto Posto Nilo (Broker - mais antigo)
(
  'broker'::lead_origin,
  'Auto Posto Nilo',
  'João Silva',
  'Ganho'::lead_status,
  'Combustíveis',
  'Maria Santos',
  'Carlos Oliveira',
  '2025-01-15',
  '2025-01-20',
  '2025-02-01',
  50000,
  1,
  '2025-01-10 10:00:00'
),
-- Maxi Paper (Indicação/Recomendação)
(
  'Recomendação'::lead_origin,
  'Maxi Paper',
  'Ana Costa',
  'Proposta Enviada'::lead_status,
  'Papel e Celulose',
  'Pedro Lima',
  'Fernanda Souza',
  '2025-02-10',
  '2025-02-15',
  NULL,
  NULL,
  0,
  '2025-02-05 14:30:00'
),
-- Exemplos adicionais
(
  'organico'::lead_origin,
  'Tech Solutions',
  'Roberto Mendes',
  'Reunião Agendada'::lead_status,
  'Tecnologia',
  'Lucas Ferreira',
  NULL,
  '2025-02-20',
  NULL,
  NULL,
  NULL,
  0,
  '2025-02-18 09:15:00'
),
(
  'anuncio'::lead_origin,
  'Construtora ABC',
  'Mariana Rocha',
  'Tentativa de Contato'::lead_status,
  'Construção',
  'Juliana Alves',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  0,
  '2025-02-19 16:45:00'
);