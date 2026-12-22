import {googleVerification} from '../lib/seo-policy';
import {Suspense} from "react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SITE_NAME, SITE_URL, SITE_VERSION } from "../config/site";
import "./styles.css";
import "./interactions.css";
import AnalyticsConsent from "./analytics-consent";
import VisitorTracker from "./visitor-tracker";
import ClientDiagnostics from './client-diagnostics';
import BackToTop from "./back-to-top";

import './v149.css';
import './v150.css';
import './v152.css';
import './v153.css';
import './v154.css';
import './v155.css';
import './v156.css';
import './v157.css';
import './v158.css';
import './v159.css';
import './session-gate.css';
import './v160.css';
import './v161.css';
import './v164.css';
import './v165.css';
import './v166.css';
import './v167.css';
import './v168.css';
import './v169.css';
import './stabilization.css';
import './assistant-v172.css';

export const metadata: Metadata = {
  verification: {google:googleVerification(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION)},
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kurumsal Sınav | Sınav, Sonuç ve Değerlendirme",
    template: "%s | Kurumsal Sınav",
  },
  description: "Deneme sınavı cevap anahtarlarını bulun, sonuçları görüntüleyin ve sınav değerlendirme araçlarını kullanın.",
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "tr_TR",
    siteName: SITE_NAME,
    title: "Kurumsal Sınav | Sınav, Sonuç ve Değerlendirme",
    description: "Deneme sınavı cevap anahtarlarını bulun, sonuçları görüntüleyin ve sınav değerlendirme araçlarını kullanın.",
    url: SITE_URL,
    images: [{ url: `${SITE_URL}/opengraph-image`, width: 1200, height: 630, type: "image/png", alt: "Kurumsal Sınav" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kurumsal Sınav | Sınav, Sonuç ve Değerlendirme",
    description: "Deneme sınavı cevap anahtarlarını bulun, sonuçları görüntüleyin ve sınav değerlendirme araçlarını kullanın.",
  },
  icons: { icon: [{ url: `/favicon.svg?v=${SITE_VERSION.slice(1)}`, type: "image/svg+xml" }] },
};

import NavigationProgress from "./navigation-progress";
import SessionObserver from "./session-observer";
import "./v174.css";
import "./design-system.css";
import "./experience.css";
import "./v177.css";
import "./v178.css";
import "./v180.css";
import "./v181.css";
import "./v183.css";
import "./v185.css";
import "./v186.css";
import "./v187.css";
import "./v188.css";
import "./v189.css";
import "./v190.css";
import "./v191.css";
import SharedSky from "./shared-sky";

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="tr" data-theme="light" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{__html: "try{document.documentElement.dataset.theme=localStorage.getItem('kurumsal-theme')==='dark'?'dark':'light'}catch(e){}"}}/></head>
      <body className="ks-app"><SessionObserver/><ClientDiagnostics/><Suspense fallback={null}><NavigationProgress/></Suspense><VisitorTracker/><SharedSky>{children}</SharedSky><AnalyticsConsent/><BackToTop/></body>
    </html>
  );
}
