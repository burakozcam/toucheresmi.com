import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { authorizeTool, toolResponseHeaders } from '../../../lib/tool-authorization';

const { protectedToolAssets } = require('../../../scripts/protected-tool-assets.cjs') as {
  protectedToolAssets: Record<string, string>;
};
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, context: { params: Promise<{ asset: string }> }) {
  const { asset } = await context.params;
  if (!Object.hasOwn(protectedToolAssets, asset)) {
    return new NextResponse('Bulunamadı.', { status: 404, headers: toolResponseHeaders });
  }
  // File names are an exact allowlist; query strings cannot override editor capabilities.
  const tool = protectedToolAssets[asset] || request.nextUrl.searchParams.get('tool') || '';
  const access = await authorizeTool(request.cookies.get('ks-tool-session')?.value, request.cookies.get('ks-tool-kind')?.value, tool);
  if (access.status !== 200) return NextResponse.json(access.data, { status: access.status, headers: toolResponseHeaders });
  try {
    const bytes = await readFile(path.join(process.cwd(), 'server-assets/pdf-tools', asset));
    return new NextResponse(new Uint8Array(bytes), {
      headers: { ...toolResponseHeaders, 'Content-Type': asset.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/javascript; charset=utf-8' },
    });
  } catch {
    return new NextResponse('Araç dosyası kullanılamıyor.', { status: 503, headers: toolResponseHeaders });
  }
}
