import {NextRequest,NextResponse} from 'next/server';
import {API_URL} from '../../../lib/api';
export async function POST(request:NextRequest){
 const origin=request.headers.get('origin');
 if(!origin||new URL(origin).host!==request.headers.get('host'))return NextResponse.json({error:'Kaynak doğrulanamadı.'},{status:403});
 const authorization=request.headers.get('authorization')??'';
 try{const upstream=await fetch(`${API_URL}/api/tools/authorize`,{headers:{Authorization:authorization},cache:'no-store'});const data=await upstream.json();if(!upstream.ok)return NextResponse.json(data,{status:upstream.status});const response=NextResponse.json(data);response.headers.set('Cache-Control','no-store');response.cookies.set('ks-tool-session',authorization.replace(/^Bearer /,''),{httpOnly:true,sameSite:'strict',secure:request.nextUrl.protocol==='https:',path:'/'});return response;}catch{return NextResponse.json({error:'Araç yetkisi doğrulanamadı.'},{status:503});}
}
export async function GET(request:NextRequest){const token=request.cookies.get('ks-tool-session')?.value;if(!token)return NextResponse.json({error:'Panelden giriş yapın.'},{status:401});const tool=request.nextUrl.searchParams.get('tool')??'';try{const r=await fetch(`${API_URL}/api/tools/authorize?tool=${encodeURIComponent(tool)}`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store'});return NextResponse.json(await r.json(),{status:r.status,headers:{'Cache-Control':'private, no-store'}});}catch{return NextResponse.json({error:'Yetki doğrulanamadı.'},{status:503});}}
