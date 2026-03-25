-- Permitir valores NULL nos campos de pesquisa de satisfação
ALTER TABLE client_satisfaction ALTER COLUMN nps DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN mhs DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN csat_atendimento DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN csat_campanhas DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN csat_copys DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN csat_designs DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN csat_prazos DROP NOT NULL;
ALTER TABLE client_satisfaction ALTER COLUMN csat_resultados DROP NOT NULL;