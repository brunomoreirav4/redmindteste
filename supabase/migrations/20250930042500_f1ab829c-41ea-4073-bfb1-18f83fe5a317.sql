-- Remover valores antigos e adicionar os novos valores do enum lead_origin
ALTER TYPE lead_origin ADD VALUE 'organico';
ALTER TYPE lead_origin ADD VALUE 'broker';  
ALTER TYPE lead_origin ADD VALUE 'indicacao';
ALTER TYPE lead_origin ADD VALUE 'anuncio';