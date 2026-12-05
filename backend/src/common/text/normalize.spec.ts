import { normalizeCompanyName, normalizeEmail, phoneToDigits } from './normalize';

describe('normalize', () => {
  it('normalizes company names: trim, collapse spaces, lowercase, NFKC', () => {
    expect(normalizeCompanyName('  Blue   Ocean\tIMPORTS  ')).toBe('blue ocean imports');
    expect(normalizeCompanyName('ＡＢＣ Trading')).toBe('abc trading');
  });

  it.each([
    ['OPC HADERA LTD', 'opc hadera'],
    ['OPC Hadera', 'opc hadera'],
    ['Acme Trading Co., Ltd.', 'acme trading'],
    ['Zhejiang Sunrise Trading Co., Ltd.', 'zhejiang sunrise trading'],
    ['Wigbox LTD.', 'wigbox'],
    ['Acme Inc', 'acme'],
    ['Acme, LLC', 'acme'],
    ['אופק סחר בע"מ', 'אופק סחר'],
    ["O'Reilly & Sons Ltd", 'oreilly sons'],
    ['Ownway Display Equipment (Guangzhou) Co., Ltd', 'ownway display equipment guangzhou'],
  ])('ignores legal-form suffixes and punctuation: %s', (name, expected) => {
    expect(normalizeCompanyName(name)).toBe(expected);
  });

  it.each([
    ['Co-op Foods', 'co op foods'],
    ['Limited Edition Toys', 'limited edition toys'],
    ['Ltd', 'ltd'],
    ['...', null],
  ])('removes suffixes only at the end and never empties a name: %s', (name, expected) => {
    expect(normalizeCompanyName(name)).toBe(expected);
  });

  it('normalizes emails: trim and lowercase', () => {
    expect(normalizeEmail('  Info@Example.COM ')).toBe('info@example.com');
  });

  it('keeps only phone digits', () => {
    expect(phoneToDigits('+972 (3) 555-1234')).toBe('97235551234');
  });

  it.each([null, undefined, '', '   '])('returns null for empty input (%p)', (value) => {
    expect(normalizeCompanyName(value)).toBeNull();
    expect(normalizeEmail(value)).toBeNull();
    expect(phoneToDigits(value)).toBeNull();
  });

  it('returns null for a phone without digits', () => {
    expect(phoneToDigits('N/A')).toBeNull();
  });
});
