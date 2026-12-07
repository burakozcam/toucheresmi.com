import type { Metadata } from "next";
import { publicPageMetadata } from "../../lib/seo";

export const metadata: Metadata = publicPageMetadata({
  path: "/contact",
  title: "Kurumsal Sınav İletişim ve Destek",
  description: "Kurumsal Sınav destek ekibine soru, öneri veya güvenlik bildirimi göndermek için iletişim formunu kullanın.",
});

export default function ContactLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
