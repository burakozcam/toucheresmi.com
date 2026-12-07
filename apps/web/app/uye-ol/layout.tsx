import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Ücretsiz Üye Ol",
  description: "Üyelik hesabı oluşturmak için e-posta adresinizi doğrulayın.",
  alternates: { canonical: "/uye-ol" },
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function SignupLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
