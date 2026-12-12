// Details about the person signing up, passed on to the backend for the new-user alert
// (Milestone 15). Country and city come from Vercel and are missing when running locally.
// The IP address is deliberately not passed on (ARCHITECTURE 16.7).
export function visitorHeaders(incoming: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  const userAgent = incoming.get('user-agent');
  const country = incoming.get('x-vercel-ip-country');
  const city = incoming.get('x-vercel-ip-city');
  if (userAgent) result['X-Visitor-User-Agent'] = userAgent.slice(0, 500);
  if (country) result['X-Visitor-Country'] = country;
  // Vercel sends the city URL-encoded, so it is always plain ASCII and safe as a header
  if (city) result['X-Visitor-City'] = city;
  return result;
}
