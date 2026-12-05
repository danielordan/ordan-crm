import type { Pool } from 'pg';
import { normalizeCompanyName } from '../src/common/text/normalize';
import { loadMigrations, runMigrations } from '../src/migrations/runner';
import { createTestDatabase, dropTestDatabase, TEST_SCHEMA } from './db';

describe('Database migrations (e2e)', () => {
  let pool: Pool | undefined;

  const indexes = async () => {
    const { rows } = await pool!.query<{ indexname: string; indexdef: string }>(
      'SELECT indexname, indexdef FROM pg_indexes WHERE schemaname = $1 ORDER BY indexname',
      [TEST_SCHEMA],
    );
    return rows;
  };

  beforeAll(async () => {
    // Applies all migrations once
    pool = await createTestDatabase();
  });

  afterAll(async () => {
    await dropTestDatabase(pool);
  });

  it('creates all indexes from ARCHITECTURE 11.4–11.6', async () => {
    const byName = Object.fromEntries((await indexes()).map((i) => [i.indexname, i.indexdef]));
    expect(byName.clients_company_email_unique).toMatch(
      /UNIQUE INDEX .* \(company_name_normalized, email_normalized\) WHERE \(\(company_name_normalized IS NOT NULL\) AND \(email_normalized IS NOT NULL\)\)/,
    );
    expect(byName.clients_company_idx).toContain('(company_name_normalized)');
    expect(byName.clients_email_idx).toContain('(email_normalized)');
    expect(byName.clients_date_added_idx).toContain('(date_added DESC, id DESC)');
    expect(byName.clients_status_date_added_idx).toContain(
      '(processing_status, date_added DESC, id DESC)',
    );
    expect(byName.users_google_id_key).toMatch(/UNIQUE INDEX .* \(google_id\)/);
    expect(byName.activity_logs_created_at_idx).toContain('(created_at DESC)');
    expect(byName.activity_logs_user_idx).toContain('(user_id, created_at DESC)');
    expect(byName.activity_logs_client_idx).toContain('(client_id, created_at DESC)');
    expect(byName.users_username_unique).toMatch(
      /UNIQUE INDEX .* \(username\) WHERE \(username IS NOT NULL\)/,
    );
  });

  it('enables row level security on every table', async () => {
    const { rows } = await pool!.query<{ relname: string; relrowsecurity: boolean }>(
      `SELECT c.relname, c.relrowsecurity FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = $1 AND c.relkind = 'r' ORDER BY c.relname`,
      [TEST_SCHEMA],
    );
    expect(rows).toEqual([
      { relname: 'activity_logs', relrowsecurity: true },
      { relname: 'clients', relrowsecurity: true },
      { relname: 'schema_migrations', relrowsecurity: true },
      { relname: 'users', relrowsecurity: true },
    ]);
  });

  it('has the shipper column and no Incoterms or Shipment Type columns (ADR-46)', async () => {
    const { rows } = await pool!.query<{ column_name: string }>(
      `SELECT column_name FROM information_schema.columns
       WHERE table_schema = $1 AND table_name = 'clients'`,
      [TEST_SCHEMA],
    );
    const columns = rows.map((row) => row.column_name);
    expect(columns).toContain('shipper_name');
    expect(columns).not.toContain('incoterms');
    expect(columns).not.toContain('shipment_type');
  });

  it('recomputes company names in SQL exactly like the application (ADR-48)', async () => {
    const names = [
      'OPC HADERA LTD',
      'OPC Hadera',
      'Acme Trading Co., Ltd.',
      'Ownway Display Equipment (Guangzhou) Co., Ltd',
      'אופק סחר בע"מ',
      "O'Reilly & Sons Ltd",
      'Co-op Foods',
      'Limited Edition Toys',
      'Ltd',
      '  Blue   Ocean\tIMPORTS  ',
      'ＡＢＣ Trading',
      'Acme, LLC',
      'a/b\\c [x] {y} 50% Off_Store',
      '...',
    ];
    const ids = names.map((_, i) => `30000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`);
    for (const [i, name] of names.entries()) {
      await pool!.query(
        `INSERT INTO clients (id, company_name, company_name_normalized, processing_status)
         VALUES ($1, $2, 'old', 'Failed')`,
        [ids[i], name],
      );
    }
    const migration = loadMigrations().find((m) => m.id === '006_company_name_normalized_v2');
    await pool!.query(migration!.sql);

    const { rows } = await pool!.query<{ id: string; company_name_normalized: string | null }>(
      'SELECT id, company_name_normalized FROM clients WHERE id = ANY($1::uuid[])',
      [ids],
    );
    const byId = new Map(rows.map((row) => [row.id, row.company_name_normalized]));
    expect(names.map((_, i) => byId.get(ids[i]))).toEqual(names.map(normalizeCompanyName));
    await pool!.query('DELETE FROM clients WHERE id = ANY($1::uuid[])', [ids]);
  });

  it('changes nothing when run again', async () => {
    const before = await indexes();
    const result = await runMigrations(pool!);
    expect(result.applied).toEqual([]);
    expect(result.skipped).toContain('001_initial');
    expect(await indexes()).toEqual(before);
  });

  it('rejects a second client with the same company and email', async () => {
    const insert = (id: string) =>
      pool!.query(
        `INSERT INTO clients (id, company_name_normalized, email_normalized, processing_status)
         VALUES ($1, 'acme', 'a@acme.com', 'Success')`,
        [id],
      );
    await insert('20000000-0000-4000-8000-000000000001');
    await expect(insert('20000000-0000-4000-8000-000000000002')).rejects.toMatchObject({
      code: '23505',
    });
  });
});
