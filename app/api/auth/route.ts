import { NextResponse } from 'next/server';
import {
  AUTH_COOKIE_NAME,
  getExpectedSessionToken,
  isAuthenticated,
  verifySitePassword,
} from '../../../lib/auth';

export const dynamic = 'force-dynamic';

const MAX_AGE_SECONDS = 60 * 60 * 24 * 90; // 90 days

export async function GET() {
  const authenticated = await isAuthenticated();
  return NextResponse.json(
    { authenticated },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { password?: string };
    const password = String(body.password ?? '').trim();

    if (!password || !verifySitePassword(password)) {
      return NextResponse.json(
        { error: 'Incorrect password. Please try again.' },
        { status: 401 }
      );
    }

    const res = NextResponse.json({ ok: true });
    res.cookies.set(AUTH_COOKIE_NAME, getExpectedSessionToken(), {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: MAX_AGE_SECONDS,
    });
    return res;
  } catch {
    return NextResponse.json(
      { error: 'Please enter the password.' },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
  return res;
}
