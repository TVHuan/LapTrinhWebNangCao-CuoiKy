import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({
    success: true,
  });

  response.cookies.set('has_session', '1', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({
    success: true,
  });

  response.cookies.delete('has_session');

  return response;
}
