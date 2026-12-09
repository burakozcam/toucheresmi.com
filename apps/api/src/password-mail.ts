import {corporateMail} from "./mail-template";
export {escapeHtml} from "./mail-template";
import { env } from "./config";
import { sendMail, supportAddress } from "./mail-service";
export function passwordMail(kind:"RECOVERY"|"TEMPORARY"|"CHANGED", secret:string|undefined, admin=false, operation?:{id:string;expiresAt:Date}, memberAccount=false) {
  const origin = new URL(env.WEB_ORIGIN);
  if (origin.username || origin.password || !["https:","http:"].includes(origin.protocol) || process.env.NODE_ENV === "production" && origin.protocol !== "https:") throw new Error("INVALID_WEB_ORIGIN");
  const link=new URL(kind === "RECOVERY" ? "/sifremi-unuttum" : "/login",origin.origin);
  if(kind==="RECOVERY"&&operation){link.searchParams.set("request",operation.id);link.searchParams.set("expires",operation.expiresAt.toISOString());}
  const url=link.toString();
  const title = kind === "CHANGED" ? "Şifreniz değiştirildi" : kind === "TEMPORARY" ? "Tek kullanımlık geçici şifreniz" : memberAccount ? "Üye hesabı şifre kurtarma kodu" : "Bayi şifre kurtarma kodunuz";
  const intro = kind === "CHANGED" ? "Hesabınızın şifresi başarıyla değiştirildi. Önceki oturumlar ve güvenilir cihaz izinleri sonlandırıldı. Mevcut iki aşamalı doğrulama ayarlarınız korunur." : kind === "TEMPORARY" ? "Yetkili yönetici hesabınız için geçici bir giriş şifresi oluşturdu." : admin ? "Yetkili yönetici hesabınız için şifre kurtarma işlemini başlattı. Bu talep mevcut şifrenizi değiştirmez." : memberAccount ? "Üye hesabınızın şifresini kurtarmak için bu kodu kullanabilirsiniz. Bu talep mevcut şifrenizi değiştirmez." : "Bayi hesabınızın şifresini kurtarmak için bu kodu kullanabilirsiniz. Bu talep mevcut şifrenizi değiştirmez.";
  const rule = kind === "RECOVERY" ? "Kod, talep anından itibaren 10 dakika geçerlidir ve yalnız bir kez doğrulanabilir. Beş yanlış denemede geçersizleşir. Kurtarma sayfasında kodu girin, ardından en az 6 karakterlik yeni şifrenizi belirleyin." : kind === "TEMPORARY" ? "Bu şifre üretildiği andan itibaren 30 dakika geçerlidir. Yalnız bir başarılı girişte kullanılabilir; iki aşamalı doğrulamanız varsa yine gereklidir. İlk girişte kendi şifrenizi belirlemeden panel işlemleri açılamaz." : "Yeni şifreniz bu e-postada yer almaz. Bir sonraki girişte normal güvenlik ve iki aşamalı doğrulama kuralları uygulanır.";
  const safety = "Bu işlemi siz başlatmadıysanız kodu/şifreyi kimseyle paylaşmayın. Şifreniz bilginiz dışında değiştiyse hemen destekle iletişime geçin.";
  const support = supportAddress();
  return corporateMail({title,paragraphs:[intro,rule,safety,`Destek: ${support}`],secret,url});
}
export function memberRegistrationMail(code:string){
 return corporateMail({title:'E-posta adresini doğrula',secret:code,paragraphs:[
  'KurumsalSınav Üye hesabı oluşturma isteğin için doğrulama kodun:',
  'Kod 10 dakika geçerlidir ve yalnızca bir kez kullanılabilir. Beş hatalı denemeden sonra geçersizleşir.',
  'Bu işlemi sen başlatmadıysan kodu paylaşma ve e-postayı yok say.',
 ]});
}

export async function sendMemberRegistrationMail(to:string,code:string) {
  return sendMail({to,...memberRegistrationMail(code)});
}
export async function sendPasswordMail(to:string,kind:"RECOVERY"|"TEMPORARY"|"CHANGED",secret?:string,admin=false, operation?:{id:string;expiresAt:Date},memberAccount=false) {
  return sendMail({to,...passwordMail(kind,secret,admin,operation,memberAccount)});
}
