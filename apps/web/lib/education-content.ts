export type EducationSection = { title: string; paragraphs: string[]; formula?: string };
export type EducationArticle = {
  slug: string;
  title: string;
  description: string;
  sections: EducationSection[];
  related: { href: string; label: string }[];
  sources?: { href: string; label: string }[];
};
export const educationUpdatedAt = '2026-12-20';
export const examSources = [
  {label:'2026 ÖSYM YKS Kılavuzu',href:'https://www.osym.gov.tr/2026yuksekogretim-kurumlari-sinavi-yks-kilavuzu'},
  {label:'2026 MEB LGS Başvuru ve Uygulama Kılavuzu',href:'https://odsgm.meb.gov.tr/meb_iys_dosyalar/2026_04/69cfb9daaf8f2557696260_LGS_Basvuru_ve_Uygulama_K%C4%B1lavuzu_2026.pdf'},
];
