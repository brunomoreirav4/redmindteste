-- Adicionar campos de link e categoria à tabela playbooks
ALTER TABLE playbooks 
  ADD COLUMN link_url TEXT,
  ADD COLUMN categoria TEXT;

-- Remover o campo conteudo (já que agora só armazenaremos links)
ALTER TABLE playbooks 
  DROP COLUMN conteudo;