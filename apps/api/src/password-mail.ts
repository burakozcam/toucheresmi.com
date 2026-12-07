import path from "node:path";
import { env } from "./config";
import { sendMail, supportAddress } from "./mail-service";
export const escapeHtml = (value:string) => value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function passwordMail(kind:"RECOVERY"|"TEMPORARY"|"CHANGED", secret:string|undefined, admin=false, operation?:{id:string;expiresAt:Date}, memberAccount=false) {
  const origin = new URL(env.WEB_ORIGIN);
  if (origin.username || origin.password || !["https:","http:"].includes(origin.protocol) || process.env.NODE_ENV === "production" && origin.protocol !== "https:") throw new Error("INVALID_WEB_ORIGIN");
  const link=new URL(kind === "RECOVERY" ? "/sifremi-unuttum" : "/login",origin.origin);
  if(kind==="RECOVERY"&&operation){link.searchParams.set("request",operation.id);link.searchParams.set("expires",operation.expiresAt.toISOString());}
  const url=link.toString();
  const title = kind === "CHANGED" ? "Şifreniz değiştirildi" : kind === "TEMPORARY" ? "Tek kullanımlık geçici şifreniz" : memberAccount ? "Üye hesabı şifre kurtarma kodu" : "Bayi şifre kurtarma kodunuz";
  const intro = kind === "CHANGED" ? "Hesabınızın şifresi başarıyla değiştirildi. Önceki oturumlar ve güvenilir cihaz izinleri sonlandırıldı. Mevcut iki aşamalı doğrulama ayarlarınız korunur." : kind === "TEMPORARY" ? "Yetkili yönetici hesabınız için geçici bir giriş şifresi oluşturdu." : admin ? "Yetkili yönetici hesabınız için şifre kurtarma işlemini başlattı. Bu talep mevcut şifrenizi değiştirmez." : memberAccount ? "Üye hesabınızın şifresini kurtarmak için bu kodu kullanabilirsiniz. Bu talep mevcut şifrenizi değiştirmez." : "Bayi hesabınızın şifresini kurtarmak için bu kodu kullanabilirsiniz. Bu talep mevcut şifrenizi değiştirmez.";
  const rule = kind === "RECOVERY" ? "Kod, talep anından itibaren 10 dakika geçerlidir ve yalnız bir kez doğrulanabilir. Beş yanlış denemede geçersizleşir. Kurtarma sayfasında kodu girin, ardından en az 15 karakterlik yeni şifrenizi belirleyin." : kind === "TEMPORARY" ? "Bu şifre üretildiği andan itibaren 30 dakika geçerlidir. Yalnız bir başarılı girişte kullanılabilir; iki aşamalı doğrulamanız varsa yine gereklidir. İlk girişte kendi şifrenizi belirlemeden panel işlemleri açılamaz." : "Yeni şifreniz bu e-postada yer almaz. Bir sonraki girişte normal güvenlik ve iki aşamalı doğrulama kuralları uygulanır.";
  const safety = "Bu işlemi siz başlatmadıysanız kodu/şifreyi kimseyle paylaşmayın. Şifreniz bilginiz dışında değiştiyse hemen destekle iletişime geçin.";
  const support = supportAddress();
  const text = [`KurumsalSınav · kurumsalsinav.com`,title,intro,secret || "",rule,url,safety,`Destek: ${support}`].filter(Boolean).join("\n\n");
  const html = `<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#eff4f8;color:#172b4d;font-family:Arial,sans-serif"><table role="presentation" width="100%" style="padding:24px 12px"><tr><td align="center"><table role="presentation" width="600" style="width:100%;max-width:600px;background:#fff;border:1px solid #d8e4ed;border-radius:12px"><tr><td style="padding:24px;background:#172b4d;color:white"><img src="cid:ks-brand" width="48" height="48" alt="KurumsalSınav K logosu" style="vertical-align:middle"> <strong>KurumsalSınav · kurumsalsinav.com</strong></td></tr><tr><td style="padding:28px;line-height:1.65;font-size:16px;overflow-wrap:anywhere"><h1 style="font-size:24px">${title}</h1><p>${intro}</p>${secret?`<p style="padding:18px;background:#e5f6f5;border-left:4px solid #259b9f;font-size:24px;font-family:monospace;word-break:break-all">${escapeHtml(secret)}</p>`:""}<p>${rule}</p><p><a href="${escapeHtml(url)}" style="color:#126675">Güvenli siteye devam et</a></p><p>${safety}</p><p>Destek: <a href="mailto:${escapeHtml(support)}">${escapeHtml(support)}</a></p></td></tr></table></td></tr></table></body></html>`;
  return {subject:`KurumsalSınav — ${title}`,text,html,attachments:[{filename:"kurumsalsinav.png",path:path.join(__dirname,"../assets/branding/mail-logo.png"),cid:"ks-brand",contentType:"image/png"}]};
}
export function memberRegistrationMail(code:string) {
  const title="E-posta adresini doğrula";
  const intro="KurumsalSınav Üye hesabı oluşturma isteğin için doğrulama kodun:";
  const rule="Kod 10 dakika geçerlidir ve yalnızca bir kez kullanılabilir. Beş hatalı denemeden sonra geçersizleşir.";
  const safety="Bu işlemi sen başlatmadıysan kodu paylaşma ve e-postayı yok say.";
  const text=[`KurumsalSınav · kurumsalsinav.com`,title,intro,code,rule,safety].join("\n\n");
  const html=`<!doctype html><html lang="tr"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0;background:#eff4f8;color:#172b4d;font-family:Arial,sans-serif"><table role="presentation" width="100%" style="padding:24px 12px"><tr><td align="center"><table role="presentation" width="600" style="width:100%;max-width:600px;background:#fff;border:1px solid #d8e4ed;border-radius:12px"><tr><td style="padding:24px;background:#172b4d;color:white"><img src="cid:ks-brand" width="48" height="48" alt="KurumsalSınav K logosu" style="vertical-align:middle"> <strong>KurumsalSınav · kurumsalsinav.com</strong></td></tr><tr><td style="padding:28px;line-height:1.65;font-size:16px;overflow-wrap:anywhere"><h1 style="font-size:24px">${title}</h1><p>${intro}</p><p style="padding:18px;background:#f1edff;border-left:4px solid #7047d8;font-size:32px;letter-spacing:8px;font-family:monospace;text-align:center">${escapeHtml(code)}</p><p>${rule}</p><p>${safety}</p></td></tr></table></td></tr></table></body></html>`;
  return {subject:`KurumsalSınav — ${title}`,text,html,attachments:[{filename:"kurumsalsinav.png",path:path.join(__dirname,"../assets/branding/mail-logo.png"),cid:"ks-brand",contentType:"image/png"}]};
}
export async function sendMemberRegistrationMail(to:string,code:string) {
  return sendMail({to,...memberRegistrationMail(code)});
}
export async function sendPasswordMail(to:string,kind:"RECOVERY"|"TEMPORARY"|"CHANGED",secret?:string,admin=false, operation?:{id:string;expiresAt:Date},memberAccount=false) {
  return sendMail({to,...passwordMail(kind,secret,admin,operation,memberAccount)});
}
