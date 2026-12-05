-- Step 2 of 2 (ADR-46), run only after the version without Incoterms and Shipment Type is live.
-- Irreversible: every client is deleted, to be uploaded again with the Shipper field.
-- activity_logs is kept.

DELETE FROM clients;
ALTER TABLE clients DROP COLUMN incoterms;
-- Its CHECK constraint is dropped with it
ALTER TABLE clients DROP COLUMN shipment_type;
