import { buildDuplicateQuery, type ClientsRepository } from './clients.repository';
import { DuplicateDetectionService } from './duplicate-detection.service';

describe('DuplicateDetectionService', () => {
  const findDuplicateId = jest.fn<Promise<string | null>, unknown[]>();
  const findPossibleDuplicate = jest.fn<
    Promise<{ id: string; companyName: string } | null>,
    unknown[]
  >();
  const findSameCompanyName = jest.fn<
    Promise<{ id: string; companyName: string } | null>,
    unknown[]
  >();
  const service = new DuplicateDetectionService({
    findDuplicateId,
    findPossibleDuplicate,
    findSameCompanyName,
  } as unknown as ClientsRepository);

  beforeEach(() => {
    findDuplicateId.mockReset().mockResolvedValue(null);
    findPossibleDuplicate.mockReset().mockResolvedValue(null);
    findSameCompanyName.mockReset().mockResolvedValue(null);
  });

  it('looks for the same company name on edit, normalized, excluding the edited client', async () => {
    findSameCompanyName.mockResolvedValue({ id: 'id-2', companyName: 'OPC Hadera' });
    await expect(
      service.findSameCompany({ companyName: 'OPC HADERA LTD' }, 'id-1'),
    ).resolves.toEqual({ id: 'id-2', companyName: 'OPC Hadera' });
    expect(findSameCompanyName).toHaveBeenCalledWith('opc hadera', 'id-1');
  });

  it('skips the same-company check without a company name', async () => {
    await expect(service.findSameCompany({ companyName: ' ' }, 'id-1')).resolves.toBeNull();
    expect(findSameCompanyName).not.toHaveBeenCalled();
  });

  it.each([
    ['no email', { companyName: 'Acme', email: null }],
    ['no company name', { companyName: null, email: 'a@acme.com' }],
  ])('looks for a possible duplicate only with both values (%s)', async (_name, fields) => {
    await expect(service.findPossibleDuplicate(fields)).resolves.toBeNull();
    expect(findPossibleDuplicate).not.toHaveBeenCalled();
  });

  it('looks for a possible duplicate with normalized values', async () => {
    findPossibleDuplicate.mockResolvedValue({ id: 'id-3', companyName: 'OPC Hadera' });
    await expect(
      service.findPossibleDuplicate({ companyName: 'OPC HADERA LTD', email: 'X@opc.com' }),
    ).resolves.toEqual({ id: 'id-3', companyName: 'OPC Hadera' });
    expect(findPossibleDuplicate).toHaveBeenCalledWith({
      companyName: 'opc hadera',
      email: 'x@opc.com',
    });
  });

  it('does not query without company name and email', async () => {
    await expect(service.findDuplicate({ companyName: null, email: '  ' })).resolves.toBeNull();
    expect(findDuplicateId).not.toHaveBeenCalled();
  });

  it('compares normalized values and passes the excluded client', async () => {
    await service.findDuplicate({ companyName: '  ACME   Ltd ', email: ' A@Acme.COM ' }, 'id-1');
    expect(findDuplicateId).toHaveBeenCalledWith(
      { companyName: 'acme', email: 'a@acme.com' },
      'id-1',
    );
  });

  it('returns the matching client', async () => {
    findDuplicateId.mockResolvedValue('id-2');
    await expect(service.findDuplicate({ companyName: 'Acme', email: null })).resolves.toBe('id-2');
  });
});

describe('buildDuplicateQuery', () => {
  it('matches both values when both exist', () => {
    const { text, values } = buildDuplicateQuery({ companyName: 'acme', email: 'a@acme.com' });
    expect(text).toContain('company_name_normalized = $1 AND email_normalized = $2');
    expect(values).toEqual(['acme', 'a@acme.com']);
  });

  it('matches only the company name when there is no email', () => {
    const { text, values } = buildDuplicateQuery({ companyName: 'acme', email: null });
    expect(text).toContain('company_name_normalized = $1');
    expect(text).not.toContain('email_normalized');
    expect(values).toEqual(['acme']);
  });

  it('matches only the email when there is no company name', () => {
    const { text, values } = buildDuplicateQuery({ companyName: null, email: 'a@acme.com' });
    expect(text).toContain('email_normalized = $1');
    expect(text).not.toContain('company_name_normalized');
    expect(values).toEqual(['a@acme.com']);
  });

  it('excludes the edited client', () => {
    const { text, values } = buildDuplicateQuery({ companyName: 'acme', email: null }, 'id-1');
    expect(text).toContain('id <> $2');
    expect(values).toEqual(['acme', 'id-1']);
  });
});
