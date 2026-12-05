import { updateClientSchema } from './update-client.dto';

describe('updateClientSchema', () => {
  it('keeps values exactly as entered', () => {
    expect(updateClientSchema.parse({ companyName: '  Acme  LTD ' })).toEqual({
      companyName: '  Acme  LTD ',
    });
  });

  it.each(['', '   ', '\t\n'])('turns blank text %j into null', (value) => {
    expect(updateClientSchema.parse({ email: value })).toEqual({ email: null });
  });

  it('accepts null and leaves out fields that were not sent', () => {
    expect(updateClientSchema.parse({ phone: null })).toEqual({ phone: null });
  });

  it('accepts shipperName as free text', () => {
    expect(updateClientSchema.parse({ shipperName: 'Ningbo Star Co' })).toEqual({
      shipperName: 'Ningbo Star Co',
    });
  });

  it.each([
    ['an empty body', {}],
    ['an unknown field', { processingStatus: 'Success' }],
    ['the removed shipmentType field', { shipmentType: 'FCL' }],
    ['the removed incoterms field', { incoterms: 'FOB' }],
    ['a value that is not text', { email: 5 }],
    ['a NUL character', { email: 'a\0b' }],
  ])('rejects %s', (_name, body) => {
    expect(updateClientSchema.safeParse(body).success).toBe(false);
  });
});
