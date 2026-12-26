import type { NextConfig } from "next";
const {releaseHeaders}=require("./scripts/release-headers.cjs");

const {seoRedirects}=require('./scripts/seo-routing.cjs');

const nextConfig: NextConfig = {
  // Resolve metadata (and missing-resource status) before streaming any HTML.
  htmlLimitedBots: /.*/,
  outputFileTracingIncludes: { '/araclar/*': ['./server-assets/pdf-tools/**/*'] },
  async redirects(){return seoRedirects;},
  // Avoid child-process module resolution failures on Node 22 build hosts.
  experimental: {
    webpackBuildWorker: false,
    ...(process.env.KS_LOW_RESOURCE_BUILD === "1"
      ? { cpus: 1, workerThreads: false, memoryBasedWorkersCount: false }
      : {}),
  },
  async headers() {
    const apiOrigin = new URL(process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").origin;
    const localSpeechOrigin=process.env.NODE_ENV==="development"?" http://127.0.0.1:3223":"";
    const csp = ["default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self'", "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://www.google.com https://www.gstatic.com https://challenges.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com"+(process.env.NODE_ENV!=="production"?" 'unsafe-eval'":""), "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src 'self' data: https://fonts.gstatic.com", `img-src 'self' data: blob: ${apiOrigin}`, `connect-src 'self' ${apiOrigin}${localSpeechOrigin} https://www.google.com https://www.gstatic.com https://challenges.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com https://api.bigdatacloud.net`, "worker-src 'self' blob:", "frame-src 'self' https://www.youtube-nocookie.com blob: https://www.google.com https://recaptcha.google.com https://maps.google.com https://challenges.cloudflare.com"].join("; ");
    return releaseHeaders([
      {source:"/:path*",headers:[{key:"Content-Security-Policy",value:csp},{key:"X-Content-Type-Options",value:"nosniff"},{key:"X-Frame-Options",value:"SAMEORIGIN"},{key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},{key:"Permissions-Policy",value:"camera=(self), microphone=(), on-device-speech-recognition=(), geolocation=()"},...(process.env.NODE_ENV==="production"?[{key:"Strict-Transport-Security",value:"max-age=31536000"}]:[])]},
      ...["/gecici-giris","/panel/:path*","/sonuclar/:path*","/sonuclarim/:path*","/login","/sifremi-unuttum","/hesap-kur/:path*","/fmt-paylasim/:path*","/dosya-paylasim/:path*","/pdf-paylasim/:path*","/uye-ol","/release-candidate"].map(source=>({source,headers:[{key:"Cache-Control",value:"private, no-store"},{key:"X-Robots-Tag",value:"noindex, nofollow"}]})),
      ...["/","/demo/ogrenci","/sonuclarim"].map(source=>({source,headers:[{key:"Permissions-Policy",value:"camera=(self), microphone=(self), on-device-speech-recognition=(self), geolocation=()"}]})),
      // Only the fixed device worker can import integrity-checked in-memory ORT modules.
      // The document script policy and all API/auth gates remain in force.
      {source:"/voice-engine/seda-worker.js",headers:[{key:"Content-Security-Policy",value:"default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"}]},
      {source:"/voice-engine/vosk-worker.js",headers:[{key:"Content-Security-Policy",value:"default-src 'none'; script-src 'self' blob: 'wasm-unsafe-eval'; connect-src 'self' blob:; worker-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'"}]},
      { source: "/sonuclar", headers: [{key:"Permissions-Policy",value:"camera=(self), microphone=(self), on-device-speech-recognition=(self), geolocation=(self)"}] },
      { source: "/sifremi-unuttum", headers: [{key:"Referrer-Policy",value:"no-referrer"}] },
      { source: "/gecici-giris", headers: [{key:"Referrer-Policy",value:"no-referrer"}] },
      ...["/cevap-anahtarlari/:path*","/sitemap.xml"].map(source=>({source,headers:[{key:"Cache-Control",value:"no-store, max-age=0"}]})),
      { source: "/rebuilder.html", headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] },
      { source: "/araclar/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }] },
    ]);
  },
};

export default nextConfig;
