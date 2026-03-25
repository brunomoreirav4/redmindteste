
-- Add foreign key from churn_records to clients
ALTER TABLE public.churn_records
ADD CONSTRAINT churn_records_client_id_fkey
FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;

-- Add foreign key from client_links to clients
ALTER TABLE public.client_links
ADD CONSTRAINT client_links_client_id_fkey
FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
