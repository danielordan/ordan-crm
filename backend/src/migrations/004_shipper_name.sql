-- Name of the shipper, extracted from the Shipper block of the HBL (ADR-46).
-- Step 1 of 2: adding a nullable column is safe while the previous version still runs.

ALTER TABLE clients ADD COLUMN shipper_name text NULL;
