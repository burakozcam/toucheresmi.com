import type { Metadata } from "next";
import { publicPageMetadata } from "../../lib/seo";

export const metadata: Metadata = publicPageMetadata({
  path: "/cevap-anahtarlari",
  title: "Deneme Sınavı Cevap Anahtarları",
  description: "1–12. sınıf deneme sınavı cevap anahtarlarını ve kazanım dosyalarını yayınevi, sınıf ve sınav adına göre bulun; yayımlanmış dosyaları inceleyin.",
});

export default function AnswerKeysLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
