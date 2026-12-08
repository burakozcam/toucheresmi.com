import { SITE_URL } from '../config/site';

/** Trust deployment configuration, never client-supplied Forwarded/Host headers. */
export function toolSessionOrigin(requestOrigin: string): string {
  const configured = process.env.WEB_ORIGIN?.trim();
  return new URL(configured || (process.env.NODE_ENV === 'production' ? SITE_URL : requestOrigin)).origin;
}

export function validToolSessionOrigin(origin: string | null, requestOrigin: string): boolean {
  if (!origin || origin === 'null') return false;
  try { return origin === toolSessionOrigin(requestOrigin); } catch { return false; }
}
