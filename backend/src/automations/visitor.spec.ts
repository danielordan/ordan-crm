import { describeDevice, describeLocation, visitorFromRequest } from './visitor';

const MAC_CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';
const IPHONE_SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const WINDOWS_EDGE =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36 Edg/140.0';

describe('describeDevice', () => {
  it.each([
    [MAC_CHROME, 'Chrome on Mac'],
    [IPHONE_SAFARI, 'Safari on iPhone'],
    [WINDOWS_EDGE, 'Edge on Windows'],
  ])('describes %s', (ua, expected) => expect(describeDevice(ua)).toBe(expected));

  it('returns null when unknown or missing', () => {
    expect(describeDevice(undefined)).toBeNull();
    expect(describeDevice('curl/8.0')).toBeNull();
  });
});

describe('describeLocation', () => {
  it('names the country in Hebrew and decodes the city', () => {
    expect(describeLocation('IL', 'Tel%20Aviv')).toBe('ישראל, Tel Aviv');
  });

  it('ignores bad values and returns null when nothing is known', () => {
    expect(describeLocation('<script>', '%E0%A4%A')).toBeNull();
    expect(describeLocation(undefined, undefined)).toBeNull();
  });
});

describe('visitorFromRequest', () => {
  it('reads the X-Visitor headers', () => {
    const headers: Record<string, string> = {
      'x-visitor-user-agent': MAC_CHROME,
      'x-visitor-country': 'IL',
    };
    expect(visitorFromRequest({ header: (name: string) => headers[name] } as never)).toEqual({
      device: 'Chrome on Mac',
      location: 'ישראל',
    });
  });
});
