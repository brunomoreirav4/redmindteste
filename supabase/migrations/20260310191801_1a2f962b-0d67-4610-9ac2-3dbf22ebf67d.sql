
-- Drop function that references PDI tables
DROP FUNCTION IF EXISTS public.verificar_elegibilidade_promocao(uuid);

-- Drop tables with foreign keys first (child tables)
DROP TABLE IF EXISTS public.matriz_valores CASCADE;
DROP TABLE IF EXISTS public.matriz_elementos CASCADE;
DROP TABLE IF EXISTS public.usuario_criterios_habilitadores CASCADE;
DROP TABLE IF EXISTS public.progresso_competencias CASCADE;
DROP TABLE IF EXISTS public.progresso_okrs CASCADE;
DROP TABLE IF EXISTS public.creditos CASCADE;
DROP TABLE IF EXISTS public.credito_metas CASCADE;
DROP TABLE IF EXISTS public.historico_movimentacoes CASCADE;
DROP TABLE IF EXISTS public.avaliacoes CASCADE;
DROP TABLE IF EXISTS public.competencias CASCADE;
DROP TABLE IF EXISTS public.criterios_habilitadores CASCADE;
DROP TABLE IF EXISTS public.okrs CASCADE;
DROP TABLE IF EXISTS public.okr_categorias CASCADE;
DROP TABLE IF EXISTS public.descricoes_senioridade CASCADE;
DROP TABLE IF EXISTS public.trilhas CASCADE;
DROP TABLE IF EXISTS public.pilares CASCADE;
DROP TABLE IF EXISTS public.niveis CASCADE;
DROP TABLE IF EXISTS public.credito_tipos CASCADE;
DROP TABLE IF EXISTS public.pdi_configuracoes CASCADE;
DROP TABLE IF EXISTS public.pdi_profiles CASCADE;
DROP TABLE IF EXISTS public.lead_transcription_chunks CASCADE;
