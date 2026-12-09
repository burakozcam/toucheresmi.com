import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import {z} from "zod";
const scrypt=(value:string,salt:string,length:number,options:crypto.ScryptOptions)=>new Promise<Buffer>((resolve,reject)=>crypto.scrypt(value,salt,length,options,(error,key)=>error?reject(error):resolve(key)));
import {passwordIssue,passwordMinimum} from '../lib/password-policy';
export function passwordProblem(value:string){return passwordIssue(value,15);}
export const newPasswordSchema=z.string().max(256).refine(v=>!passwordProblem(v),{message:"Şifre en az 15 karakter olmalı ve yaygın/zayıf bir şifre olmamalıdır."});
export const normalPasswordSchema=z.string().max(256).refine(v=>!passwordIssue(v),{message:'Şifre 6–128 karakter olmalı ve yaygın/zayıf bir şifre olmamalıdır.'});
export function rolePasswordProblem(value:string,role:string){return passwordIssue(value,passwordMinimum(role));}
export async function hashPassword(value:string){const salt=crypto.randomBytes(16).toString("hex"),key=await scrypt(value,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}) as Buffer;return `scrypt$32768$${salt}$${key.toString("hex")}`;}
export async function verifyPassword(value:string,hash:string){if(!hash.startsWith("scrypt$"))return bcrypt.compare(value,hash);const [scheme,n,salt,key]=hash.split("$");if(scheme!=="scrypt"||n!=="32768"||!/^\w{32}$/.test(salt)||!/^[0-9a-f]{128}$/.test(key))return false;const derived=await scrypt(value,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}) as Buffer;return crypto.timingSafeEqual(derived,Buffer.from(key,"hex"));}
