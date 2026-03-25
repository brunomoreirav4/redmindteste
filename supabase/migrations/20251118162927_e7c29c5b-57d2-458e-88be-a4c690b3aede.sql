-- Remove a constraint única da coluna platform para permitir múltiplos formulários por plataforma
ALTER TABLE public.optimization_form_config 
DROP CONSTRAINT IF EXISTS optimization_form_config_platform_key;