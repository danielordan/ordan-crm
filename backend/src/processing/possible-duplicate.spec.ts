import { withPossibleDuplicate } from './processing.service';

describe('withPossibleDuplicate', () => {
  const success = { processingStatus: 'Success' as const, errorDetails: null };

  it('keeps the status when there is no possible duplicate', () => {
    expect(withPossibleDuplicate(success, null)).toEqual(success);
  });

  it('turns Success into Failed with a note naming the existing client', () => {
    expect(withPossibleDuplicate(success, { companyName: 'OPC Hadera' })).toEqual({
      processingStatus: 'Failed',
      errorDetails: 'Possible duplicate of: OPC Hadera.',
    });
  });

  it('adds the note after the missing fields', () => {
    const failed = {
      processingStatus: 'Failed' as const,
      errorDetails: 'Missing required fields: Email.',
    };
    expect(withPossibleDuplicate(failed, { companyName: 'Acme' }).errorDetails).toBe(
      'Missing required fields: Email. Possible duplicate of: Acme.',
    );
  });
});
