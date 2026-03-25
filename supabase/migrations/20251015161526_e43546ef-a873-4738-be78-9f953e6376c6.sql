-- Add company_address field to clients table
ALTER TABLE clients ADD COLUMN IF NOT EXISTS company_address text;