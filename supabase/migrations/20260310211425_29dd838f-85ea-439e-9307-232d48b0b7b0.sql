-- Move churn record from duplicate to the active client
UPDATE churn_records SET client_id = '203e8598-6f8d-4d81-b673-83cbde655b5c' WHERE client_id = '2472e609-d9bd-471f-8df3-c0796a3f3845';

-- Delete the duplicate inactive client
DELETE FROM clients WHERE id = '2472e609-d9bd-471f-8df3-c0796a3f3845';