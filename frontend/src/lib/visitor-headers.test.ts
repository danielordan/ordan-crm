import { visitorHeaders } from './visitor-headers';

describe('visitorHeaders', () => {
  it('passes on the browser, country and city', () => {
    const incoming = new Headers({
      'user-agent': 'Mozilla/5.0 Chrome/140',
      'x-vercel-ip-country': 'IL',
      'x-vercel-ip-city': 'Tel%20Aviv',
      'x-forwarded-for': '84.229.1.2',
    });
    expect(visitorHeaders(incoming)).toEqual({
      'X-Visitor-User-Agent': 'Mozilla/5.0 Chrome/140',
      'X-Visitor-Country': 'IL',
      'X-Visitor-City': 'Tel%20Aviv',
    });
  });

  it('returns nothing when the details are missing (local run)', () => {
    expect(visitorHeaders(new Headers())).toEqual({});
  });
});
