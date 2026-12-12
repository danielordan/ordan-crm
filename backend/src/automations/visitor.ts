import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

// Device and location of the person signing up, for the new-user alert (Milestone 15).
// Sent by the Next.js server from the browser's request; the IP address is not used (16.7).
export interface Visitor {
  device: string | null;
  location: string | null;
}

export const NO_VISITOR: Visitor = { device: null, location: null };

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

// Order matters: iPhone and Android user agents also mention Mac OS and Linux
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, 'iPhone'],
  [/iPad/, 'iPad'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'Mac'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

export function describeDevice(userAgent: string | undefined): string | null {
  if (!userAgent) return null;
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  if (!browser && !system) return null;
  return [browser ?? 'Unknown browser', system ?? 'unknown system'].join(' on ');
}

export function describeLocation(
  countryCode: string | undefined,
  encodedCity: string | undefined,
): string | null {
  let country: string | null = null;
  if (countryCode && /^[A-Z]{2}$/.test(countryCode)) {
    country = new Intl.DisplayNames(['he'], { type: 'region' }).of(countryCode) ?? countryCode;
  }
  let city: string | null = null;
  if (encodedCity) {
    try {
      city = decodeURIComponent(encodedCity).slice(0, 100);
    } catch {
      city = null;
    }
  }
  const parts = [country, city].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(', ') : null;
}

export function visitorFromRequest(req: Pick<Request, 'header'>): Visitor {
  return {
    device: describeDevice(req.header('x-visitor-user-agent')),
    location: describeLocation(req.header('x-visitor-country'), req.header('x-visitor-city')),
  };
}

export const RequestVisitor = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): Visitor =>
    visitorFromRequest(ctx.switchToHttp().getRequest<Request>()),
);
