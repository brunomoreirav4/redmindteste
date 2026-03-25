-- Add new lead status values for Outbound origin
ALTER TYPE lead_status ADD VALUE IF NOT EXISTS 'Lead Perdido - Steakholder';
ALTER TYPE lead_status ADD VALUE IF NOT EXISTS 'Lead Perdido - Gatekeeper';