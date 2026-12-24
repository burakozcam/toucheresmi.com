"use client";
import './operations-modern.css';
import OperationCenter from '../operation-center';
import CommandPalette from '../command-palette';
import WorkspaceHeading from './workspace-heading';
import RoleQuickStart from './role-quick-start';
import BrandMark from "../brand-mark";
import {panelPreparationPending,finishPanelPreparation} from '../../lib/panel-preparation';
import {institutionSectionAllowed} from "../../../api/lib/institution-capabilities";
import {checkedAccount} from '../../lib/session-bootstrap';
import {activateViewSession,updateViewScope,clearSessionViews} from '../../lib/session-view-cache';
import {currentAcademicYear} from "../../../api/lib/academic-year";
import SessionGate from './session-gate';
import LoginSessionScreen from '../login-session-screen';
import {sessionDisplayName} from '../../lib/session-greeting';
import {ROLE_LABELS,notificationCounts} from '../../lib/access-labels';
const SupportWorkspace=dynamic(()=>import('./support-workspace'));
const TemporaryMembers=dynamic(()=>import('./temporary-members'));
const TemporaryFmt=dynamic(()=>import('./temporary-fmt'));
import dynamic from "next/dynamic";
import {capabilityAllowed} from "../../../api/lib/dealer-capabilities";
import {canonicalSection,canOpenSection} from "../../lib/panel-navigation";
const FmtWorkspace=dynamic(()=>import("./fmt-workspace"),{loading:()=> <p role="status">FMT çalışma alanı yükleniyor…</p>});
import HelpLauncher from "./help-launcher";
import Announcements from "./announcements";
import SidebarResize from "./sidebar-resize";
import {usePanelMenu} from "./use-panel-menu";
const OwnerArcade=dynamic(()=>import("../owner-arcade"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
import ActionButton from "./action-button";
const DealerManagement=dynamic(()=>import("./dealer-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const DealerActivities=dynamic(()=>import("./dealer-activities"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
import DealerStatus, {type DealerPolicy} from "./dealer-status";
import {startVisiblePolling} from "../../lib/visible-polling";
const AccountSecurity=dynamic(()=>import("./account-security"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ExamWorkspace=dynamic(()=>import("./exam-workspace"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ResultEditor=dynamic(()=>import("./result-editor"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
import UiIcon from "../ui-icon";
const PublisherLogos=dynamic(()=>import("./publisher-logos"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const SystemCenter=dynamic(()=>import("./system-center"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const BlogManagement=dynamic(()=>import("./blog-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const FileManagement=dynamic(()=>import("./file-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
import { readProfileImage } from "../../lib/admin-request";
import TurkishFlag from "../turkish-flag";
import ReleaseMark from "../release-mark";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, FormEvent } from "react";
import ThemeToggle from "../theme-toggle";
import PasswordSetup from "./password-setup";
const PdfEditor=dynamic(()=>import("../pdf-duzenleyici/editor"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ScheduleManagement=dynamic(()=>import("./schedule-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const Calendar=dynamic(()=>import("../sinav-takvimi/schedule-calendar"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const StudentCodeManagement=dynamic(()=>import("./student-code-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const CountdownManagement=dynamic(()=>import('./countdown-management'));
const CampusSettings=dynamic(()=>import('./campus-settings'));
const StoreManagement=dynamic(()=>import("./store-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const PublisherManagement=dynamic(()=>import("./publisher-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const AnswerKeyManagement=dynamic(()=>import("./answer-key-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const RegistrationRequests=dynamic(()=>import("./registration-requests"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const InstitutionHome=dynamic(()=>import('./institution-home'));
const InstitutionAccounts=dynamic(()=>import('./institution-accounts'));
const HomeStatisticsManagement=dynamic(()=>import('./home-statistics-management'));
const ActionItems=dynamic(()=>import('./action-items'));
const SchoolManagement=dynamic(()=>import("./institution-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const TestCenter=dynamic(()=>import("./test-center"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ExamManagement=dynamic(()=>import("./exam-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const FmtManager=dynamic(()=>import("./fmt-manager"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const OpticalEvaluation=dynamic(()=>import("./optical-evaluation"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ExamResults=dynamic(()=>import("./exam-results"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ResultDeletion=dynamic(()=>import("./result-deletion"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});

const ShareLinks=dynamic(()=>import("./share-links"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const FmtSharing=dynamic(()=>import("./fmt-sharing"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const ReaderAccounts=dynamic(()=>import("./reader-accounts"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const TxtConverter=dynamic(()=>import("./txt-converter"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
import MotivationBanner from "./motivation-banner";
const ContactInbox=dynamic(()=>import("./contact-inbox"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const SearchHistory=dynamic(()=>import("./search-history"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
const AuditLogManagement=dynamic(()=>import("./audit-log-management"),{loading:()=> <div className="panel-loading" role="status" aria-busy="true">Ekran yükleniyor…</div>});
import { API_URL } from "../../lib/api";

const ReevaluationCenter=dynamic(()=>import("./reevaluation-center"),{loading:()=> <p role="status">Yeniden değerlendirme yükleniyor…</p>});
const ExportCenter=dynamic(()=>import("./export-center"),{loading:()=> <p role="status">Dışa Aktarım Merkezi yükleniyor…</p>});
const BackupCenter=dynamic(()=>import("./backup-center"));
const ExamAnalytics=dynamic(()=>import('./exam-analytics'));
const EExamManagement=dynamic(()=>import('./e-exam-management'));
const AdminDashboard=dynamic(()=>import("./admin-dashboard"));
const AdminNotes=dynamic(()=>import("./admin-notes"));
const HighSchoolKeys=dynamic(()=>import('./high-school-keys'),{loading:()=> <p role="status">Lise cevap anahtarları yükleniyor…</p>});

const YksScoring=dynamic(()=>import('./yks-scoring'),{loading:()=> <p role="status">YKS katsayı merkezi yükleniyor…</p>});
const YksWorkspace=dynamic(()=>import('./yks-workspace'),{loading:()=> <p role="status">YKS çalışma alanı yükleniyor…</p>});
const PrivacyCenter=dynamic(()=>import("./privacy-center"),{loading:()=> <p role="status">Gizlilik merkezi yükleniyor…</p>});
type Section = "privacy-center" | "yks-scoring"|"yks-exam"|"yks-results"|"yks-reevaluate"|"yks-edit"|"yks-delete"|"yks-fmt"| "high-school-keys" | "home-statistics" | "institution-accounts" | "action-items" | "campus" | "notes" | "e-students" | "e-exams" | "e-files" | "support-create" | "support-mine" | "support-inbox" | "temporary-members" | "export-center" | "backup-center" | "reevaluate" | "announcements" | "search-history" | "student-codes" | "store" | "dealers" | "dealer-activities" | "bulk-exams" | "result-editor" | "share-links" | "test-center" | "welcome" | "publisher-logos" | "system-center" | "blog" | "files" | "fmt-share" | "txt-converter" | "fmt-download" | "optical-keys" | "exam-records" | "data-delete" | "results" | "exam" | "fmt-upload" | "fmt-edit" | "fmt-delete" | "school-add" | "school-edit" | "school-delete" | "students" | "calendar" | "bird" | "snake" | "blocks" | "exam-schedule" | "rebuilder" | "pdf-tools" | "publishers" | "publisher-requests" | "answer-keys" | "system-users" | "contact-inbox" | "audit-logs" | "account";
type PanelAccess={capabilityOverrides:Record<string,boolean>|null;canCreateSchool:boolean;canEditSchool:boolean;canEvaluate:boolean;canDeleteResult:boolean;canEditResult:boolean;canReevaluate:boolean;canExport:boolean;regions:{publisherId:string|null;city:string|null;district:string|null}[];restrictedRegions:boolean;dailyStudentLimit:number|null};
type AuthUser = { institutionCapabilities?:Record<string,boolean>; panelAccess?:PanelAccess; temporary?:{id:string;scopes:string[];expiresAt:string}; canPlayGames?:boolean; impersonation?:{dealerName:string;expiresAt:string}|null; avatar?: string | null; id: string; email: string; firstName: string; lastName: string; phone?: string | null; mustChangePassword?: boolean; role: "TEMPORARY" | "SUPER_ADMIN" | "DEALER" | "MEMBER" | "SCHOOL_ADMIN" | "STUDENT" | "PARENT" };

const pages: Record<Section, { title: string; eyebrow: string; description: string; action: string }> = {
 campus:{title:"Kampüs Yayını",eyebrow:"YAYIN YÖNETİMİ",description:"Kampüsü herkese açın, kapatın veya yetkili önizleyin.",action:""},
 "support-create":{title:'Destek Talebi Oluştur',eyebrow:'DESTEK',description:'Sorunuzu güvenle bize iletin.',action:''},
 "privacy-center":{title:"Kişisel Veriler ve Gizlilik",eyebrow:"GİZLİLİK",description:"Kurum kayıtları, veri başvuruları ve durum takibi.",action:""},
 "support-mine":{title:'Destek Taleplerim',eyebrow:'DESTEK',description:'Yanıtlar ve güncel durumlar.',action:''},
 notes:{title:"Notlar",eyebrow:"",description:"Hesabınıza özel notlar.",action:""},
 "support-inbox":{title:'Destek Gelen Kutusu',eyebrow:'DESTEK',description:'Talepleri inceleyin ve yanıtlayın.',action:''},
 "temporary-members":{title:'Geçici Üyeler',eyebrow:'ERİŞİM',description:'Süreli ve sınırlı deneme erişimleri oluşturun.',action:''},
 "export-center":{title:"Dışa Aktarım Merkezi",eyebrow:"SİSTEM MERKEZİ",description:"Yetkili verilerin kapsamını kontrol ederek dosyalarınızı indirin.",action:""},
 "backup-center":{title:"Yedekleme ve Sürüm Kurtarma Merkezi",eyebrow:"SİSTEM MERKEZİ",description:"Gelecek sürümler için hazırlık.",action:""},
 reevaluate:{title:"Tekrar Değerlendir",eyebrow:"SINAV İŞLEMLERİ",description:"Mevcut sonuç sürümünü açın; güncel anahtarla önizleyip ONAYLA ile yeni sürüm oluşturun.",action:""},
 "search-history":{title:"Arama Geçmişi",eyebrow:"YÖNETİM",description:"Gönderilen aramalar ve en çok aranan ifadeler; son 30 gün.",action:""},
 dealers:{title:"Bayiler",eyebrow:"BAYİ YÖNETİMİ",description:"Hesaplar, işlem yetkileri, yayınevi bölgeleri ve günlük öğrenci kotaları.",action:""},
 "dealer-activities":{title:"Bayi Faaliyetleri",eyebrow:"İŞLEM TAKİBİ",description:"Değerlendirme, düzenleme, silme ve rapor işlemlerini inceleyin.",action:""},
 "e-students":{title:"Öğrenciler",eyebrow:"E-SINAV",description:"Excel öğrenci yükleme ve özel gruplar.",action:""},
 "e-exams":{title:"Sınav Atamaları",eyebrow:"E-SINAV",description:"Dijital optik atamaları, süre, teslim ve sonuç yayını.",action:""},
 "e-files":{title:"PDF Paylaşımı",eyebrow:"E-SINAV",description:"Öğrencilere özel PDF erişimleri.",action:""},
 "bulk-exams":{title:"Toplu Sınav Ekle",eyebrow:"SINAV YÖNETİMİ",description:"Excel sütunlarıyla çok sayıda sınav ve cevap anahtarı hazırlayın.",action:""},
 "result-editor":{title:"Sınav Verilerini Düzenle",eyebrow:"SINAV VERİLERİ",description:"Öğrenci ve cevap bilgilerini kontrol ederek yeni sonuç revizyonu oluşturun.",action:""},
 announcements:{title:"Duyurular",eyebrow:"ARAÇLAR",description:"Güncel duyurular ve duyuru geçmişi.",action:""},
 welcome:{title:"Yönetim paneline hoş geldiniz",eyebrow:"KURUMSAL SINAV",description:"Sınav ve değerlendirme işlemlerinize buradan başlayın.",action:""},
 "publisher-logos":{title:"Yayınevi Logoları",eyebrow:"GÖRSEL YÖNETİMİ",description:"Yayınevi logolarını toplu yükleyin ve yönetin.",action:"Logo yükle"},
 "system-center":{title:"Sistem Merkezi",eyebrow:"SÜPER YÖNETİM",description:"Sistem sağlığı, ziyaretçiler ve güvenlik olaylarını inceleyin.",action:"Yenile"},
 blog:{title:"Blog",eyebrow:"İÇERİK YÖNETİMİ",description:"Yazılarınızı görsellerle hazırlayın ve yayımlayın.",action:"Yazı ekle"},
 files:{title:"Dosya Yönetimi",eyebrow:"",description:"Dosyalarınızı yönetin ve güvenli paylaşım bağlantıları oluşturun.",action:"Dosya yükle"},
  "fmt-share": {title:"FMT Paylaş ve İndir",eyebrow:"SÜRELİ FMT PAYLAŞIMI",description:"7108, 8050 ve kayıtlı FMT dosyalarını ayrı ayrı veya birlikte süreli paylaşın.",action:"Paylaş"},
  "share-links": {title:"Paylaşım Bağlantıları",eyebrow:"PAYLAŞIM YÖNETİMİ",description:"FMT, cevap anahtarı PDF ve üyelik bağlantılarını yönetin.",action:"Bağlantıları yönet"},
  "fmt-download": {title:"FMT Paylaş ve İndir",eyebrow:"FMT DOSYALARI",description:"Optik okuma programınız için kayıtlı FMT şablonlarını indirin.",action:"FMT indir"},
  "txt-converter": {title:"FMT Merkezi",eyebrow:"OPTİK DOSYA ARAÇLARI",description:"TXT dosyanızı kayıtlı kaynak ve hedef FMT yerleşimleri arasında dönüştürün.",action:"FMT dönüştür"},
 results: { title: "Sınav Sonuçları", eyebrow: "", description: "Sınavınızı seçin, sonuçları inceleyin ve raporlarınızı indirin.", action: "Sonuç al" },
  exam: { title: "Sınav Değerlendir", eyebrow: "OPTİK DEĞERLENDİRME", description: "TXT dosyanızı FMT ve cevap anahtarıyla değerlendirin; sonuç listesi ve öğrenci karneleri alın.", action: "TXT seç" },
  "data-delete":{title:"Veri Silme",eyebrow:"",description:"TXT değerlendirme kayıtlarını kaldırın veya geri alın.",action:""},
  "test-center": {title:"Test Merkezi",eyebrow:"SALT OKUNUR TEST RAPORU",description:"Gerçek yerel test sonuçları ve çalıştırılmayan kontroller.",action:"Raporu görüntüle"},
  "exam-records": { title: "Sınav ve Cevap Anahtarı Yönetimi", eyebrow: "SINAV YÖNETİMİ", description: "Yayınevine göre sınav kaydı oluşturun, cevap anahtarını ekleyin ve kayıtları sınıf sınıf yönetin.", action: "Sınav ekle" },
  "optical-keys": { title: "Değerlendirme Anahtarları", eyebrow: "CEVAP ANAHTARLARI", description: "Soru cevapları, kitapçık eşleştirmeleri ve kazanımları değerlendirmeye hazırlayın.", action: "Anahtar ekle" },
  "fmt-upload": { title: "FMT Merkezi", eyebrow: "", description: "FMT şablonlarını yönetin, ekleyin ve paylaşın.", action: "FMT dosyası seç" },
  "fmt-edit": { title: "FMT Merkezi", eyebrow: "", description: "FMT şablonlarını yönetin, ekleyin ve paylaşın.", action: "Şablonları görüntüle" },
  "fmt-delete": { title: "FMT Merkezi", eyebrow: "", description: "FMT şablonlarını yönetin, ekleyin ve paylaşın.", action: "Şablonları görüntüle" },
  "home-statistics":{title:"Ana Sayfa İstatistikleri",eyebrow:"YÖNETİM",description:"Doğrulanmış rakamları yayımlayın.",action:"Düzenle"},
  "institution-accounts":{title:"Kurum Hesapları",eyebrow:"YÖNETİM",description:"Kurum girişlerini ve yetkilerini yönetin.",action:"Hesaplar"},
  "action-items":{title:"Yapılacak İşler",eyebrow:"YÖNETİM",description:"Gerçek sistem durumundan bekleyen işlemler.",action:"Görüntüle"},
  "school-add": { title: "Kurum Yönetimi", eyebrow: "KURUM YÖNETİMİ", description: "Kurum ekleyin, bilgilerini düzenleyin ve durumunu aynı ekranda yönetin.", action: "Yeni kurum ekle" },
  "school-edit": { title: "Kurum Düzenle", eyebrow: "KURUM YÖNETİMİ", description: "Kayıtlı kurum bilgilerini görüntüleyip güncelleyin.", action: "Kurumları görüntüle" },
  "school-delete": { title: "Kurum Durumu", eyebrow: "KURUM YÖNETİMİ", description: "İlişkili sınav ve değerlendirmeler korunarak kurumları pasife alın veya yeniden aktifleştirin.", action: "Kurumları görüntüle" },
  students: { title: "Öğrenci / Veli Hesapları", eyebrow: "SONUÇ ERİŞİMİ", description: "Öğrenci ve veli hesaplarını oluşturun, sonuçları bağlayın ve erişimleri yönetin.", action: "Hesap ekle" },
  calendar: { title: "Takvim", eyebrow: "TAKVİM", description: "Ana sayfadaki yayımlanmış sınav takvimini sınıf ve aya göre görüntüleyin.", action: "Bugüne git" },
  bird: { title: "K ile Uçma Zamanı", eyebrow: "K ARCADE", description: "K logomuzla kulelerin arasından uç, kendi rekorunu geç.", action: "Oyuna başla" },
  blocks: { title: "Blok Zamanı", eyebrow: "K ARCADE", description: "Parçaları yerleştir, satırları tamamla.", action: "Başlat" },
  snake: { title: "Kıvrıla Kıvrıla K", eyebrow: "K ARCADE", description: "K ile izini büyüt, kıvrımları takip et.", action: "Oyuna başla" },
  "exam-schedule": { title: "Sınav Takvimi", eyebrow: "KURUMSAL SINAVLAR", description: "Yayınevlerinin sınav tarihlerini Excel ile ekleyin, düzenleyin ve cevap anahtarlarıyla eşleştirin.", action: "Takvimi yönet" },
  rebuilder: { title: "Sınav Listesi Düzenleyici", eyebrow: "SINAV ARAÇLARI", description: "Öğrenci listenizi düzenleyin, derslik dağılımını planlayın ve çıktınızı indirin.", action: "Aracı aç" },
  "pdf-tools": { title: "PDF ve Belge Araçları", eyebrow: "DOSYA ARAÇLARI", description: "PDF ve Excel dosyalarını tarayıcınızda birleştirin, bölün veya dönüştürün.", action: "Aracı aç" },
  "student-codes": {title:"Öğrenci Erişim Kodları",eyebrow:"KİŞİSEL SONUÇ ERİŞİMİ",description:"Akademik yıl ve doğrulanmış sonuç bağlantılarıyla güvenli erişim.",action:"Öğrenci kodları"},
  store: {title:"Mağaza",eyebrow:"KATALOG YÖNETİMİ",description:"Ürün, kategori, marka ve mağaza ayarları.",action:"Mağaza"},
  publishers: { title: "Yayınevleri", eyebrow: "YAYINEVİ YÖNETİMİ", description: "Sisteme kayıtlı yayınevlerini görüntüleyin ve yayınevi talebi oluşturun.", action: "Yayınevi ekle" },
  "publisher-requests": { title: "Yayınevi Talepleri", eyebrow: "ONAY SÜRECİ", description: "Yayınevi ekleme taleplerini inceleyip onaylayın veya reddedin.", action: "Talep listesi" },
  "yks-scoring":{title:"YKS Katsayı ve Puanlama Yönetimi",eyebrow:"TYT",description:"Bağımsız deneme puanı profilleri ve sürümleri",action:""},
  "yks-exam":{title:"YKS Sınav Değerlendir",eyebrow:"TYT",description:"YKS optik önizleme ve net hesaplama",action:""},
  "yks-results":{title:"YKS Sınav Sonuçları",eyebrow:"TYT",description:"Kurum kapsamındaki TYT, AYT ve YDT sonuçları",action:""},
  "yks-reevaluate":{title:"YKS Tekrar Değerlendir",eyebrow:"TYT",description:"Açık onayla yeni sonuç sürümü",action:""},
  "yks-edit":{title:"YKS Sınav Verilerini Düzenle",eyebrow:"TYT",description:"Kaynağı koruyarak düzeltme ve yeni sürüm",action:""},
  "yks-delete":{title:"YKS Veri Silme",eyebrow:"TYT",description:"Kaynak ve geçmişi koruyan kaldırma",action:""},
  "yks-fmt":{title:"YKS FMT Merkezi",eyebrow:"YKS",description:"Fiziksel optik formatlar ve akademik profiller",action:""},
  "high-school-keys": {title:"YKS / Lise",eyebrow:"",description:"Lise sınavları ve bağımsız kitapçık cevap anahtarları",action:"Cevap anahtarı ekle"},
  "answer-keys": { title: "Cevap Anahtarları", eyebrow: "", description: "Sınav cevap anahtarı ve kazanım dosyalarını yönetin.", action: "Yeni dosya ekle" },
  "system-users": { title: "Üyeler", eyebrow: "SİSTEM YÖNETİMİ", description: "Üyelik taleplerini ve kullanıcı hesaplarını yönetin.", action: "Üye kayıtları" },
  "contact-inbox": { title: "Gelen Kutusu", eyebrow: "İLETİŞİM", description: "İletişim formundan gelen mesajları inceleyin ve okundu durumunu yönetin.", action: "Gelen kutusu" },
  "audit-logs": { title: "İşlem Kayıtları", eyebrow: "SİSTEM GÜVENLİĞİ", description: "Yönetici ve kullanıcı işlemlerini tarih ve kullanıcıya göre inceleyin.", action: "İşlem kayıtları" },
  account: { title: "Hesap Ayarları", eyebrow: "HESABIM", description: "Kişisel bilgilerinizi görüntüleyip güncelleyin.", action: "Bilgileri kaydet" },
};

const groups: { title: string; items: { id: Section; label: string; icon: string }[] }[] = [
  { title: "LGS / Ortaokul", items: [{ id: "exam", label: "Sınav Değerlendir", icon: "⇧" },{ id: "results", label: "Sınav Sonuçları", icon: "▥" },{id:"reevaluate",label:"Tekrar Değerlendir",icon:"refresh"}, { id: "exam-records", label: "Sınav ve Cevap Anahtarı Yönetimi", icon: "＋" },{id:"result-editor",label:"Sınav Verilerini Düzenle",icon:"pencil"},{id:"data-delete",label:"Veri Silme",icon:"⌫"}] },
  {title:"YKS / Lise",items:[{id:"yks-scoring",label:"Katsayı ve Puanlama Yönetimi",icon:"sliders"},{id:"yks-exam",label:"Sınav Değerlendir",icon:"⇧"},{id:"yks-results",label:"Sınav Sonuçları",icon:"▥"},{id:"yks-reevaluate",label:"Tekrar Değerlendir",icon:"refresh"},{id:"high-school-keys",label:"Sınav ve Cevap Anahtarı Yönetimi",icon:"＋"},{id:"yks-edit",label:"Sınav Verilerini Düzenle",icon:"pencil"},{id:"yks-delete",label:"Veri Silme",icon:"⌫"},{id:"yks-fmt",label:"FMT Merkezi",icon:"sliders"}]},
  { title: "FMT Merkezi", items: [{id:"fmt-upload",label:"FMT Yönetimi ve Paylaşım",icon:"sliders"},{id:"txt-converter",label:"FMT Dönüştürücü",icon:"convert"}] },
  { title: "Paylaşım Yönetimi", items: [{id:"share-links",label:"Paylaşım Bağlantıları",icon:"share"}] },
  { title: "Kurum Yönetimi", items: [{ id: "school-add", label: "Kurum Yönetimi", icon: "＋" }] },
  { title: "Yayınevleri", items: [{ id: "publishers", label: "Yayınevleri", icon: "▣" }] },
  { title: "Cevap Anahtarları", items: [{ id: "answer-keys", label: "Cevap Anahtarları", icon: "✦" }] },
  {title:"E-Sınav",items:[{id:"e-students",label:"Öğrenciler",icon:"♙"},{id:"e-exams",label:"Sınav Atamaları",icon:"▣"},{id:"e-files",label:"PDF Paylaşımı",icon:"▣"}]},
  { title: "Öğrenciler", items: [{ id: "students", label: "Öğrenci / Veli Hesapları", icon: "♙" }] },
  {title:"Mola Alanı",items:[{id:"bird",label:"Kule Rotası",icon:"↗"},{id:"blocks",label:"Blok Atölyesi",icon:"▦"},{id:"snake",label:"İz Takibi",icon:"〰"}]},
  { title: "Araçlar", items: [{id:"announcements",label:"Duyurular",icon:"✦"},{ id: "calendar", label: "Takvim", icon: "▦" }, { id: "rebuilder", label: "Sınav Listesi", icon: "▤" }, { id: "pdf-tools", label: "PDF ve Belge Araçları", icon: "▧" }] },
  { title: "Sistem Kullanıcıları", items: [{id:"dealers",label:"Bayiler",icon:"♙"},{id:"dealer-activities",label:"Bayi Faaliyetleri",icon:"≡"},{ id: "system-users", label: "Üye Kayıtları", icon: "♙" }] },
  {title:"Öğrenci Erişimi",items:[{id:"student-codes",label:"Öğrenci Erişim Kodları",icon:"▣"}]},
  {title:"Mağaza",items:[{id:"store",label:"Mağaza",icon:"▣"}]},
  { title: "Yönetim", items: [{id:"action-items",label:"Yapılacak İşler",icon:"check"},{id:"home-statistics",label:"Ana Sayfa İstatistikleri",icon:"results"},{id:"campus",label:"Kampüs Yayını",icon:"school"},{id:"notes",label:"Notlar",icon:"document"},{id:"search-history",label:"Arama Geçmişi",icon:"search"},{id:"test-center",label:"Test Merkezi",icon:"✓"},{id:"publisher-logos",label:"Yayınevi Logoları",icon:"▣"},{id:"system-center",label:"Sistem Merkezi",icon:"◈"},{id:"export-center",label:"Dışa Aktarım Merkezi",icon:"download"},{id:"backup-center",label:"Yedekleme ve Sürüm Kurtarma Merkezi",icon:"shield"},{id:"blog",label:"Blog",icon:"✎"},{id:"files",label:"Dosya Yönetimi",icon:"▣"},{ id: "contact-inbox", label: "Gelen Kutusu", icon: "✉" }, { id: "audit-logs", label: "İşlem Kayıtları", icon: "≡" }, { id: "exam-schedule", label: "Sınav Takvimi", icon: "▦" }] },
  {title:"Destek",items:[{id:"privacy-center",label:"Kişisel Veriler ve Gizlilik",icon:"key"},{id:"support-create",label:"Destek Talebi Oluştur",icon:"support"},{id:"support-mine",label:"Destek Taleplerim",icon:"support"},{id:"support-inbox",label:"Destek Gelen Kutusu",icon:"support"}]},
  {title:"Geçici Üyeler",items:[{id:"temporary-members",label:"Geçici Üyeler",icon:"key-clock"}]},
  { title: "Hesap", items: [{ id: "account", label: "Hesap Ayarları", icon: "⚙" }] },
];

export default function PanelPage() {
  const [commandStudentSearch,setCommandStudentSearch]=useState('');
  const router = useRouter();
  const [authAttempt,setAuthAttempt]=useState(0);
  const [connectionSlow,setConnectionSlow]=useState(false);
  const [authStage,setAuthStage]=useState(()=>panelPreparationPending()?"Giriş doğrulanıyor…":"Oturum bilgileri kontrol ediliyor…");
  const [capabilities,setCapabilities]=useState<Record<string,boolean>|null>(null);
  const [dealerPolicy,setDealerPolicy]=useState<DealerPolicy|null>(null);
  const [dealerPolicyError,setDealerPolicyError]=useState("");
  const [savedOpticalId,setSavedOpticalId]=useState<string>();
  const [resultSelection,setResultSelection]=useState<{schoolId:string;keyId:string}>();
  const [answerKeyTargetId,setAnswerKeyTargetId]=useState("");
  const [section, updateSection] = useState<Section>("welcome");
  const historyIndex=useRef(0), restoringHistory=useRef(false);
  const [openGroups,setOpenGroups]=useState<Record<string,boolean>>({});
  function mayLeave(next:Section){if(next===section)return true;if(!window.dispatchEvent(new Event('ks-panel-before-navigate',{cancelable:true})))return false;return !(section==='pdf-tools'&&document.querySelector('.pdf-editor iframe,.document-scanner')&&!confirm('PDF çalışma alanından ayrılınca düzenlemeler kapanacak. Belgelerinizi indirdiniz mi?'));}
  const [viewTarget,setViewTarget]=useState("");
  const setSection=(requested:Section,view="")=>{if(authUser?.role==='SCHOOL_ADMIN'&&!institutionSectionAllowed(canonicalSection(requested),authUser.institutionCapabilities))return;if(authUser?.role==='DEALER'&&!capabilityAllowed(capabilities,'menu:'+canonicalSection(requested)))return;const next=canonicalSection(requested) as Section;if(!canOpenSection(next,authUser?.role??'',authUser?.canPlayGames,authUser?.temporary?.scopes)||!mayLeave(next))return;window.dispatchEvent(new Event('ks-panel-navigation-start'));menu.afterNavigation();setViewTarget(view);updateSection(next);const url=new URL(location.href);url.search='';url.searchParams.set('section',next);if(view)url.searchParams.set(next==='exam'?'keyId':'view',view);history.pushState({ksPanelIndex:++historyIndex.current},'',url.pathname+url.search);};
  useEffect(()=>{window.dispatchEvent(new Event('ks-panel-navigation-ready'));},[section,viewTarget]);
  const [authorized, setAuthorized] = useState(false);
  const [sessionName,setSessionName]=useState("");
  const menu=usePanelMenu(authorized);
  const [profile, setProfile] = useState({ firstName: "", lastName: "", email: "", phone: "", avatar: null as string | null });
  const [profileSaving, setProfileSaving] = useState(false);
  const [authToken, setAuthToken] = useState("");
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const dealerExamAccess=authUser?.role==='TEMPORARY'&&authUser.temporary?.scopes.includes('DEALER_EXAMS');
  const panelRole=dealerExamAccess?'DEALER':authUser?.role;
  const [profileNotice, setProfileNotice] = useState("");
  useEffect(()=>{const refresh=(event:Event)=>{const next=(event as CustomEvent<AuthUser>).detail;setAuthUser(current=>current?.id===next?.id?{...current,...next}:current);};window.addEventListener('ks-account-refreshed',refresh);return()=>window.removeEventListener('ks-account-refreshed',refresh)},[]);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [notifications,setNotifications]=useState<Array<{id:string;section:string}>>([]);
  const [clock,setClock]=useState(Date.now());
  useEffect(()=>{
    if(!authToken||authUser?.role!=='TEMPORARY')return;
    return startVisiblePolling(async signal=>{
      setClock(Date.now());
      const r=await fetch(`${API_URL}/api/account`,{headers:{Authorization:`Bearer ${authToken}`},cache:'no-store',signal});
      if(signal.aborted)return;
      if(r.status===401){sessionStorage.removeItem('kurumsal-auth-token');sessionStorage.removeItem('kurumsal-auth-user');location.replace('/login?type=temporary');return;}
      if(!r.ok)return;
      const user=await r.json();if(!signal.aborted&&user.temporary)setAuthUser(user);
    },{intervalMs:60000,immediate:false});
  },[authToken,authUser?.role,authorized]);
  useEffect(()=>{
    if(!authorized||!authToken||!authUser||authUser.mustChangePassword||authUser.role==='TEMPORARY')return;
    return startVisiblePolling(async signal=>{
      const r=await fetch(`${API_URL}/api/panel-notifications`,{headers:{Authorization:`Bearer ${authToken}`},cache:'no-store',signal});
      if(!r.ok)return;
      const data=await r.json();if(!signal.aborted)setNotifications(data.notifications);
    },{intervalMs:60000,events:['ks-notifications-changed']});
  },[authToken,authUser?.role]);
  useEffect(()=>{
    if(!authToken||!authorized||(authUser?.role!=='DEALER'&&!dealerExamAccess))return;
    return startVisiblePolling(async signal=>{
      try{
        const r=await fetch(`${API_URL}/api/dealer-policy`,{headers:{Authorization:`Bearer ${authToken}`},cache:'no-store',signal});
        const d=await r.json();if(!r.ok){if([401,403].includes(r.status))clearSessionViews(authToken);throw Error(d.error??'Bayi yetkileri alınamadı.');}if(signal.aborted)return;
        updateViewScope(authToken,JSON.stringify({capabilities:d.capabilityOverrides??null,permissions:(['canCreateSchool','canEditSchool','canEvaluate','canDeleteResult','canEditResult','canReevaluate','canExport'] as const).map(k=>d[k]),regions:d.regions,restrictedRegions:d.restrictedRegions,limit:d.dailyStudentLimit}));setDealerPolicy(d);setDealerPolicyError('');setCapabilities(d.capabilityOverrides??null);
        const current=canonicalSection(new URLSearchParams(location.search).get('section')??'welcome');
        if(!capabilityAllowed(d.capabilityOverrides,'menu:'+current))updateSection('welcome');
      }catch(e){if(!signal.aborted)setDealerPolicyError((e as Error).message);}
    },{intervalMs:60000,events:['ks-dealer-usage-changed'],immediate:true});
  },[authToken,authUser?.role,authorized,dealerExamAccess]);
  const counts=notificationCounts(notifications,id=>canOpenSection(id,authUser?.role||'',false,authUser?.temporary?.scopes));
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadMessageError, setUnreadMessageError] = useState("");
  const rebuilderFrame = useRef<HTMLIFrameElement>(null);
  const pdfToolsFrame = useRef<HTMLIFrameElement>(null);


  useEffect(() => {
    const controller=new AbortController();let active=true;
    setProfileNotice('');setConnectionSlow(false);setAuthorized(false);setAuthUser(null);
    const slow=setTimeout(()=>{if(active)setConnectionSlow(true)},4000);
    const deadline=setTimeout(()=>controller.abort(new DOMException('Bağlantı zaman aşımına uğradı.','TimeoutError')),15000);
    const token=window.sessionStorage.getItem('kurumsal-auth-token');
    const cleanup=()=>{active=false;controller.abort();clearTimeout(slow);clearTimeout(deadline)};
    if(!token){clearSessionViews();if(sessionStorage.getItem('kurumsal-admin-session'))setProfileNotice('Bayi oturumu sonlandı. Kendi panelinize dönebilirsiniz.');else router.replace('/login');return cleanup;}
    setAuthToken(token);setSessionName('');
    const begun=performance.now();performance.mark('ks-panel-verification-start');
    void (async()=>{
      const account=await checkedAccount(token,controller.signal) as AuthUser;if(!active||controller.signal.aborted)return;
      performance.measure('ks-account-verification',{start:begun,end:performance.now()});
      if(account.role==='MEMBER'){router.replace('/araclar');return;}
      if(account.role==='STUDENT'||account.role==='PARENT'){router.replace('/sonuclarim');return;}
      activateViewSession(token);setSessionName(sessionDisplayName(account));
      sessionStorage.setItem('kurumsal-auth-user',JSON.stringify(account));
      // Render the restricted password state before any dealer or panel request.
      if(account.mustChangePassword){setAuthUser(account);setAuthStage('Yeni şifrenizi belirleyin.');return;}
      let initialCapabilities:Record<string,boolean>|null=null;
      if(account.role==='DEALER'||account.temporary?.scopes?.includes('DEALER_EXAMS')){
        const d=account.panelAccess;
        if(!d)throw Error('Bayi giriş yetkileri alınamadı. API ve Web sürümlerini kontrol ederek tekrar deneyin.');
        initialCapabilities=d.capabilityOverrides??null;setCapabilities(initialCapabilities);setDealerPolicy(null);setDealerPolicyError('');
        updateViewScope(token,JSON.stringify({capabilities:initialCapabilities,permissions:(['canCreateSchool','canEditSchool','canEvaluate','canDeleteResult','canEditResult','canReevaluate','canExport'] as const).map(k=>d[k]),regions:d.regions,restrictedRegions:d.restrictedRegions,limit:d.dailyStudentLimit}));
      }
      if(!active||controller.signal.aborted)return;
      const target=canonicalSection(new URLSearchParams(location.search).get('section')??'welcome');
      const next=(account.role!=='SCHOOL_ADMIN'||institutionSectionAllowed(target,account.institutionCapabilities))&&Object.prototype.hasOwnProperty.call(pages,target)&&canOpenSection(target,account.role,account.canPlayGames,account.temporary?.scopes)&&(account.role!=='DEALER'||capabilityAllowed(initialCapabilities,'menu:'+target))?target as Section:'welcome';
      const url=new URL(location.href);url.searchParams.set('section',next);setViewTarget(url.searchParams.get(next==='exam'?'keyId':'view')??'');updateSection(next);history.replaceState({ksPanelIndex:0},'',url.pathname+url.search);
      setProfile({firstName:account.firstName,lastName:account.lastName,email:account.email,phone:account.phone??'',avatar:account.avatar??null});
      setAuthUser(account);setAuthorized(true);performance.measure('ks-panel-authorized',{start:begun,end:performance.now()});
    })().catch(error=>{if(!active)return;if(error.status===401){clearSessionViews();sessionStorage.removeItem('kurumsal-auth-token');sessionStorage.removeItem('kurumsal-auth-user');if(!sessionStorage.getItem('kurumsal-admin-session')){router.replace('/login');return;}}setProfileNotice(controller.signal.reason?.name==='TimeoutError'?'Bağlantı 15 saniyede tamamlanamadı. Güvenle tekrar deneyebilirsiniz.':error.message||'Güncel hesap bilgilerine ulaşılamadı. Lütfen tekrar deneyin.');}).finally(()=>{clearTimeout(slow);clearTimeout(deadline);if(active){setConnectionSlow(false);finishPanelPreparation()}});
    return cleanup;
  }, [router,authAttempt]);

  useEffect(() => {
    if (!authorized || !authToken || authUser?.role !== "SUPER_ADMIN") return;
    return startVisiblePolling(async signal => {
      try {
        const response = await fetch(`${API_URL}/api/admin/contact-messages?pageSize=1`, {
          headers: { Authorization: `Bearer ${authToken}` },
          signal,
        });
        const result = await response.json() as { unreadCount?: number; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Yeni mesaj sayısı alınamadı.");
        if (!signal.aborted) {
          setUnreadMessages(Number(result.unreadCount) || 0);
          setUnreadMessageError("");
        }
      } catch (error) {
        if (!signal.aborted) setUnreadMessageError(error instanceof Error ? error.message : "Yeni mesaj sayısı alınamadı.");
      }
    },{intervalMs:30000});
  }, [authToken, authUser?.role,authorized]);

  useEffect(() => {
    function resizeToolFrame(event: MessageEvent<unknown>) {
      if (!event.data || typeof event.data !== "object") return;
      const message = event.data as { type?: string; height?: number };
      if (message.type !== "kurumsal-tool-height" || typeof message.height !== "number" || !Number.isFinite(message.height)) return;
      const frame = event.source === rebuilderFrame.current?.contentWindow
        ? rebuilderFrame.current
        : event.source === pdfToolsFrame.current?.contentWindow
          ? pdfToolsFrame.current
          : null;
      if (frame) frame.style.height = `${Math.max(560, Math.min(message.height, frame === rebuilderFrame.current ? 1100 : 20000))}px`;
    }
    window.addEventListener("message", resizeToolFrame);
    return () => window.removeEventListener("message", resizeToolFrame);
  }, []);

  useEffect(() => {
    const syncTheme = () => rebuilderFrame.current?.contentWindow?.postMessage({type:"kurumsal-tool-theme",theme:document.documentElement.dataset.theme === "light" ? "light" : "dark"}, "*");
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {attributes:true,attributeFilter:["data-theme"]});
    syncTheme();
    return () => observer.disconnect();
  }, [section]);

  useEffect(()=>{const group=groups.find(g=>g.items.some(i=>canonicalSection(i.id)===section));if(group)setOpenGroups(v=>({...v,[group.title]:true}));},[section]);
  useEffect(()=>{const pop=(event:PopStateEvent)=>{if(restoringHistory.current){restoringHistory.current=false;return;}const index=event.state?.ksPanelIndex??0,target=canonicalSection(new URLSearchParams(location.search).get('section')??'welcome') as Section;const next=(authUser?.role!=='SCHOOL_ADMIN'||institutionSectionAllowed(target,authUser.institutionCapabilities))&&pages[target]&&(authUser?.role!=='DEALER'||capabilityAllowed(capabilities,'menu:'+target))&&canOpenSection(target,authUser?.role??'',authUser?.canPlayGames,authUser?.temporary?.scopes)?target:'welcome';if(!mayLeave(next)){window.dispatchEvent(new Event('ks-navigation-cancel'));restoringHistory.current=true;history.go(historyIndex.current-index);return;}historyIndex.current=index;setViewTarget(new URLSearchParams(location.search).get(next==='exam'?'keyId':'view')??'');updateSection(next);menu.afterNavigation();};window.addEventListener('popstate',pop);return()=>window.removeEventListener('popstate',pop);},[section,authUser,menu.compact]);

  async function returnToAdmin(){
    if(!mayLeave('welcome'))return;
    const saved=sessionStorage.getItem('kurumsal-admin-session');if(!saved){setProfileNotice('Asıl yönetici oturumu bu sekmede bulunamadı. Yeniden giriş yapın.');return;}
    try{const parent=JSON.parse(saved);const response=await fetch(`${API_URL}/api/security/impersonation/end`,{method:'POST',headers:{Authorization:`Bearer ${parent.token}`}});if(!response.ok)throw Error('Yönetici oturumu doğrulanamadı. Yeniden giriş yapın.');sessionStorage.setItem('kurumsal-auth-token',parent.token);sessionStorage.removeItem('kurumsal-auth-user');sessionStorage.removeItem('kurumsal-admin-session');location.replace(parent.returnUrl??'/panel?section=dealers');}catch(e){setProfileNotice((e as Error).message);}
  }
  function enterPortal(result:{token:string}){sessionStorage.setItem('kurumsal-admin-session',JSON.stringify({token:authToken,returnUrl:location.pathname+location.search}));sessionStorage.setItem('kurumsal-auth-token',result.token);sessionStorage.removeItem('kurumsal-auth-user');location.assign('/panel?section=welcome');}
  async function logout() {
    if(logoutBusy || !mayLeave('welcome'))return;
    setLogoutBusy(true);
    try{const saved=sessionStorage.getItem('kurumsal-admin-session'),token=saved?JSON.parse(saved).token:authToken;const r=await fetch(`${API_URL}/api/security/logout`,{method:'POST',headers:{Authorization:`Bearer ${token}`}});if(!r.ok&&r.status!==401)throw Error();}catch{setLogoutBusy(false);menu.close();setProfileNotice('Sunucu oturumu sonlandırılamadı. Yeniden deneyin.');return;}
    for(const key of ['kurumsal-auth-token','kurumsal-auth-user','kurumsal-admin-session'])sessionStorage.removeItem(key);
    clearSessionViews();sessionStorage.setItem('ks-logout-complete','1');router.replace('/');
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileSaving(true);
    setProfileNotice("");
    try {
      const response = await fetch(`${API_URL}/api/account`, { method: "PATCH", headers: { Authorization: `Bearer ${authToken}`, "Content-Type": "application/json" }, body: JSON.stringify({...profile,phone:undefined}) });
      const result = await response.json() as AuthUser & { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Bilgiler kaydedilemedi.");
      setAuthUser(result);
      window.sessionStorage.setItem("kurumsal-auth-user", JSON.stringify(result));
      setProfileNotice("Hesap bilgileriniz güncellendi.");
    } catch (error) { setProfileNotice(error instanceof Error ? error.message : "Sunucuya ulaşılamadı."); }
    finally { setProfileSaving(false); }
  }

  if (authUser?.mustChangePassword) return <PasswordSetup role={authUser?.role} token={authToken} onComplete={() => location.reload()} />;
  if (!authorized) return <LoginSessionScreen><SessionGate message={authStage} verified={!!authUser} displayName={authUser?sessionDisplayName(authUser):sessionName}>{connectionSlow&&!profileNotice&&<p role="status">Bağlantı bekleniyor. Oturum güvenliği kontrol ediliyor.</p>}{profileNotice&&<p role="alert">{profileNotice}</p>}{profileNotice&&sessionStorage.getItem("kurumsal-admin-session")&&<button data-help-id="panel-page-1x" className="button button-danger" onClick={()=>void returnToAdmin()}>KENDİ PANELİME DÖN</button>}{profileNotice&&<ActionButton data-help-id="panel-page-1" intent="manage" className="button button-navy" onClick={()=>setAuthAttempt(n=>n+1)}>Tekrar dene</ActionButton>}</SessionGate></LoginSessionScreen>;

  const activePage = pages[section];
  const visibleGroups=groups.map((group,index)=>({...group,index,items:group.items.filter(item=>authUser?.role!=='SCHOOL_ADMIN'||institutionSectionAllowed(canonicalSection(item.id),authUser.institutionCapabilities)).filter(item=>canOpenSection(item.id,authUser?.role??'',authUser?.canPlayGames,authUser?.temporary?.scopes)).filter(item=>authUser?.role!=='DEALER'||capabilityAllowed(capabilities,'menu:'+canonicalSection(item.id))).filter(item=>!(item.id==='answer-keys'&&authUser?.role==='SUPER_ADMIN'))})).filter(group=>group.items.length);
  const groupIcon=(group:typeof groups[number])=>group.title==='Araçlar'?'tools':group.title==='Destek'?'support':group.title==='Geçici Üyeler'?'key-clock':group.items[0].id;

  return (
    <main className="dashboard" data-institution={panelRole==="SCHOOL_ADMIN"} data-menu-open={menu.open} data-management={panelRole==="SUPER_ADMIN"||panelRole==="DEALER"}>
      <nav className="sidebar-rail" aria-label="Menü simgeleri" inert={menu.open}>
        <button data-help-id="panel-menu-rail-open" className="rail-brand" type="button" aria-label="Yönetim menüsünü aç" title="Yönetim menüsünü aç" aria-controls="panel-sidebar" aria-expanded={menu.open} onClick={e=>menu.show(e.currentTarget)}><BrandMark/></button>
        {visibleGroups.map(group=><button data-help-id="panel-menu-rail-group" data-help-label="Simgeyle menü bölümünü aç" type="button" key={group.title} data-menu-group={group.title} title={group.title} aria-label={`${group.title} menüsünü aç`} aria-controls="panel-sidebar" aria-expanded={menu.open} data-current={group.items.some(item=>canonicalSection(item.id)===section)} onClick={e=>{setOpenGroups(v=>({...v,[group.title]:true}));menu.show(e.currentTarget,`nav-heading-${group.index}`);}}><UiIcon name={groupIcon(group)}/></button>)}
      </nav>
      <div className="sidebar-overlay" data-open={menu.open&&menu.compact} aria-hidden="true" onClick={()=>menu.close()}/>
      <aside id="panel-sidebar" ref={menu.sidebar} className={`sidebar ${menu.open ? "sidebar-open" : ""}`} inert={!menu.open} aria-label="Yönetim menüsü" role={menu.open&&menu.compact?'dialog':undefined} aria-modal={menu.open&&menu.compact?true:undefined}>
        <SidebarResize/>
        <div className="sidebar-top"><button data-help-id="panel-page-2" className="brand sidebar-brand" onClick={() => setSection("welcome")} aria-label="Kurumsal Sınav panel karşılama sayfası"><BrandMark/><span className="sidebar-brand-word"><span>kurumsal</span><span className="brand-light">sinav.com</span></span></button>
        <button data-help-id="panel-menu-close" className="sidebar-close" type="button" aria-label="Menüyü kapat" onClick={()=>menu.close()}><span aria-hidden="true">×</span></button></div>
        <button data-help-id="panel-page-3" className="sidebar-profile profile-link" onClick={() => setSection("account")}><span className="profile-avatar">{profile.avatar ? <img src={profile.avatar} alt="Profil fotoğrafı"/> : profile.firstName.slice(0, 1).toUpperCase() || "B"}</span><span><strong>{`${profile.firstName} ${profile.lastName}`}</strong><small>Hesap ayarlarını aç <UiIcon name="arrow"/></small></span><span className="online-dot" /></button>
        <nav className="side-nav" aria-label="Yönetim menüsü">
          {visibleGroups.map(group=>{
            const {items,index}=group;
            const expanded=!!openGroups[group.title];
            const groupCount=items.reduce((total,item)=>total+(counts[item.id]||0),0);
            const current=items.some(item=>canonicalSection(item.id)===section);
            return items.length>0&&<div className="nav-group" data-menu-group={group.title} key={group.title}>
              <button data-help-id="panel-page-5xx" data-help-label="Menü bölümünü aç veya kapat" id={`nav-heading-${index}`} className="nav-category" data-current={current} aria-expanded={expanded} aria-controls={`nav-category-${index}`} onClick={()=>setOpenGroups(v=>({...v,[group.title]:!v[group.title]}))}>
                <span className="nav-category-icon" aria-hidden="true"><UiIcon name={groupIcon(group)}/></span><span className="nav-label">{group.title}</span>{groupCount>0&&<span className="nav-count" aria-label={`${groupCount} okunmamış bildirim`}>{groupCount}</span>}<span className="nav-category-arrow" aria-hidden="true"><UiIcon name="chevron-right"/></span>
              </button>
              <div className="nav-submenu" id={`nav-category-${index}`} data-expanded={expanded} aria-hidden={!expanded} inert={!expanded}>
                <div className="nav-submenu-clip"><div className="nav-submenu-list">
                  {items.map((item,itemIndex)=>{
                    const selected=canonicalSection(item.id)===section;
                    return <button data-help-id="panel-page-4" data-operation={item.id} aria-current={selected?'page':undefined} className={`nav-item ${selected?'nav-active':''}`} style={{'--submenu-delay':`${itemIndex*20}ms`} as CSSProperties} key={item.id} onClick={()=>setSection(item.id)}>
                      <span className="nav-item-icon" aria-hidden="true"><UiIcon name={item.id}/></span><span className="nav-label">{item.label}</span>{(counts[item.id]||0)>0&&<span className="nav-count" aria-label={`${counts[item.id]} okunmamış bildirim`}>{counts[item.id]}</span>}
                      {item.id==='contact-inbox'&&unreadMessages>0&&<span className="sidebar-unread-badge">{unreadMessages} yeni</span>}
                      {item.id==='contact-inbox'&&unreadMessageError&&<span className="sidebar-unread-error" title={unreadMessageError}>!</span>}
                    </button>;
                  })}
                </div></div>
              </div>
            </div>;
          })}
        </nav>
        <div className="sidebar-bottom"><div className="support-box"><span>?</span><p><strong>Yardıma mı ihtiyacınız var?</strong><small>Destek ekibimize ulaşın.</small></p><Link data-help-id="panel-page-5x" href="/contact#contact-form"><UiIcon name="arrow-right"/></Link></div><ActionButton data-help-id="panel-page-5" intent="neutral" className="logout-button" disabled={logoutBusy} onClick={()=>void logout()}><UiIcon name="logout"/> Güvenli çıkış yap</ActionButton></div>
      </aside>
      <section id="panel-content" ref={menu.content} tabIndex={-1} className="dashboard-main" inert={menu.open&&menu.compact}>
        <header className="dashboard-header"><button data-help-id="panel-page-6" className="mobile-menu" onClick={e=>menu.open?menu.close():menu.show(e.currentTarget)} aria-controls="panel-sidebar" aria-expanded={menu.open} aria-label={menu.open?"Menüyü kapat":"Menüyü aç"}><UiIcon name="menu"/></button><div className="breadcrumbs">Yönetim Paneli <span>/</span> <strong>{activePage.title}</strong><span className="access-badge" data-testid="role-badge">{ROLE_LABELS[authUser?.role||'']||'Belirlenemedi'}</span>{authUser?.temporary&&<span className="temporary-remaining">Geçici erişim · {Math.max(0,Math.ceil((+new Date(authUser.temporary.expiresAt)-clock)/60000))} dakika kaldı</span>}</div><div className="dashboard-actions"><OperationCenter token={authToken}/><CommandPalette entries={visibleGroups.flatMap(group=>group.items.map(item=>({id:item.id,label:item.label,group:group.title,section:item.id})))} token={authToken} searchData={authUser?.role==='SUPER_ADMIN'||authUser?.role==='DEALER'||authUser?.role==='SCHOOL_ADMIN'} onSelect={entry=>{if(entry.selection)setResultSelection(entry.selection);setCommandStudentSearch(entry.search??'');if(authUser?.role==='SCHOOL_ADMIN'&&entry.section==='student-codes')setSection('welcome','codes:'+encodeURIComponent(entry.search??''));else setSection(entry.section as Section,entry.viewId)}}/><ThemeToggle /><ActionButton data-help-id="panel-page-7" intent="neutral" type="button" className="header-avatar profile-avatar-button" aria-label="Hesap ayarlarını aç" onClick={() => setSection("account")}>{profile.avatar ? <img src={profile.avatar} alt="Profil fotoğrafı"/> : profile.firstName.slice(0, 1).toUpperCase() || "B"}</ActionButton><button data-help-id="panel-page-8" className="header-logout" aria-label="Güvenli çıkış" disabled={logoutBusy} onClick={()=>void logout()}>Güvenli Çıkış Yap <UiIcon name="logout"/></button></div></header>
        {authUser?.impersonation&&<aside className="impersonation-banner" role="status"><strong>Şu anda {authUser.impersonation.dealerName} panelindesiniz.</strong><span>Bitiş: {new Date(authUser.impersonation.expiresAt).toLocaleTimeString('tr-TR',{timeZone:'Europe/Istanbul'})}</span><ActionButton data-help-id="panel-page-12xx" intent="danger" className="button button-danger" onClick={()=>void returnToAdmin()}>KENDİ PANELİME DÖN</ActionButton></aside>}
        <div className="dashboard-content">
          {authUser?.role!=="TEMPORARY"&&<HelpLauncher section={section} title={activePage.title} role={authUser?.role??"DEALER"}/>}
          {profileNotice&&<p className="notice error" role="alert">{profileNotice}</p>}
          {panelRole==="DEALER"&&<DealerStatus data={dealerPolicy} error={dealerPolicyError} onRefresh={()=>window.dispatchEvent(new Event('ks-dealer-usage-changed'))}/>}

          {section==="welcome"&&<><MotivationBanner firstName={profile.firstName}/>{authUser?.role==="DEALER"&&<Announcements token={authToken} compact onNavigate={s=>setSection(s as Section)}/>}</>}
          {!["welcome","bird","snake","institution-accounts"].includes(section) && <WorkspaceHeading section={section} title={activePage.title} description={activePage.description} eyebrow={activePage.eyebrow}/>}
          {section==='privacy-center'?<PrivacyCenter token={authToken} role={authUser?.role??''} onNavigate={section=>setSection(section as Section)}/>:section==='yks-scoring'&&authUser?.role==='SUPER_ADMIN'?<YksScoring token={authToken}/>:section.startsWith('yks-')?<YksWorkspace key={section} token={authToken} role={authUser?.role} mode={section.slice(4) as any}/>:section==='high-school-keys'&&authUser?.role==='SUPER_ADMIN'?<HighSchoolKeys token={authToken}/>:section==='home-statistics'&&authUser?.role==='SUPER_ADMIN'?<><HomeStatisticsManagement token={authToken}/><CountdownManagement token={authToken}/></>:section==='institution-accounts'&&authUser?.role==='SUPER_ADMIN'?<InstitutionAccounts key={viewTarget||"list"} token={authToken} initialId={viewTarget}/>:section==='action-items'&&authUser?.role==='SUPER_ADMIN'?<ActionItems token={authToken} navigate={(s,v)=>setSection(s as Section,v)}/>:section==='welcome'&&authUser?.role==='SCHOOL_ADMIN'?<InstitutionHome token={authToken} initialCodeSearch={viewTarget.startsWith('codes:')?decodeURIComponent(viewTarget.slice(6)):undefined} navigate={(s,v)=>setSection(s as Section,v)}/>:section==='campus' &&authUser?.role==='SUPER_ADMIN'?<CampusSettings token={authToken}/>:['e-students','e-exams','e-files'].includes(section)?<EExamManagement key={authToken} onNavigate={mode=>setSection(mode==='students'?'e-students':mode==='exams'?'e-exams':'e-files')} onEvaluate={id=>setSection("exam",id)} initialSchoolId={viewTarget} token={authToken} role={authUser?.role} mode={section==='e-students'?'students':section==='e-exams'?'exams':'files'}/>:section==='temporary-members'&&authUser?.role==='SUPER_ADMIN'?<TemporaryMembers token={authToken}/>:['support-create','support-mine','support-inbox'].includes(section)?<SupportWorkspace openOnly={viewTarget==="open"} key={section} token={authToken} mode={section==='support-create'?'create':section==='support-inbox'?'inbox':'mine'} onNavigate={id=>setSection(id as Section)}/>:authUser?.role==='TEMPORARY'&&!dealerExamAccess&&section==='fmt-upload'?<TemporaryFmt token={authToken}/>:authUser?.role==='TEMPORARY'&&section==='welcome'?<section className="management-panel"><h2>Geçici erişiminize hoş geldiniz</h2><p>Size tanımlanan araçları sol menüden açabilirsiniz.</p>{dealerExamAccess&&<><button data-help-id="panel-page-temporary-exam" className="button button-navy" onClick={()=>setSection('exam')}>Sınav Yükle</button><button data-help-id="panel-page-temporary-results" className="button button-quiet" onClick={()=>setSection('results')}>Sınav Sonuçları</button></>}{!dealerExamAccess&&authUser.temporary?.scopes.includes('FMT_DEMO')&&<button data-help-id="panel-page-14xx" className="button button-navy" onClick={()=>setSection('fmt-upload')}>FMT Deneme Alanını Aç</button>}{authUser.temporary?.scopes.includes('PDF_TOOLS')&&<button data-help-id="panel-page-15xx" className="button button-quiet" onClick={()=>setSection('pdf-tools')}>PDF Araçlarını Aç</button>}</section>:section === "announcements" && ["SUPER_ADMIN","DEALER"].includes(authUser?.role??"") ? <Announcements initialNew={viewTarget==="new"} token={authToken} admin={authUser?.role==="SUPER_ADMIN"} onNavigate={s=>setSection(s as Section)}/> : section === "search-history" && authUser?.role === "SUPER_ADMIN" ? <SearchHistory token={authToken}/> : section === "student-codes" && ["SUPER_ADMIN","DEALER","SCHOOL_ADMIN"].includes(authUser?.role??"") ? <StudentCodeManagement key={viewTarget+commandStudentSearch} token={authToken} initialSchoolId={viewTarget} initialSearch={commandStudentSearch}/> : section === "store" && authUser?.role === "SUPER_ADMIN" ? <StoreManagement token={authToken}/> : section === "dealers" && authUser?.role === "SUPER_ADMIN" ? <DealerManagement token={authToken} onEnterPortal={enterPortal}/> : section === "dealer-activities" && authUser?.role === "SUPER_ADMIN" ? <DealerActivities token={authToken}/> : section==="notes"&&authUser?.role==="SUPER_ADMIN"?<AdminNotes token={authToken}/>:section==="welcome"&&authUser?.role==="SUPER_ADMIN"?<AdminDashboard token={authToken} navigate={setSection}/>:section === "welcome" ? <RoleQuickStart items={visibleGroups.flatMap(group=>group.items)} navigate={id=>setSection(id as Section)}/> : section === "publisher-logos" && authUser?.role === "SUPER_ADMIN" ? <PublisherLogos token={authToken}/> : section === "test-center" && authUser?.role === "SUPER_ADMIN" ? <TestCenter token={authToken}/> : section === "backup-center" && authUser?.role === "SUPER_ADMIN" ? <BackupCenter/> : section === "export-center" && authUser?.role === "SUPER_ADMIN" ? <ExportCenter token={authToken}/> : section === "system-center" && authUser?.role === "SUPER_ADMIN" ? <SystemCenter token={authToken} initialTab={viewTarget==="errors"?"errors":"overview"}/> : section === "blog" && authUser?.role === "SUPER_ADMIN" ? <BlogManagement token={authToken}/> : section === "files" && authUser?.role === "SUPER_ADMIN" ? <FileManagement token={authToken}/> : section === "share-links" && authUser?.role === "SUPER_ADMIN" ? <ShareLinks token={authToken}/> : section === "bulk-exams" && authUser?.role === "SUPER_ADMIN" ? <ExamWorkspace token={authToken} initialMode="bulk"/> : section === "result-editor" && (panelRole === "SUPER_ADMIN" || panelRole === "DEALER") ? <ResultEditor token={authToken}/> : (section === "fmt-upload" || section === "fmt-share" || section === "fmt-download" || section === "txt-converter") && ["SUPER_ADMIN","DEALER"].includes(panelRole??"") ? <FmtWorkspace key={authToken} initialTab={section==="txt-converter"?"convert":"library"} token={authToken} manage={authUser?.role==="SUPER_ADMIN"}/> : section === "txt-converter" ? <TxtConverter token={authToken} /> : section === "students" && (authUser?.role === "SUPER_ADMIN" || authUser?.role === "DEALER") ? <ReaderAccounts token={authToken} /> : ["fmt-upload", "fmt-edit", "fmt-delete", "optical-keys"].includes(section) && authUser?.role === "SUPER_ADMIN" ? <FmtManager token={authToken} /> : section === "exam" && ["SUPER_ADMIN","DEALER","SCHOOL_ADMIN"].includes(panelRole??"") ? <OpticalEvaluation key={viewTarget} initialKeyId={viewTarget} institution={panelRole==="SCHOOL_ADMIN"} token={authToken} canCreateSchool={panelRole === "SUPER_ADMIN" || panelRole === "DEALER"} screen="upload" onSaved={(id,schoolId,keyId)=>{window.dispatchEvent(new Event("ks-dealer-usage-changed"));setSavedOpticalId(id);setResultSelection({schoolId,keyId});setSection("results");}} /> : section === "reevaluate" && (panelRole === "SUPER_ADMIN" || panelRole === "DEALER") ? <ReevaluationCenter token={authToken} admin={authUser?.role==='SUPER_ADMIN'}/> : section === "results" && ["SUPER_ADMIN","DEALER","SCHOOL_ADMIN"].includes(panelRole??"") ? <ExamResults admin={authUser?.role==='SUPER_ADMIN'} institution={panelRole==="SCHOOL_ADMIN"} permissions={authUser?.institutionCapabilities} token={authToken} initialSelection={resultSelection}/> : section === "data-delete" && (panelRole === "SUPER_ADMIN" || panelRole === "DEALER") ? <ResultDeletion token={authToken}/> : section === "exam-schedule" && authUser?.role === "SUPER_ADMIN" ? <ScheduleManagement token={authToken} /> : section === "contact-inbox" && authUser?.role === "SUPER_ADMIN" ? <ContactInbox initialUnread={viewTarget==="unread"} token={authToken} /> : section === "audit-logs" && authUser?.role === "SUPER_ADMIN" ? <AuditLogManagement token={authToken} onExport={()=>setSection("export-center")}/> : section === "account" ? <section className="account-card">
            <form className="account-form" onSubmit={saveProfile}>
              <div className="account-avatar">{profile.avatar ? <img src={profile.avatar} alt="Profil fotoğrafı"/> : profile.firstName.slice(0, 1).toUpperCase() || "B"}</div>
              <div className="account-fields"><label>Profil fotoğrafı · PNG / JPEG / WebP<input data-help-id="panel-page-12" type="file" accept="image/png,image/jpeg,image/webp" disabled={profileSaving} onChange={async e=>{const file=e.target.files?.[0];if(file)try{const avatar=await readProfileImage(file);setProfile(v=>({...v,avatar}));setProfileNotice("Fotoğraf hazır; bilgileri kaydederek hesabınıza ekleyin.");}catch(err){setProfileNotice((err as Error).message);}}}/></label>{profile.avatar&&<ActionButton data-help-id="panel-page-13" intent="neutral" type="button" className="button button-quiet" onClick={()=>setProfile({...profile,avatar:null})}>Fotoğrafı kaldır</ActionButton>}
                <label>Ad<input data-help-id="panel-page-14" value={profile.firstName} onChange={(event) => setProfile({ ...profile, firstName: event.target.value })} required maxLength={80} /></label>
                <label>Soyad<input data-help-id="panel-page-15" value={profile.lastName} onChange={(event) => setProfile({ ...profile, lastName: event.target.value })} maxLength={80} /></label>
                <label>{authUser?.role==='SCHOOL_ADMIN'?'Giriş adresi (yönetici tarafından yönetilir)':'E-posta'}<input readOnly={authUser?.role==='SCHOOL_ADMIN'} data-help-id="panel-page-16" type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} maxLength={254} /></label>

                <ActionButton data-help-id="panel-page-18" intent="save" loading={profileSaving} className="button button-navy" type="submit" disabled={profileSaving}>{profileSaving ? "Kaydediliyor..." : "Bilgileri kaydet"}</ActionButton>
                {profileNotice && <p className="profile-notice" role="status">{profileNotice}</p>}
              </div>
            </form>
            {!authUser?.impersonation&&<AccountSecurity token={authToken} onLogin={result=>{setAuthToken(result.token);setAuthUser(result.user);sessionStorage.setItem("kurumsal-auth-token",result.token);sessionStorage.setItem("kurumsal-auth-user",JSON.stringify(result.user));}}/>}
          </section> : section === "calendar" ? <Calendar /> : section === "blocks" || section === "bird" || section === "snake" ? authUser?.canPlayGames?<OwnerArcade/>:<section><h2>404 — Sayfa Bulunamadı</h2><p>Aradığınız sayfa bulunamadı.</p></section> : section === "rebuilder" ? <iframe onLoad={event => event.currentTarget.contentWindow?.postMessage({type:"kurumsal-tool-theme",theme:document.documentElement.dataset.theme === "light" ? "light" : "dark"}, "*")} ref={rebuilderFrame} className="tool-frame rebuilder-frame" src="/rebuilder.html" title="Sınav Listesi Düzenleyici" sandbox="allow-scripts allow-forms allow-downloads allow-popups allow-modals" referrerPolicy="no-referrer" /> : section === "pdf-tools" ? <PdfEditor token={authToken} /> : section === "system-users" && authUser?.role === "SUPER_ADMIN" ? <RegistrationRequests initialUserId={viewTarget} pendingOnly={viewTarget==="pending"} token={authToken} /> : (section === "publishers" || section === "publisher-requests") && authUser?.role!=="TEMPORARY"&&authUser?.role!=="MEMBER" ? <PublisherManagement token={authToken} role={authUser?.role ?? "DEALER"} /> : section === "answer-keys" && authUser?.role === "SUPER_ADMIN" ? <ExamWorkspace token={authToken} onEvaluate={id=>setSection("exam",id)} initialPublicationId={viewTarget||answerKeyTargetId}/> : section === "answer-keys" ? <AnswerKeyManagement token={authToken} readOnly={authUser?.role !== "SUPER_ADMIN"} initialPublicationId={viewTarget||answerKeyTargetId} onAddExam={() => setSection("exam-records")} /> : ["school-add", "school-edit", "school-delete"].includes(section) && (authUser?.role === "SUPER_ADMIN" || authUser?.role === "DEALER") ? <SchoolManagement initialId={viewTarget} token={authToken} role={authUser.role} /> : section === "exam-records" && authUser?.role === "SUPER_ADMIN" ? <ExamWorkspace token={authToken} initialMode={viewTarget} onEvaluate={id=>setSection("exam",id)}/> : <section className="dashboard-empty">
            <div className="empty-art"><div className="empty-paper"><BrandMark className="empty-paper-mark"/><i /><i /><i /><div className="empty-bubbles"><b /><b /><b /><b /></div></div><span className="empty-spark">✳</span><span className="empty-orbit" /></div>
            <h2>{section === "exam" ? "İlk sınavınızı yükleyin" : `${activePage.title} işlemlerine başlayın`}</h2>
            <p>{section === "exam" ? "Sınav dosyanızı seçin, değerlendirme ve raporlama sürecini başlatın." : activePage.description}</p>
            <p className="field-help">Bu alan henüz kullanıma açık değil. Mevcut işlemlere menüden ulaşabilirsiniz.</p>
          </section>}
          <footer className="dashboard-footnote"><div className="panel-footer-brand"><Link data-help-id="panel-page-33" className="brand" href="/" aria-label="Kurumsal Sınav ana sayfa"><BrandMark/><span>kurumsal<span className="brand-light">sinav.com</span></span></Link><TurkishFlag/></div><div className="panel-footer-release"><ReleaseMark academicYear={currentAcademicYear()}/></div></footer>
        </div>
      </section>
    </main>
  );
}
