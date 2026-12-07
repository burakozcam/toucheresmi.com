import type { Metadata } from "next";
import { SITE_NAME } from "../config/site";

type PublicPageSEO = {
  path: string;
  title: string;
  description: string;
  image?: string;
};

export function publicPageMetadata({ path, title, description, image = "/opengraph-image" }: PublicPageSEO): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "tr_TR",
      siteName: SITE_NAME,
      title,
      description,
      url: path,
      images: [{ url: image, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export function conciseDescription(value: string, maxLength = 160): string {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength - 1);
  const wordEnd = cut.lastIndexOf(" ");
  return `${cut.slice(0, wordEnd > maxLength * 0.7 ? wordEnd : cut.length).trimEnd()}…`;
}
