import manifest from "../../../package.json";
export const SITE_VERSION = `v${manifest.version}`;
export const SITE_RELEASE_MONTH = "2026-12";
export const SITE_URL = "https://kurumsalsinav.com";
export const SITE_NAME = "Kurumsal Sınav";
export const LGS_EXAM_DATE = "2027-06-13";
export const YKS_EXAM_DATE = "2027-06-19";
export const EXAM_DATE_SOURCES = {
  lgs: "https://www.meb.gov.tr/lgs-kapsamindaki-merkezi-sinavin-tarihi-belli-oldu/haber/42348/tr",
  yks: "https://www.osym.gov.tr/yks-19-20-haziran-2027de-yapilacak",
};

const commitPrefix = process.env.NEXT_PUBLIC_BUILD_COMMIT ?? "";
export const buildId = /^[0-9a-f]{32}$/i.test(commitPrefix)
  ? commitPrefix.toUpperCase().match(/.{8}/g)?.join("-")
  : undefined;
