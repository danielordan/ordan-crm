import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { Pool } from 'pg';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/common/app-setup';
import { ShipmentDataExtractor } from '../src/extraction/ai-extraction.service';
import type { ExtractedData } from '../src/extraction/extraction.schema';
import { N8nNotifier } from '../src/automations/n8n-notifier.service';
import { DocumentTextExtractor } from '../src/extraction/pdf-text.service';
import { UsersRepository } from '../src/users/users.repository';
import { createTestDatabase, dropTestDatabase, insertClients, testClient } from './db';

const KEY = process.env.BACKEND_API_KEY as string;
const AUTOMATIONS_KEY = process.env.N8N_SHARED_SECRET as string;

const complete: ExtractedData = {
  companyName: 'Acme Trading Ltd',
  address: null,
  phone: '+972 3 555 1234',
  email: 'info@acme.com',
  originPort: 'Shanghai',
  originCountry: 'China',
  destinationPort: 'Haifa',
  shipperName: 'Ningbo Star Co',
};

describe('n8n automations (e2e)', () => {
  let app: INestApplication<App>;
  let pool: Pool;
  const dataExtractor = { extract: jest.fn<Promise<ExtractedData>, [string]>() };

  beforeAll(async () => {
    pool = await createTestDatabase();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(DocumentTextExtractor)
      .useValue({ extract: jest.fn().mockResolvedValue('text') })
      .overrideProvider(ShipmentDataExtractor)
      .useValue(dataExtractor)
      .compile();
    app = moduleRef.createNestApplication<INestApplication<App>>({ bufferLogs: true });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
    await dropTestDatabase(pool);
  });

  const api = () => request(app.getHttpServer());
  const get = (path: string) =>
    api().get(`/api/v1/automations/${path}`).set('X-Automations-Key', AUTOMATIONS_KEY);

  describe('when n8n does not answer', () => {
    it('an upload still creates the client', async () => {
      dataExtractor.extract.mockResolvedValue(complete);
      const res = await api()
        .post('/api/v1/documents/process')
        .set('X-API-Key', KEY)
        .attach('file', Buffer.from('%PDF-1.7 x'), {
          filename: 'hbl.pdf',
          contentType: 'application/pdf',
        })
        .expect(200);
      expect(res.body).toMatchObject({ result: 'created', processingStatus: 'Success' });
    });

    it('registration still succeeds', async () => {
      await api()
        .post('/api/v1/users/register')
        .set('X-API-Key', KEY)
        .send({ username: 'n8n-down', password: 'Ordan#Cargo26' })
        .expect(201);
    });
  });

  describe('new-client event, once per client (ADR-54)', () => {
    const upload = (data: ExtractedData) => {
      dataExtractor.extract.mockResolvedValue(data);
      return api()
        .post('/api/v1/documents/process')
        .set('X-API-Key', KEY)
        .attach('file', Buffer.from('%PDF-1.7 x'), {
          filename: 'hbl.pdf',
          contentType: 'application/pdf',
        })
        .expect(200);
    };
    const edit = (id: string, body: Record<string, string>) =>
      api().patch(`/api/v1/clients/${id}`).set('X-API-Key', KEY).send(body).expect(200);
    const sentAt = async (id: string) => {
      const { rows } = await pool.query<{ new_client_event_sent_at: Date | null }>(
        'SELECT new_client_event_sent_at FROM clients WHERE id = $1',
        [id],
      );
      return rows[0].new_client_event_sent_at;
    };
    type NotifySpy = jest.SpyInstance<Promise<void>, Parameters<N8nNotifier['notify']>>;
    const newClientCalls = (spy: NotifySpy) =>
      spy.mock.calls.filter(([event]) => event === 'new-client');

    let notify: NotifySpy;
    beforeEach(() => {
      notify = jest.spyOn(app.get(N8nNotifier), 'notify');
    });
    afterEach(() => notify.mockRestore());

    it('an upload saved as Success sends it and marks the client', async () => {
      const res = await upload({
        ...complete,
        companyName: 'Once Upload Ltd',
        email: 'a@once.com',
      });
      expect(newClientCalls(notify)).toHaveLength(1);
      expect(await sentAt(res.body.clientId)).not.toBeNull();

      // Editing it later never sends it again
      await edit(res.body.clientId, { phone: '+972 3 555 0000' });
      expect(newClientCalls(notify)).toHaveLength(1);
    });

    it('a Failed client sends it once, on the edit that makes it Success', async () => {
      const res = await upload({ ...complete, companyName: 'Fixed Later Ltd', email: null });
      expect(res.body).toMatchObject({ processingStatus: 'Failed' });
      expect(newClientCalls(notify)).toHaveLength(0);
      expect(await sentAt(res.body.clientId)).toBeNull();

      await edit(res.body.clientId, { email: 'info@fixedlater.com' });
      expect(newClientCalls(notify)).toHaveLength(1);
      expect(newClientCalls(notify)[0][1]).toMatchObject({
        clientId: res.body.clientId,
        companyName: 'Fixed Later Ltd',
        email: 'info@fixedlater.com',
      });

      // Failed again and back to Success: still only one event
      await edit(res.body.clientId, { email: '' });
      await edit(res.body.clientId, { email: 'sales@fixedlater.com' });
      expect(newClientCalls(notify)).toHaveLength(1);
    });
  });

  describe('upsertByGoogleId', () => {
    it('reports isNew only the first time', async () => {
      const users = app.get(UsersRepository);
      const dto = { googleId: 'g-new', email: 'n@example.com', name: 'N' };
      expect((await users.upsertByGoogleId(dto)).isNew).toBe(true);
      expect((await users.upsertByGoogleId(dto)).isNew).toBe(false);
    });
  });

  describe('protection', () => {
    it.each(['weekly-summary', 'failed-clients'])('%s needs the automations key', async (path) => {
      await api().get(`/api/v1/automations/${path}`).expect(401);
      await api().get(`/api/v1/automations/${path}`).set('X-API-Key', KEY).expect(401);
      await api()
        .get(`/api/v1/automations/${path}`)
        .set('X-Automations-Key', 'wrong-key')
        .expect(401);
    });
  });

  describe('GET weekly-summary', () => {
    beforeEach(() => pool.query('TRUNCATE activity_logs'));

    const log = (action: string, details: object | null, daysAgo = 1) =>
      pool.query(
        `INSERT INTO activity_logs (action, result, details, created_at)
         VALUES ($1, 'success', $2, now() - make_interval(days => $3))`,
        [action, details && JSON.stringify(details), daysAgo],
      );

    it('counts the last 7 days by outcome', async () => {
      await log('client_created', { outcome: 'AUTO_SUCCESS' });
      await log('client_created', { outcome: 'AUTO_SUCCESS' });
      await log('client_created', { outcome: 'MANUAL_REVIEW' });
      await log('client_created', { outcome: 'MANUAL_REVIEW', possibleDuplicateOf: 'x' });
      await log('duplicate_detected', { outcome: 'DUPLICATE_SKIPPED' });
      await log('extraction_failed', { outcome: 'EXTRACTION_FAILED' });
      await log('processing_failed', { outcome: 'TECHNICAL_FAILURE' });
      await log('user_signed_in', { method: 'google' });
      await log('client_created', { outcome: 'AUTO_SUCCESS' }, 8);

      const res = await get('weekly-summary').expect(200);
      expect(res.body).toEqual({
        total: 7,
        autoSuccess: 2,
        manualReview: 2,
        possibleDuplicates: 1,
        duplicates: 1,
        notRead: 2,
        from: expect.any(String),
        to: expect.any(String),
      });
      const days = (Date.parse(res.body.to) - Date.parse(res.body.from)) / 86_400_000;
      expect(days).toBe(7);
    });
  });

  describe('GET failed-clients', () => {
    it('returns only Failed clients, oldest first, with missing fields and reason', async () => {
      await pool.query('TRUNCATE clients');
      const older = testClient({
        companyName: null,
        email: null,
        processingStatus: 'Failed',
        errorDetails: 'Missing required fields: Company Name, Email.',
        dateAdded: new Date('2026-01-01T00:00:00Z'),
      });
      const duplicate = testClient({
        processingStatus: 'Failed',
        errorDetails: 'Possible duplicate of: Acme.',
        dateAdded: new Date('2026-02-01T00:00:00Z'),
      });
      await insertClients(pool, [duplicate, testClient(), older]);

      const res = await get('failed-clients').expect(200);
      expect(res.body).toEqual({
        items: [
          {
            id: older.id,
            companyName: null,
            dateAdded: '2026-01-01T00:00:00.000Z',
            missingFields: ['Company Name', 'Email'],
            errorDetails: 'Missing required fields: Company Name, Email.',
          },
          {
            id: duplicate.id,
            companyName: duplicate.companyName,
            dateAdded: '2026-02-01T00:00:00.000Z',
            missingFields: [],
            errorDetails: 'Possible duplicate of: Acme.',
          },
        ],
      });
    });
  });
});
