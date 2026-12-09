import {NextResponse} from 'next/server';
import {SITE_VERSION} from '../../../config/site';

export const dynamic='force-dynamic';
export async function GET(){
 const commit=process.env.NEXT_PUBLIC_BUILD_COMMIT??'';
 return NextResponse.json({status:'ok',version:SITE_VERSION,commit:/^[0-9a-f]{32}$/i.test(commit)?commit:''},{headers:{'Cache-Control':'no-store'}});
}
