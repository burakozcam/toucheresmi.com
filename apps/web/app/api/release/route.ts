import fs from 'node:fs';
import path from 'node:path';
import {NextResponse} from 'next/server';
import {SITE_VERSION} from '../../../config/site';

export const dynamic='force-dynamic';
export async function GET(){
 let buildId='';try{const value=fs.readFileSync(path.join(process.cwd(),'.next','BUILD_ID'),'utf8').trim();if(/^[a-zA-Z0-9_-]{1,128}$/.test(value))buildId=value;}catch{}
 const commit=process.env.NEXT_PUBLIC_BUILD_COMMIT??'';
 return NextResponse.json({status:'ok',version:SITE_VERSION,buildId,commit:/^[0-9a-f]{32}$/i.test(commit)?commit:''},{headers:{'Cache-Control':'no-store'}});
}
