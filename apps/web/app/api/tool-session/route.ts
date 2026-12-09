import { NextRequest, NextResponse } from 'next/server';
import { API_URL } from '../../../lib/api';
import { toolSessionOrigin, validToolSessionOrigin } from '../../../lib/tool-session-origin';

const headers = { 'Cache-Control': 'private, no-store' };
const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers });
const sameOrigin = (request: NextRequest) => validToolSessionOrigin(request.headers.get('origin'), request.nextUrl.origin);
const cookieOptions = (request: NextRequest) => ({
  httpOnly: true, sameSite: 'strict' as const,
  secure: new URL(toolSessionOrigin(request.nextUrl.origin)).protocol === 'https:', path: '/',
});

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return json({ error: 'Kaynak doğrulanamadı.' }, 403);
  const kind=request.headers.get('x-tool-session-kind')==='portal'?'portal':'account';
  const authorization = request.headers.get('authorization') ?? '';
  if (!/^Bearer [A-Za-z0-9._-]+$/.test(authorization) || authorization.length > 8192) return json({ error: 'Panelden giriş yapın.' }, 401);
  try {
    const upstream = await fetch(`${API_URL}${kind==='portal'?'/api/student-portal/tools/authorize':'/api/tools/authorize'}`, {
      headers: { Authorization: authorization }, cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    const data = await upstream.json();
    if (!upstream.ok) return json(data, upstream.status);
    const response = json(data);
    response.cookies.set('ks-tool-session', authorization.slice(7), cookieOptions(request));
    response.cookies.set('ks-tool-kind',kind,cookieOptions(request));
    return response;
  } catch { return json({ error: 'Araç yetkisi doğrulanamadı. Lütfen yeniden deneyin.' }, 503); }
}

export async function GET(request: NextRequest) {
  const token = request.cookies.get('ks-tool-session')?.value;
  if (!token) return json({ error: 'Panelden giriş yapın.' }, 401);
  const kind=request.cookies.get('ks-tool-kind')?.value==='portal'?'portal':'account';
  const tool = request.nextUrl.searchParams.get('tool') ?? '';
  try {
    const upstream = await fetch(`${API_URL}${kind==='portal'?'/api/student-portal/tools/authorize':'/api/tools/authorize'}?tool=${encodeURIComponent(tool)}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store', signal: AbortSignal.timeout(10000),
    });
    return json(await upstream.json(), upstream.status);
  } catch { return json({ error: 'Yetki doğrulanamadı.' }, 503); }
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return json({ error: 'Kaynak doğrulanamadı.' }, 403);
  const response = json({ ok: true });
  for(const name of ['ks-tool-session','ks-tool-kind'])response.cookies.set(name, '', { ...cookieOptions(request), maxAge: 0 });
  return response;
}
