import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const AUTH_COOKIE_NAME = 'ring_circle_auth';

const DEFAULT_SITE_PASSWORD = 'lifeisgood2027';

function getSitePassword(): string {
  return process.env.SITE_PASSWORD || DEFAULT_SITE_PASSWORD;
}

function deriveSessionToken(password: string): string {
  return crypto
    .createHmac('sha256', `ring-circle-session-v1:${password}`)
    .update('authorized')
    .digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifySitePassword(input: string): boolean {
  return safeEqual(input, getSitePassword());
}

export function getExpectedSessionToken(): string {
  return deriveSessionToken(getSitePassword());
}

export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  const token = store.get(AUTH_COOKIE_NAME)?.value;
  if (!token) return false;
  return safeEqual(token, getExpectedSessionToken());
}
