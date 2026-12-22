import {publicSeoGate} from './lib/public-seo-gate';
import {NextRequest} from 'next/server';
// PDF authorization lives in the Node route itself; hosting may bypass middleware for files.
export function middleware(request:NextRequest){return publicSeoGate(request);}
export const config={matcher:['/cevap-anahtarlari/:path*','/yayinevleri/:path*','/blog/:path*','/sinav-takvimi/:path*']};
