-- When the new-client event was sent to n8n (intro email + hot lead check), so each client
-- triggers it once only: on upload, or later when an edit turns it into Success (ADR-54).
-- Adding a nullable column is safe while the previous version still runs.

ALTER TABLE clients ADD COLUMN new_client_event_sent_at timestamptz NULL;

-- Existing Success clients count as already handled, so editing them never sends an email.
-- Failed clients stay NULL and trigger the event once they are fixed.
UPDATE clients SET new_client_event_sent_at = date_added WHERE processing_status = 'Success';
