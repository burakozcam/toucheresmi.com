import nodemailer, { type SendMailOptions } from "nodemailer";
import {corporateMail} from "./mail-template";
import { env } from "./config";
// Injection is in-process and test-only. No HTTP endpoint or production environment flag.
let testTransport: {sendMail(options: SendMailOptions): Promise<any>} | undefined;
export function setTestMailTransport(transport?: typeof testTransport) {
  if (process.env.NODE_ENV !== "test") throw new Error("Test transport is unavailable.");
  testTransport = transport;
}
let smtp: ReturnType<typeof nodemailer.createTransport> | undefined;
export function mailConfigured() { return !!testTransport || !!env.SMTP_HOST; }
export function supportAddress() { return env.SMTP_FROM || env.SMTP_USER || env.CONTACT_EMAIL; }
export async function sendMail(input: Omit<SendMailOptions,"from">&{category?:'transactional'|'marketing'}) {
  const {category='transactional',...options}=input;
  // No campaign sender/IYS integration is enabled by this release. A consent is not a delivery authorization.
  if(category==='marketing')throw new Error('MARKETING_DISABLED_PENDING_LEGAL_IYS_REVIEW');
  if (!mailConfigured()) throw new Error("MAIL_NOT_CONFIGURED");
  smtp ??= nodemailer.createTransport({ host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_PORT === 465,
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 10000,
    ...(env.SMTP_USER && env.SMTP_PASSWORD ? {auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD}} : {}) });
  // All system mail has an HTML and plain-text alternative. The SMTP sender stays unchanged.
  const rendered=options.html?{}:corporateMail({title:String(options.subject??'Hesap bildirimi'),paragraphs:[String(options.text??'')]});
  const result = await (testTransport || smtp).sendMail({...rendered,...options, from: supportAddress(),disableFileAccess:false,disableUrlAccess:true});
  if (!Array.isArray(result.accepted) || !result.accepted.length || result.rejected?.length) throw new Error("MAIL_NOT_ACCEPTED");
  // SMTP acceptance is not evidence of inbox delivery.
  return {accepted:true as const};
}
