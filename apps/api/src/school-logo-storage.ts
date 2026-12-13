import fs from 'node:fs/promises';
import {constants} from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type {Response} from 'express';
import type {SchoolLogo} from '@prisma/client';
import {env} from './config';
export const schoolLogoSelect={revision:true,width:true,height:true} as const;
const directory=path.resolve(env.STORAGE_DIR,'school-logos');
const safeName=(name:string)=>/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.png$/.test(name);
async function privateDirectory(create=false){
 if(create)await fs.mkdir(directory,{recursive:true,mode:0o700});
 const stat=await fs.lstat(directory);if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('Invalid school logo directory');
}
export async function writeSchoolLogo(bytes:Buffer){
 await privateDirectory(true);const storedName=crypto.randomUUID()+'.png';
 const file=await fs.open(path.join(directory,storedName),constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
 try{await file.writeFile(bytes);await file.sync();}catch(error){await file.close();await removeSchoolLogo(storedName);throw error;}await file.close();return storedName;
}
export async function removeSchoolLogo(storedName:string){
 if(!safeName(storedName))return;
 try{await privateDirectory();await fs.unlink(path.join(directory,storedName));}catch{/* Committed metadata is authoritative; no broad storage cleanup. */}
}
export async function readSchoolLogo(logo:Pick<SchoolLogo,'storedName'|'checksum'|'size'>|null|undefined):Promise<Buffer|undefined>{
 if(!logo||!safeName(logo.storedName)||logo.size<=0||logo.size>512*1024)return;
 let file:Awaited<ReturnType<typeof fs.open>>|undefined;
 try{await privateDirectory();file=await fs.open(path.join(directory,logo.storedName),constants.O_RDONLY|constants.O_NOFOLLOW);const stat=await file.stat();if(!stat.isFile()||stat.size!==logo.size)return;const bytes=await file.readFile();if(crypto.createHash('sha256').update(bytes).digest('hex')!==logo.checksum)return;return bytes;}catch{return;}finally{await file?.close().catch(()=>{});}
}
export async function sendSchoolLogo(response:Response,logo:SchoolLogo|null|undefined,revision?:unknown){
 response.setHeader('Cache-Control','private, no-store');response.vary('Authorization');response.setHeader('X-Content-Type-Options','nosniff');
 if(!logo||typeof revision==='string'&&revision!==logo.revision){response.status(404).end();return;}
 const bytes=await readSchoolLogo(logo);if(!bytes){response.status(404).end();return;}
 response.type('image/png').send(bytes);
}
