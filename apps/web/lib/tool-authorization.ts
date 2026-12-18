import { API_URL } from './api';

export const toolResponseHeaders = {
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Cookie',
};

// No positive cache: expiry, revocation and capability changes take effect on every request.
export async function authorizeTool(token: string | undefined, kind: string | undefined, tool = '') {
  if (!token || token.length > 8192 || !/^[A-Za-z0-9._-]+$/.test(token)) {
    return { status: 401, data: { error: 'Panelden giriş yapın.' } };
  }
  const endpoint = kind === 'portal' ? '/api/student-portal/tools/authorize' : '/api/tools/authorize';
  try {
    const upstream = await fetch(`${API_URL}${endpoint}?tool=${encodeURIComponent(tool)}`, {
      headers: { Authorization: `Bearer ${token}` }, cache: 'no-store',
      redirect: 'error', signal: AbortSignal.timeout(10000),
    });
    if (!upstream.ok) {
      const status = [400, 401, 403].includes(upstream.status) ? upstream.status : 503;
      // Preserve the session-replacement signal without exposing upstream error details.
      const body = await upstream.json().catch(() => ({}));
      return { status, data: { error: 'Araç yetkisi doğrulanamadı.', ...(body?.code === 'SESSION_REPLACED' ? { code: body.code } : {}) } };
    }
    const data = await upstream.json();
    if (!Array.isArray(data?.allowed) || !data.allowed.length || !data.allowed.every((id: unknown) => typeof id === 'string')) {
      return { status: 503, data: { error: 'Geçersiz araç yetki yanıtı.' } };
    }
    if (tool && !data.allowed.includes(tool)) return { status: 403, data: { error: 'Bu aracın yetkisi kapatılmış.' } };
    return { status: 200, data: { allowed: data.allowed as string[] } };
  } catch {
    return { status: 503, data: { error: 'Araç yetkisi doğrulanamadı.' } };
  }
}
