-- Recomputes company_name_normalized with the rule of ADR-48: legal-form suffixes such as LTD
-- and punctuation are ignored, so "OPC HADERA LTD" and "OPC Hadera" are the same company.
-- Must match normalizeCompanyName in src/common/text/normalize.ts (a test checks both agree).
-- Values shown to the user (company_name) do not change. Nothing is deleted.

UPDATE clients
SET company_name_normalized = NULLIF(
  btrim(
    regexp_replace(
      btrim(
        regexp_replace(
          regexp_replace(
            regexp_replace(lower(normalize(company_name, NFKC)), '[''"׳״`’‘”“]', '', 'g'),
            '[.,;:!?()\[\]{}_/\\&+*#@|~^<>=%$-]', ' ', 'g'
          ),
          '\s+', ' ', 'g'
        )
      ),
      '( (ltd|limited|co|company|inc|incorporated|llc|corp|corporation|plc|gmbh|bv|sa|srl|spa|pvt|pte|בעמ))+$', ''
    )
  ),
  ''
)
WHERE company_name IS NOT NULL;
