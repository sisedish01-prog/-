import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  FileSpreadsheet,
  HelpCircle,
  Home,
  LayoutGrid,
  List,
  MessageSquare,
  MonitorPlay,
  Package,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  Settings,
  Share2,
  Shield,
  Store,
  Trash2,
  Truck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import type {
  AppSnapshot,
  AuthUser,
  BannerSettings,
  LanguageCode,
  ListingItem,
  ListingType,
  NotificationPreferences,
  OfflineDraft,
  PlanOption,
  ProformaRequest,
  SocialChannelConfig,
  SocialPlatform,
  UserRole,
} from '../types';
import {
  UI_STRINGS,
  localizeListingType,
  localizePlanName,
  localizeRole,
  localizeStatus,
} from '../i18n/uiStrings';
import { BUSINESS_STRINGS } from '../i18n/businessStrings';
import { csvEscape, formatEtb, maskIdentifierForExport } from '../utils/format';
import { AdminPlansManager } from './AdminPlansManager';
import { AdminSocialStudio } from './AdminSocialStudio';
import { AdminBannerManager } from './AdminBannerManager';
import { ProformaManager } from './ProformaManager';
import { DEFAULT_BANNER_SETTINGS } from '../data/seed';

type DashboardTabId =
  | 'overview'
  | 'listings'
  | 'proforma_merchant'
  | 'proforma_enterprise'
  | 'inventory'
  | 'jobs'
  | 'payments'
  | 'moderation'
  | 'plans'
  | 'social'
  | 'banner'
  | 'system'
  | 'notifications'
  | 'support';

interface DashboardHubProps {
  lang: LanguageCode;
  syncNowLabel: string;
  snapshot: AppSnapshot;
  currentUser: AuthUser | null;
  offlineDrafts: OfflineDraft[];
  isOffline: boolean;
  activeRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  onOpenAuth: () => void;
  onLogout: () => Promise<void>;
  onOpenListing: (listing: ListingItem) => void;
  onEditListing: (listing: ListingItem) => void;
  onDeleteListing: (id: string) => Promise<void>;
  onRenewListing: (id: string) => Promise<void>;
  onBoostListing: (id: string, days: 0 | 7 | 14 | 30) => Promise<void>;
  onUpdateListingStatus: (id: string, status: ListingItem['status']) => Promise<void>;
  onSyncDrafts: () => Promise<void>;
  onEditDraft: (draft: OfflineDraft) => void;
  onDeleteDraft: (clientUuid: string) => Promise<void>;
  onReviewProof: (id: string, status: 'approved' | 'rejected', reason: string) => Promise<void>;
  onRefundProof?: (id: string, reason: string) => Promise<void>;
  onReviewVerification: (id: string, status: 'approved' | 'rejected', reason: string) => Promise<void>;
  onReviewReport: (id: string, status: 'dismissed' | 'actioned', note: string) => Promise<void>;
  onReplyTicket: (id: string, reply: string, status: 'answered' | 'resolved') => Promise<void>;
  onAddLocation: (payload: { region: string; city: string; subCity: string; labelAm: string }) => Promise<void>;
  onAddBranch: (payload: { name: string; location: string; manager: string }) => Promise<void>;
  onAddSku: (payload: { sku: string; name: string; variant: string; branchId: string; quantity: number; lowStockThreshold: number; unitPriceEtb: number }) => Promise<void>;
  onAdjustStock: (inventoryId: string, delta: number, reason: string) => Promise<void>;
  onUpdateJobApp: (id: string, status: 'shortlisted' | 'rejected') => Promise<void>;
  onMarkNotificationsRead: () => Promise<void>;
  onUpdateNotifPrefs: (prefs: Partial<NotificationPreferences>) => Promise<void>;
  onSubmitTicket: (subject: string, category: string, message: string) => Promise<void>;
  onRequestOtp: (phone: string) => Promise<{ ok: boolean; code?: string; error?: string }>;
  onVerifyOtp: (phone: string, code: string) => Promise<{ ok: boolean; error?: string }>;
  onQuickPost?: (type: ListingType) => void;
  onTogglePlansEnabled?: (enabled: boolean) => Promise<void>;
  onCreatePlan?: (payload: Omit<PlanOption, 'id'>) => Promise<{ ok: boolean; error?: string }>;
  onUpdatePlan?: (id: string, payload: Partial<PlanOption>) => Promise<{ ok: boolean; error?: string }>;
  onDeletePlan?: (id: string) => Promise<{ ok: boolean; error?: string }>;
  onSaveSocialSettings?: (payload: { socialAutoQueue: boolean; socialChannels: SocialChannelConfig[] }) => Promise<{ ok: boolean; error?: string }>;
  onQueueSocialPost?: (payload: { listingId?: string; title?: string; caption?: string }) => Promise<{ ok: boolean; error?: string }>;
  onUpdateSocialStatus?: (id: string, platform: SocialPlatform, status: 'pending' | 'posted' | 'skipped') => Promise<void>;
  onDeleteSocialPost?: (id: string) => Promise<void>;
  onSaveBannerSettings?: (payload: BannerSettings) => Promise<{ ok: boolean; error?: string }>;
  onUploadBannerImage?: (file: File) => Promise<{ ok: boolean; url?: string; error?: string }>;
  onQuoteProforma?: (
    id: string,
    payload: {
      items: { id: string; unitPriceEtb: number; available: boolean; itemNote?: string }[];
      includeVat: boolean;
      discountEtb: number;
      deliveryFeeEtb: number;
      validUntil?: string;
      sellerTin?: string;
      quoteReference?: string;
      sellerNote?: string;
    }
  ) => Promise<ProformaRequest>;
  onRespondProforma?: (id: string, status: 'accepted' | 'declined' | 'cancelled') => Promise<void>;
}

interface RoleThemeMeta {
  titleAm: string;
  titleEn: string;
  subAm: string;
  subEn: string;
  defaultType: ListingType;
  ctaAm: string;
  ctaEn: string;
  listingsTabAm: string;
  listingsTabEn: string;
  badgeBg: string;
  badgeText: string;
  heroBg: string;
  Icon: typeof Package;
}

const ROLE_META: Record<Exclude<UserRole, 'buyer'>, RoleThemeMeta> = {
  seller: {
    titleAm: 'የሻጭ ዳሽቦርድ',
    titleEn: 'Seller Dashboard',
    subAm: 'የሽያጭ ማስታወቂያዎችዎን እና የገዢ ጥያቄዎችን በቀላሉ ያስተዳድሩ።',
    subEn: 'Manage your sales listings and buyer inquiries with ease.',
    defaultType: 'sales',
    ctaAm: 'አዲስ ዕቃ ለጥፍ',
    ctaEn: 'Post Item',
    listingsTabAm: 'ማስታወቂያዎቼ',
    listingsTabEn: 'My Listings',
    badgeBg: 'bg-mk-primary-soft',
    badgeText: 'text-mk-primary',
    heroBg: 'from-mk-primary-soft/75 via-white to-white',
    Icon: Package,
  },
  property_owner: {
    titleAm: 'የአከራይ ዳሽቦርድ',
    titleEn: 'Property Owner Dashboard',
    subAm: 'ቤቶችን፣ ቢሮዎችን እና የኪራይ ንብረቶችዎን እዚህ ያስተዳድሩ።',
    subEn: 'Track your rental homes, offices, and tenant leads.',
    defaultType: 'rentals',
    ctaAm: 'አዲስ ኪራይ ለጥፍ',
    ctaEn: 'Post Rental',
    listingsTabAm: 'ንብረቶቼ',
    listingsTabEn: 'My Properties',
    badgeBg: 'bg-[#FEF7E6]',
    badgeText: 'text-[#B45309]',
    heroBg: 'from-[#FEF7E6] via-white to-white',
    Icon: Home,
  },
  service_provider: {
    titleAm: 'የአገልግሎት ሰጪ ዳሽቦርድ',
    titleEn: 'Service Provider Dashboard',
    subAm: 'ሙያዊ አገልግሎቶችዎን እና የደንበኛ ጥያቄዎችን በቀላሉ ይከታተሉ።',
    subEn: 'Manage your services, availability, and client requests.',
    defaultType: 'services',
    ctaAm: 'አዲስ አገልግሎት ለጥፍ',
    ctaEn: 'Post Service',
    listingsTabAm: 'አገልግሎቶቼ',
    listingsTabEn: 'My Services',
    badgeBg: 'bg-[#E9F5EE]',
    badgeText: 'text-[#0D683A]',
    heroBg: 'from-[#E9F5EE] via-white to-white',
    Icon: Wrench,
  },
  merchant: {
    titleAm: 'የመርቸንት (ሱቅ) ዳሽቦርድ',
    titleEn: 'Merchant Store Dashboard',
    subAm: 'ሱቅዎን፣ ቅርንጫፎችን እና የዕቃ ክምችትዎን በአንድ ቦታ ያስተዳድሩ።',
    subEn: 'Run your storefront, branches, and SKU stock in one place.',
    defaultType: 'sales',
    ctaAm: 'አዲስ ምርት ለጥፍ',
    ctaEn: 'Add Product',
    listingsTabAm: 'የሱቅ ምርቶች',
    listingsTabEn: 'Store Products',
    badgeBg: 'bg-mk-primary-soft',
    badgeText: 'text-mk-primary',
    heroBg: 'from-mk-primary-soft/75 via-white to-white',
    Icon: Store,
  },
  enterprise: {
    titleAm: 'የድርጅት ዳሽቦርድ',
    titleEn: 'Enterprise Dashboard',
    subAm: 'ቅርንጫፎችን፣ ቡድን፣ SKU ክምችትን እና የሥራ ማስታወቂያዎችን ያስተዳድሩ።',
    subEn: 'Manage branches, stock inventory, listings, and hiring.',
    defaultType: 'sales',
    ctaAm: 'አዲስ ማስታወቂያ',
    ctaEn: 'Post Listing',
    listingsTabAm: 'ማስታወቂያዎች',
    listingsTabEn: 'Listings',
    badgeBg: 'bg-[#ECF6F1]',
    badgeText: 'text-[#1B5E3F]',
    heroBg: 'from-[#ECF6F1] via-white to-white',
    Icon: Building2,
  },
  employer: {
    titleAm: 'የሥራዎች እና ቀጣሪ ዳሽቦርድ',
    titleEn: 'Employer & Jobs Dashboard',
    subAm: 'ክፍት የሥራ ቦታዎችን ይለጥፉ እና የአመልካቾችን ማመልከቻ በቀላሉ ይገምግሙ።',
    subEn: 'Post open roles and review incoming candidates quickly.',
    defaultType: 'jobs',
    ctaAm: 'አዲስ ሥራ ለጥፍ',
    ctaEn: 'Post Job',
    listingsTabAm: 'ክፍት ሥራዎች',
    listingsTabEn: 'Open Jobs',
    badgeBg: 'bg-[#EEF2FF]',
    badgeText: 'text-[#3730A3]',
    heroBg: 'from-[#EEF2FF] via-white to-white',
    Icon: Briefcase,
  },
  bookseller: {
    titleAm: 'የመፅሃፍ ሻጭ ዳሽቦርድ',
    titleEn: 'Bookseller Dashboard',
    subAm: 'የታተሙ መፅሃፍትዎን ብቻ (PDF/ዲጂታል ያልሆነ) በቀላሉ ይሽጡ።',
    subEn: 'Sell and manage printed physical book editions only.',
    defaultType: 'books',
    ctaAm: 'አዲስ መፅሃፍ ጨምር',
    ctaEn: 'Add Book',
    listingsTabAm: 'መፅሃፍቶቼ',
    listingsTabEn: 'My Books',
    badgeBg: 'bg-[#FAF3E8]',
    badgeText: 'text-[#8B4513]',
    heroBg: 'from-[#FAF3E8] via-white to-white',
    Icon: BookOpen,
  },
  logistics_operator: {
    titleAm: 'የጭነት እና ትራንስፖርት ዳሽቦርድ',
    titleEn: 'Logistics Dashboard',
    subAm: 'የጭነት መኪኖችን፣ መስመሮችን እና ትዕዛዞችን በአንድ ቦታ ያስተዳድሩ።',
    subEn: 'Manage trucks, freight routes, and delivery requests.',
    defaultType: 'logistics',
    ctaAm: 'አዲስ ትራንስፖርት',
    ctaEn: 'Post Route',
    listingsTabAm: 'መስመሮቼ',
    listingsTabEn: 'My Routes',
    badgeBg: 'bg-[#E6F4F1]',
    badgeText: 'text-[#0F766E]',
    heroBg: 'from-[#E6F4F1] via-white to-white',
    Icon: Truck,
  },
  moderator: {
    titleAm: 'የሞደሬተር ዳሽቦርድ',
    titleEn: 'Moderator Dashboard',
    subAm: 'ሪፖርቶችን፣ ማስታወቂያዎችን እና የማረጋገጫ ጥያቄዎችን በፍጥነት ይገምግሙ።',
    subEn: 'Review reports, flagged listings, and verification requests.',
    defaultType: 'sales',
    ctaAm: 'አዲስ ማስታወቂያ',
    ctaEn: 'New Listing',
    listingsTabAm: 'ሁሉም ማስታወቂያ',
    listingsTabEn: 'All Listings',
    badgeBg: 'bg-mk-primary-soft',
    badgeText: 'text-mk-primary',
    heroBg: 'from-mk-primary-soft/70 via-white to-white',
    Icon: Shield,
  },
  admin: {
    titleAm: 'የአስተዳዳሪ ዳሽቦርድ',
    titleEn: 'Admin Dashboard',
    subAm: 'ማንዋል ክፍያ፣ እቅዶች፣ ሶሻል ሚዲያ፣ ሪፖርቶች እና Backup በቀላል ታብ።',
    subEn: 'Manual payments, plans, social media, reports, and backups.',
    defaultType: 'sales',
    ctaAm: 'አዲስ ማስታወቂያ',
    ctaEn: 'New Listing',
    listingsTabAm: 'ሁሉም ማስታወቂያ',
    listingsTabEn: 'All Listings',
    badgeBg: 'bg-mk-primary-soft',
    badgeText: 'text-mk-primary',
    heroBg: 'from-mk-primary-soft/70 via-white to-white',
    Icon: Shield,
  },
  super_admin: {
    titleAm: 'የሱፐር አድሚን ዳሽቦርድ',
    titleEn: 'Super Admin Dashboard',
    subAm: 'ሙሉ የማራኪ ገበያ ቁጥጥር፣ ማንዋል ክፍያ፣ እቅዶች፣ ሶሻል ሚዲያ እና ኦዲት።',
    subEn: 'Full platform control: manual payments, plans, social, and audit.',
    defaultType: 'sales',
    ctaAm: 'አዲስ ማስታወቂያ',
    ctaEn: 'New Listing',
    listingsTabAm: 'ሁሉም ማስታወቂያ',
    listingsTabEn: 'All Listings',
    badgeBg: 'bg-mk-primary-soft',
    badgeText: 'text-mk-primary',
    heroBg: 'from-mk-primary-soft/70 via-white to-white',
    Icon: Shield,
  },
};

export function DashboardHub({
  lang,
  syncNowLabel,
  snapshot,
  currentUser,
  offlineDrafts,
  isOffline,
  activeRole,
  onOpenAuth,
  onLogout,
  onOpenListing,
  onEditListing,
  onDeleteListing,
  onRenewListing,
  onBoostListing,
  onUpdateListingStatus,
  onSyncDrafts,
  onEditDraft,
  onDeleteDraft,
  onReviewProof,
  onRefundProof,
  onReviewVerification,
  onReviewReport,
  onReplyTicket,
  onAddLocation,
  onAddBranch,
  onAddSku,
  onAdjustStock,
  onUpdateJobApp,
  onMarkNotificationsRead,
  onUpdateNotifPrefs,
  onSubmitTicket,
  onRequestOtp,
  onVerifyOtp,
  onQuickPost,
  onTogglePlansEnabled,
  onCreatePlan,
  onUpdatePlan,
  onDeletePlan,
  onSaveSocialSettings,
  onQueueSocialPost,
  onUpdateSocialStatus,
  onDeleteSocialPost,
  onSaveBannerSettings,
  onUploadBannerImage,
  onQuoteProforma,
  onRespondProforma,
}: DashboardHubProps) {
  const ui = UI_STRINGS[lang];
  const bs = BUSINESS_STRINGS[lang];
  const [activeTab, setActiveTab] = useState<DashboardTabId>('overview');
  const [listingSearch, setListingSearch] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState<'all' | ListingItem['status']>('all');
  const [boostMenuId, setBoostMenuId] = useState<string | null>(null);
  const [adminReason, setAdminReason] = useState<Record<string, string>>({});
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketBody, setTicketBody] = useState('');
  const [ticketDone, setTicketDone] = useState(false);

  const [newRegion, setNewRegion] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newSubCity, setNewSubCity] = useState('');
  const [newLabelAm, setNewLabelAm] = useState('');

  const [branchFilter, setBranchFilter] = useState('all');
  const [branchName, setBranchName] = useState('');
  const [branchLoc, setBranchLoc] = useState('');
  const [branchMgr, setBranchMgr] = useState('');
  const [skuCode, setSkuCode] = useState('');
  const [skuName, setSkuName] = useState('');
  const [skuVariant, setSkuVariant] = useState('');
  const [skuQty, setSkuQty] = useState('10');
  const [skuPrice, setSkuPrice] = useState('12000');

  const [otpPhone, setOtpPhone] = useState(currentUser?.phone ?? '0911245678');
  const [otpCode, setOtpCode] = useState('');
  const [otpStatus, setOtpStatus] = useState('');

  const isAm = lang === 'am' || lang === 'ti';
  const effectiveRole: UserRole = currentUser?.role ?? activeRole;
  const isRealStaff =
    currentUser?.role === 'super_admin' || currentUser?.role === 'admin' || currentUser?.role === 'moderator';
  const isBusinessOwner = effectiveRole === 'enterprise' || effectiveRole === 'merchant';
  const isEmployer = effectiveRole === 'employer' || effectiveRole === 'enterprise';
  const roleMeta = ROLE_META[effectiveRole === 'buyer' ? 'seller' : effectiveRole];
  const RoleIcon = roleMeta.Icon;

  const visibleListings = useMemo(
    () => (isRealStaff ? snapshot.listings : snapshot.listings.filter((l) => l.userId === currentUser?.id)),
    [isRealStaff, snapshot.listings, currentUser?.id]
  );

  const filteredRoleListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return visibleListings.filter((item) => {
      if (listingStatusFilter !== 'all' && item.status !== listingStatusFilter) return false;
      if (!q) return true;
      return `${item.title} ${item.titleAm ?? ''} ${item.listingCode} ${item.locationLabel}`.toLowerCase().includes(q);
    });
  }, [visibleListings, listingSearch, listingStatusFilter]);

  const activeListingsCount = visibleListings.filter((l) => l.status === 'active').length;
  const totalViews = visibleListings.reduce((s, l) => s + l.views, 0);
  const totalLeads = visibleListings.reduce((s, l) => s + l.leadsCount, 0);
  const boostedCount = visibleListings.filter((l) => l.featured).length;
  const unreadNotifs = snapshot.notifications.filter((n) => !n.read).length;
  const lowStockItems = snapshot.inventory.filter((i) => i.quantity <= i.lowStockThreshold);
  const filteredInventory =
    branchFilter === 'all' ? snapshot.inventory : snapshot.inventory.filter((i) => i.branchId === branchFilter);

  const pendingPaymentsCount =
    snapshot.paymentProofs.filter((p) => p.status === 'pending').length +
    snapshot.verifications.filter((v) => v.status === 'pending').length;
  const openReportsCount = snapshot.reports.filter((r) => r.status === 'open').length;
  const openTicketsCount = snapshot.tickets.filter((t) => t.status === 'open').length;
  const submittedJobAppsCount = snapshot.jobApplications.filter((a) => a.status === 'submitted').length;
  const pendingSocialCount = snapshot.socialQueue.filter((q) =>
    Object.values(q.platforms).some((s) => s === 'pending')
  ).length;
  const allProformas = snapshot.proformaRequests ?? [];
  const pendingMerchantProformas = allProformas.filter((p) => p.targetType === 'merchant' && p.status === 'requested').length;
  const pendingEnterpriseProformas = allProformas.filter((p) => p.targetType === 'enterprise' && p.status === 'requested').length;

  const byType = (['sales', 'rentals', 'services', 'jobs', 'logistics', 'books'] as ListingType[]).map((type) => ({
    type,
    label: localizeListingType(type, lang),
    count: snapshot.listings.filter((l) => l.listingType === type).length,
    leads: snapshot.listings.filter((l) => l.listingType === type).reduce((a, b) => a + b.leadsCount, 0),
  }));
  const maxTypeCount = Math.max(1, ...byType.map((t) => t.count));

  const tabs: { id: DashboardTabId; label: string; Icon: typeof Package; badge?: number }[] = useMemo(() => {
    const list: { id: DashboardTabId; label: string; Icon: typeof Package; badge?: number }[] = [
      { id: 'overview', label: isAm ? 'አጠቃላይ' : 'Overview', Icon: LayoutGrid },
      { id: 'listings', label: isAm ? roleMeta.listingsTabAm : roleMeta.listingsTabEn, Icon: List, badge: visibleListings.length || undefined },
    ];
    if (effectiveRole === 'merchant' || isRealStaff) {
      list.push({
        id: 'proforma_merchant',
        label: isAm ? 'የሱቅ ፕሮፎርማ' : 'Shop Proforma',
        Icon: FileSpreadsheet,
        badge: pendingMerchantProformas || undefined,
      });
    }
    if (effectiveRole === 'enterprise' || isRealStaff) {
      list.push({
        id: 'proforma_enterprise',
        label: isAm ? 'የድርጅት ፕሮፎርማ (RFQ)' : 'Enterprise RFQ',
        Icon: Building2,
        badge: pendingEnterpriseProformas || undefined,
      });
    }
    if (isBusinessOwner || isRealStaff) {
      list.push({
        id: 'inventory',
        label: isAm ? 'ቅርንጫፍ እና ክምችት' : 'Branches & Stock',
        Icon: Building2,
        badge: lowStockItems.length || undefined,
      });
    }
    if (isEmployer || isRealStaff) {
      list.push({
        id: 'jobs',
        label: isAm ? 'አመልካቾች' : 'Applicants',
        Icon: Users,
        badge: submittedJobAppsCount || undefined,
      });
    }
    if (isRealStaff) {
      list.push(
        {
          id: 'payments',
          label: isAm ? 'ክፍያ እና ማረጋገጫ' : 'Payments & KYC',
          Icon: CreditCard,
          badge: pendingPaymentsCount || undefined,
        },
        {
          id: 'moderation',
          label: isAm ? 'ሪፖርቶች እና ድጋፍ' : 'Reports & Tickets',
          Icon: AlertTriangle,
          badge: openReportsCount + openTicketsCount || undefined,
        },
        {
          id: 'plans',
          label: isAm ? 'እቅዶች' : 'Plans',
          Icon: Rocket,
        },
        {
          id: 'social',
          label: isAm ? 'ሶሻል ሚዲያ' : 'Social Studio',
          Icon: Share2,
          badge: pendingSocialCount || undefined,
        },
        {
          id: 'banner',
          label: isAm ? 'ባነር እና ቪዲዮ' : 'Banner & Video',
          Icon: MonitorPlay,
        },
        {
          id: 'system',
          label: isAm ? 'ቦታዎች እና ኦዲት' : 'System & Audit',
          Icon: Settings,
        }
      );
    }
    list.push(
      {
        id: 'notifications',
        label: isAm ? 'ማሳወቂያዎች' : 'Notifications',
        Icon: Bell,
        badge: unreadNotifs || undefined,
      },
      {
        id: 'support',
        label: isAm ? 'ማረጋገጫ እና እገዛ' : 'Verify & Help',
        Icon: HelpCircle,
      }
    );
    return list;
  }, [
    isAm,
    roleMeta.listingsTabAm,
    roleMeta.listingsTabEn,
    visibleListings.length,
    effectiveRole,
    isBusinessOwner,
    isRealStaff,
    isEmployer,
    pendingMerchantProformas,
    pendingEnterpriseProformas,
    lowStockItems.length,
    submittedJobAppsCount,
    pendingPaymentsCount,
    openReportsCount,
    openTicketsCount,
    pendingSocialCount,
    unreadNotifs,
  ]);

  const currentTab: DashboardTabId = tabs.some((t) => t.id === activeTab) ? activeTab : 'overview';

  const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n);

  function exportMaskedCsv() {
    const headers = ['ListingCode', 'Type', 'Location', 'PriceETB', 'Views', 'Leads', 'SellerPhoneMasked', 'Status'];
    const rows = snapshot.listings.map((l) => [
      csvEscape(l.listingCode),
      csvEscape(l.listingType),
      csvEscape(l.locationLabel),
      csvEscape(l.priceEtb),
      csvEscape(l.views),
      csvEscape(l.leadsCount),
      csvEscape(maskIdentifierForExport(l.seller.phone)),
      csvEscape(l.status),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'maraki-gebeya-analytics-masked.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleTicketSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (ticketSubject.trim().length < 3 || ticketBody.trim().length < 8) return;
    await onSubmitTicket(ticketSubject.trim(), 'trust', ticketBody.trim());
    setTicketSubject('');
    setTicketBody('');
    setTicketDone(true);
    setTimeout(() => setTicketDone(false), 3000);
  }

  const kpiCards: { label: string; value: number; accent: string; iconBg: string; iconColor: string; Icon: typeof Package; onClick?: () => void }[] = [
    {
      label: isAm ? 'ንቁ ማስታወቂያዎች' : ui.kpiActiveListings,
      value: activeListingsCount,
      accent: 'text-mk-text',
      iconBg: roleMeta.badgeBg,
      iconColor: roleMeta.badgeText,
      Icon: RoleIcon,
      onClick: () => setActiveTab('listings'),
    },
    {
      label: ui.kpiTotalViews,
      value: totalViews,
      accent: 'text-mk-text',
      iconBg: 'bg-mk-bg',
      iconColor: 'text-mk-body',
      Icon: Eye,
    },
    {
      label: ui.kpiContactLeads,
      value: totalLeads,
      accent: 'text-mk-primary',
      iconBg: 'bg-mk-primary-soft',
      iconColor: 'text-mk-primary',
      Icon: MessageSquare,
    },
    isRealStaff
      ? {
          label: ui.kpiPendingReviews,
          value: pendingPaymentsCount + openReportsCount,
          accent: 'text-[#B45309]',
          iconBg: 'bg-[#FEF7E6]',
          iconColor: 'text-[#B45309]',
          Icon: AlertTriangle,
          onClick: () => setActiveTab(pendingPaymentsCount > 0 ? 'payments' : 'moderation'),
        }
      : isEmployer
        ? {
            label: isAm ? 'የሥራ ማመልከቻዎች' : 'Job Applications',
            value: snapshot.jobApplications.length,
            accent: 'text-[#3730A3]',
            iconBg: 'bg-[#EEF2FF]',
            iconColor: 'text-[#3730A3]',
            Icon: Users,
            onClick: () => setActiveTab('jobs'),
          }
        : isBusinessOwner
          ? {
              label: isAm ? 'ዝቅተኛ ክምችት (SKU)' : 'Low Stock SKUs',
              value: lowStockItems.length,
              accent: 'text-[#B45309]',
              iconBg: 'bg-[#FEF7E6]',
              iconColor: 'text-[#B45309]',
              Icon: AlertTriangle,
              onClick: () => setActiveTab('inventory'),
            }
          : {
              label: isAm ? 'ማስታወቂያ Boost' : 'Promoted Posts',
              value: boostedCount,
              accent: 'text-[#B45309]',
              iconBg: 'bg-[#FEF7E6]',
              iconColor: 'text-[#B45309]',
              Icon: Rocket,
              onClick: () => setActiveTab('listings'),
            },
  ];

  return (
    <div className="space-y-6">
      {/* Clean Role-Specific Header */}
      <section className={`rounded-2xl border border-mk-border bg-gradient-to-r ${roleMeta.heroBg} p-5 sm:p-6`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-4 min-w-0">
            <div className={`h-12 w-12 rounded-2xl ${roleMeta.badgeBg} ${roleMeta.badgeText} flex items-center justify-center shrink-0`}>
              <RoleIcon className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${roleMeta.badgeBg} ${roleMeta.badgeText}`}>
                  {localizeRole(effectiveRole, ui)}
                </span>
                {currentUser && (
                  <span className="text-xs text-mk-muted truncate">
                    {isAm ? `ሰላም፣ ${currentUser.name}` : `Hi, ${currentUser.name}`}
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-mk-text leading-tight">
                {isAm ? roleMeta.titleAm : roleMeta.titleEn}
              </h1>
              <p className="text-xs sm:text-sm text-mk-muted max-w-2xl">
                {isAm ? roleMeta.subAm : roleMeta.subEn}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onQuickPost && (
              <button
                type="button"
                onClick={() => onQuickPost(roleMeta.defaultType)}
                className="min-h-[40px] px-4 rounded-xl bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap transition-colors"
              >
                <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                <span>{isAm ? roleMeta.ctaAm : roleMeta.ctaEn}</span>
              </button>
            )}
            {currentUser ? (
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] px-3.5 rounded-xl border border-mk-border-strong bg-white hover:border-mk-warn-text text-xs font-semibold text-mk-body hover:text-mk-warn-text cursor-pointer transition-colors"
              >
                {ui.signOut}
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[40px] px-3.5 rounded-xl border border-mk-primary bg-white text-mk-primary text-xs font-semibold hover:bg-mk-primary/5 cursor-pointer"
              >
                {ui.signInCreateBtn}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Clean 4-Card KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {kpiCards.map((card) => {
          const KIcon = card.Icon;
          const Tag = card.onClick ? 'button' : 'div';
          return (
            <Tag
              key={card.label}
              {...(card.onClick ? { type: 'button' as const, onClick: card.onClick } : {})}
              className={`text-left bg-white rounded-2xl border border-mk-border p-3.5 sm:p-4 flex items-center justify-between gap-2 sm:gap-3 transition-all ${
                card.onClick ? 'hover:border-mk-primary/50 hover:shadow-sm cursor-pointer' : ''
              }`}
            >
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-mk-muted leading-snug">{card.label}</p>
                <p className={`mt-1 text-xl sm:text-2xl font-bold font-latin tabular-nums ${card.accent}`}>
                  {fmtNum(card.value)}
                </p>
              </div>
              <div className={`h-8 w-8 sm:h-10 sm:w-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0`}>
                <KIcon className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={1.9} aria-hidden="true" />
              </div>
            </Tag>
          );
        })}
      </div>

      {/* Role-Specific Simple Tab Navigation */}
      <nav
        aria-label="Dashboard sections"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 border-b border-mk-border"
      >
        {tabs.map((tab) => {
          const TIcon = tab.Icon;
          const selected = currentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                selected
                  ? 'bg-mk-primary text-white shadow-xs'
                  : 'bg-white border border-mk-border text-mk-body hover:border-mk-border-strong hover:text-mk-text'
              }`}
            >
              <TIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {typeof tab.badge === 'number' && tab.badge > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold font-latin tabular-nums leading-none ${
                    selected ? 'bg-white/20 text-white' : 'bg-mk-primary-soft text-mk-primary'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Offline Drafts Banner (always visible when drafts exist) */}
      {offlineDrafts.length > 0 && (
        <section className="bg-mk-warn-bg/60 rounded-2xl border border-mk-accent/40 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-mk-warn-text">{ui.offlineDraftsPanelTitle}</h2>
              <p className="text-xs text-mk-warn-text/80">{ui.offlineDraftsPanelNote}</p>
            </div>
            <button
              type="button"
              disabled={isOffline}
              onClick={onSyncDrafts}
              className="px-3.5 py-2 rounded-xl bg-mk-primary text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{syncNowLabel}</span>
            </button>
          </div>
          <div className="divide-y divide-mk-accent/20">
            {offlineDrafts.map((d) => (
              <div key={d.clientUuid} className="py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm">
                <div>
                  <p className="font-semibold text-mk-text">{d.title}</p>
                  <p className="text-xs text-mk-warn-text font-latin tabular-nums">
                    {formatEtb(d.priceEtb, lang)} · {localizeListingType(d.listingType, lang)} · {d.syncState}
                  </p>
                  {d.syncError && <p className="text-xs text-mk-warn-text font-medium">{d.syncError}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => onEditDraft(d)} className="px-3 py-1.5 rounded-lg border border-mk-warn-text/40 text-xs font-medium text-mk-warn-text cursor-pointer">
                    {ui.edit}
                  </button>
                  <button type="button" onClick={() => onDeleteDraft(d.clientUuid)} aria-label={`${ui.delete}: ${d.title}`} className="p-1.5 rounded-lg text-mk-warn-text hover:bg-mk-warn-text/10 cursor-pointer">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB: OVERVIEW */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          {effectiveRole === 'bookseller' && (
            <div className="rounded-2xl border border-[#8B4513]/20 bg-[#FAF3E8] px-5 py-4 text-xs sm:text-sm text-[#6B3410] flex items-start gap-3">
              <BookOpen className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
              <p>
                {isAm
                  ? 'የመፅሃፍ ሻጭ መመሪያ፡ የታተሙ (Print) መፅሃፍት ብቻ መለጠፍ ይፈቀዳል። PDF፣ eBook ወይም ዲጂታል ፋይሎች አይፈቀዱም።'
                  : 'Bookseller note: Only physical printed books are permitted. PDF, eBook, and digital downloads are blocked.'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Quick Action Tiles */}
            <section className="lg:col-span-7 bg-white rounded-2xl border border-mk-border p-5 space-y-4">
              <h2 className="text-base font-bold text-mk-text">
                {isAm ? 'ፈጣን ተግባራት' : 'Quick Actions'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {onQuickPost && (
                  <button
                    type="button"
                    onClick={() => onQuickPost(roleMeta.defaultType)}
                    className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-lg bg-mk-accent text-[#1F1612] flex items-center justify-center shrink-0">
                        <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-mk-text truncate">{isAm ? roleMeta.ctaAm : roleMeta.ctaEn}</p>
                        <p className="text-[11px] text-mk-muted truncate">{isAm ? 'አዲስ ማስታወቂያ ወዲያውኑ ይልጠፉ' : 'Publish a new listing now'}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('listings')}
                  className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`h-9 w-9 rounded-lg ${roleMeta.badgeBg} ${roleMeta.badgeText} flex items-center justify-center shrink-0`}>
                      <List className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-mk-text truncate">{isAm ? roleMeta.listingsTabAm : roleMeta.listingsTabEn}</p>
                      <p className="text-[11px] text-mk-muted font-latin truncate">{visibleListings.length} {ui.totalWord}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                </button>

                {isBusinessOwner && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('inventory')}
                    className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-lg bg-[#ECF6F1] text-[#1B5E3F] flex items-center justify-center shrink-0">
                        <Building2 className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'ቅርንጫፍ እና ክምችት' : 'Branches & Stock'}</p>
                        <p className="text-[11px] text-mk-muted truncate">{snapshot.branches.length} {isAm ? 'ቅርንጫፎች' : 'branches'} · {snapshot.inventory.length} SKU</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                  </button>
                )}

                {isEmployer && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('jobs')}
                    className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-lg bg-[#EEF2FF] text-[#3730A3] flex items-center justify-center shrink-0">
                        <Users className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'የሥራ አመልካቾች' : 'Review Applicants'}</p>
                        <p className="text-[11px] text-mk-muted truncate">{submittedJobAppsCount} {isAm ? 'አዲስ ማመልከቻ' : 'new submitted'}</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                  </button>
                )}

                {isRealStaff && (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveTab('payments')}
                      className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-[#FEF7E6] text-[#B45309] flex items-center justify-center shrink-0">
                          <CreditCard className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'ክፍያ እና ማረጋገጫ' : 'Payments & KYC'}</p>
                          <p className="text-[11px] text-mk-muted truncate">{pendingPaymentsCount} {isAm ? 'በመጠባበቅ ላይ' : 'pending'}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('plans')}
                      className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-mk-primary-soft text-mk-primary flex items-center justify-center shrink-0">
                          <Rocket className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'እቅዶች አስተዳደር' : 'Manage Plans'}</p>
                          <p className="text-[11px] text-mk-muted truncate">
                            {snapshot.platformSettings.plansEnabled ? (isAm ? 'ንቁ ነው' : 'Active') : (isAm ? 'ተዘግቷል' : 'Disabled')} · {snapshot.plans.length}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('social')}
                      className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-[#E9F5EE] text-[#0D683A] flex items-center justify-center shrink-0">
                          <Share2 className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'ሶሻል ሚዲያ ስቱዲዮ' : 'Social Media Studio'}</p>
                          <p className="text-[11px] text-mk-muted truncate">Telegram · FB · IG · TikTok</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('banner')}
                      className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-9 w-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                          <MonitorPlay className="h-4 w-4" aria-hidden="true" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'ባነር እና YouTube ቪዲዮ' : 'Banner & YouTube Video'}</p>
                          <p className="text-[11px] text-mk-muted truncate">{isAm ? 'አውቶ ስላይድ ደቂቃ እና ቪዲዮ' : 'Auto-slide timing & autoplay'}</p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setActiveTab('support')}
                  className="p-4 rounded-xl border border-mk-border hover:border-mk-primary bg-mk-bg/60 hover:bg-white text-left flex items-center justify-between gap-3 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-[#E9F5EE] text-[#0D683A] flex items-center justify-center shrink-0">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-mk-text truncate">{isAm ? 'ስልክ ማረጋገጫ እና እገዛ' : 'Verify Phone & Help'}</p>
                      <p className="text-[11px] text-mk-muted truncate">{isAm ? 'OTP ማረጋገጫ እና ቲኬት' : 'OTP check & support ticket'}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-mk-muted group-hover:text-mk-primary shrink-0" aria-hidden="true" />
                </button>
              </div>
            </section>

            {/* Recent Notifications Preview */}
            <section className="lg:col-span-5 bg-white rounded-2xl border border-mk-border p-5 flex flex-col justify-between gap-3">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-mk-text flex items-center gap-2">
                    <Bell className="h-4 w-4 text-mk-primary" aria-hidden="true" />
                    <span>{isAm ? 'የቅርብ ማሳወቂያዎች' : 'Recent Notifications'}</span>
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('notifications')}
                    className="text-xs font-semibold text-mk-primary hover:underline cursor-pointer"
                  >
                    {isAm ? 'ሁሉንም እይ' : 'View all'}
                  </button>
                </div>
                <div className="divide-y divide-mk-divider">
                  {snapshot.notifications.length === 0 ? (
                    <p className="py-8 text-xs text-mk-muted text-center">
                      {isAm ? 'እስካሁን አዲስ ማሳወቂያ የለም።' : 'No notifications yet.'}
                    </p>
                  ) : (
                    snapshot.notifications.slice(0, 4).map((n) => (
                      <div key={n.id} className={`py-2.5 text-xs space-y-0.5 ${n.read ? 'opacity-65' : ''}`}>
                        <p className="font-semibold text-mk-text line-clamp-1">{n.title}</p>
                        <p className="text-mk-muted line-clamp-1">{n.body}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
              {unreadNotifs > 0 && (
                <button
                  type="button"
                  onClick={onMarkNotificationsRead}
                  className="text-xs font-medium text-mk-body hover:text-mk-primary border border-mk-border rounded-xl py-2 cursor-pointer"
                >
                  {ui.markAllRead} ({unreadNotifs})
                </button>
              )}
            </section>
          </div>

          {isRealStaff && (
            <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-bold text-mk-text">{ui.categoryTrendsTitle}</h2>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={exportMaskedCsv}
                    className="px-3 py-1.5 rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ui.exportMaskedCsv}</span>
                  </button>
                  <a
                    href="/api/v1/admin/backup"
                    className="px-3 py-1.5 rounded-lg border border-mk-primary text-xs font-medium text-mk-primary hover:bg-mk-primary/5 inline-flex items-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ui.jsonBackup}</span>
                  </a>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {byType.map((row) => (
                  <div key={row.type} className="rounded-xl bg-mk-bg/70 p-3.5 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-mk-text">{row.label}</span>
                      <span className="text-mk-muted font-latin tabular-nums">{row.count} · {row.leads} {ui.leadsWord}</span>
                    </div>
                    <div className="h-2 rounded-full bg-mk-skeleton overflow-hidden">
                      <div className="h-full bg-mk-primary rounded-full" style={{ width: `${(row.count / maxTypeCount) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB: LISTINGS */}
      {currentTab === 'listings' && (
        <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base sm:text-lg font-bold text-mk-text">
              {isRealStaff ? ui.lifecycleTitle : (isAm ? roleMeta.listingsTabAm : roleMeta.listingsTabEn)}
              <span className="ml-2 text-xs font-medium text-mk-muted font-latin tabular-nums">
                ({filteredRoleListings.length}/{visibleListings.length})
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-56">
                <Search className="h-3.5 w-3.5 text-mk-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  placeholder={isAm ? 'ርዕስ ወይም ኮድ ፈልግ...' : 'Search title or code...'}
                  className="w-full rounded-xl border border-mk-border-strong pl-8 pr-3 py-1.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mk-primary"
                />
              </div>
              <select
                aria-label={ui.thStatus}
                value={listingStatusFilter}
                onChange={(e) => setListingStatusFilter(e.target.value as 'all' | ListingItem['status'])}
                className="rounded-xl border border-mk-border-strong bg-white px-3 py-1.5 text-xs"
              >
                <option value="all">{isAm ? 'ሁሉም ሁኔታ' : 'All Status'}</option>
                <option value="active">{ui.statusActive}</option>
                <option value="sold">{ui.statusSold}</option>
                <option value="rented">{ui.statusRented}</option>
                <option value="closed">{ui.statusClosed}</option>
                <option value="flagged">{ui.statusFlagged}</option>
              </select>
            </div>
          </div>

          {filteredRoleListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-mk-border-strong bg-mk-bg/60 p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-mk-text">
                {visibleListings.length === 0
                  ? (isAm ? 'እስካሁን ምንም ማስታወቂያ አልለጠፉም።' : 'You have not posted any listings yet.')
                  : (isAm ? 'በዚህ ማጣሪያ የተገኘ ማስታወቂያ የለም።' : 'No listings match your filter.')}
              </p>
              {visibleListings.length === 0 && onQuickPost && (
                <button
                  type="button"
                  onClick={() => onQuickPost(roleMeta.defaultType)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-mk-accent hover:bg-mk-accent-hover text-[#1F1612] text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                  <span>{isAm ? roleMeta.ctaAm : roleMeta.ctaEn}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-mk-divider">
              {filteredRoleListings.map((item) => {
                const displayTitle = (lang === 'am' || lang === 'ti') && item.titleAm ? item.titleAm : item.title;
                return (
                  <div key={item.id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenListing(item)}
                          className="text-left text-sm font-semibold text-mk-text hover:text-mk-primary cursor-pointer"
                        >
                          {displayTitle}
                        </button>
                        {item.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-mk-warn-bg px-2 py-0.5 text-[10px] font-semibold text-mk-warn-text whitespace-nowrap">
                            <Rocket className="h-2.5 w-2.5" aria-hidden="true" />
                            <span>{bs.promotedBadge}{item.boostedUntil ? ` · ${item.boostedUntil}` : ''}</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-mk-muted font-latin tabular-nums">
                        {item.listingCode} · {item.locationLabel} · <strong className="text-mk-text">{formatEtb(item.priceEtb, lang)}</strong> · {fmtNum(item.views)} {ui.viewsLabel} · {fmtNum(item.leadsCount)} {ui.leadsWord}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
                      <select
                        aria-label={`${ui.thStatus}: ${displayTitle}`}
                        value={item.status}
                        onChange={(e) => onUpdateListingStatus(item.id, e.target.value as ListingItem['status'])}
                        className="rounded-lg border border-mk-border-strong bg-white px-2.5 py-1.5 text-xs"
                      >
                        <option value="active">{ui.statusActive}</option>
                        <option value="sold">{ui.statusSold}</option>
                        <option value="rented">{ui.statusRented}</option>
                        <option value="closed">{ui.statusClosed}</option>
                        <option value="flagged">{ui.statusFlagged}</option>
                      </select>

                      {boostMenuId === item.id ? (
                        <>
                          {([7, 14, 30] as const).map((days) => (
                            <button
                              key={days}
                              type="button"
                              onClick={async () => {
                                await onBoostListing(item.id, days);
                                setBoostMenuId(null);
                              }}
                              className="px-2 py-1.5 rounded-lg bg-mk-accent text-[#1F1612] font-semibold cursor-pointer"
                            >
                              {days === 7 ? bs.boost7Days : days === 14 ? bs.boost14Days : bs.boost30Days}
                            </button>
                          ))}
                          {item.featured && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onBoostListing(item.id, 0);
                                setBoostMenuId(null);
                              }}
                              className="px-2 py-1.5 rounded-lg border border-mk-warn-text/50 text-mk-warn-text cursor-pointer"
                            >
                              {bs.stopBoostBtn}
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setBoostMenuId(item.id)}
                          className={`px-2.5 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 cursor-pointer ${
                            item.featured
                              ? 'bg-mk-warn-bg text-mk-warn-text border border-mk-accent/60'
                              : 'bg-mk-accent text-[#1F1612] hover:bg-mk-accent-hover'
                          }`}
                        >
                          <Rocket className="h-3 w-3" aria-hidden="true" />
                          <span>{bs.promoteBtn}</span>
                        </button>
                      )}
                      <button type="button" onClick={() => onEditListing(item)} className="px-2.5 py-1.5 rounded-lg border border-mk-border-strong hover:border-mk-primary cursor-pointer">{ui.edit}</button>
                      <button type="button" onClick={() => onRenewListing(item.id)} className="px-2.5 py-1.5 rounded-lg border border-mk-primary text-mk-primary cursor-pointer">{ui.renewBtn}</button>
                      <button type="button" onClick={() => onDeleteListing(item.id)} className="px-2.5 py-1.5 rounded-lg border border-mk-warn-text/40 text-mk-warn-text cursor-pointer">{ui.delete}</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB: BRANCHES & INVENTORY */}
      {currentTab === 'inventory' && (isBusinessOwner || isRealStaff) && (
        <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base sm:text-lg font-bold text-mk-text flex items-center gap-2">
              <Building2 className="h-5 w-5 text-mk-primary" aria-hidden="true" />
              <span>{ui.enterpriseBranchesTitle}</span>
            </h2>
            <select
              aria-label={ui.allBranches}
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="rounded-xl border border-mk-border-strong bg-white px-3 py-1.5 text-xs"
            >
              <option value="all">{ui.allBranches}</option>
              {snapshot.branches.map((br) => (
                <option key={br.id} value={br.id}>{br.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {snapshot.branches.map((br) => (
              <div key={br.id} className="rounded-xl bg-mk-bg/60 border border-mk-border p-4 space-y-1">
                <p className="text-sm font-semibold text-mk-text">{br.name}</p>
                <p className="text-xs text-mk-muted">{br.location} · {ui.managerPrefix} {br.manager}</p>
                <p className="text-xs font-semibold text-mk-primary font-latin tabular-nums">{br.activeListings} {ui.activeListingsSuffix}</p>
              </div>
            ))}
          </div>

          {lowStockItems.length > 0 && (
            <div className="rounded-xl bg-mk-warn-bg text-mk-warn-text px-4 py-2.5 text-xs">
              {ui.lowStockAlertPrefix} {lowStockItems.map((i) => `${i.sku} (${i.quantity} ${ui.leftWord})`).join(', ')}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-mk-border text-xs text-mk-muted">
                <tr>
                  <th className="py-2 pr-4 font-medium">{ui.thSku}</th>
                  <th className="py-2 pr-4 font-medium">{ui.thProduct}</th>
                  <th className="py-2 pr-4 font-medium">{ui.thPrice}</th>
                  <th className="py-2 pr-4 font-medium">{ui.thQty}</th>
                  <th className="py-2 font-medium text-right">{ui.thStockAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-mk-divider">
                {filteredInventory.map((item) => {
                  const low = item.quantity <= item.lowStockThreshold;
                  return (
                    <tr key={item.id}>
                      <td className="py-3 pr-4 font-latin text-xs text-mk-muted">{item.sku}</td>
                      <td className="py-3 pr-4">
                        <p className="font-medium text-mk-text">{item.name}</p>
                        <p className="text-xs text-mk-muted">{item.variant}</p>
                      </td>
                      <td className="py-3 pr-4 font-latin tabular-nums text-mk-text">{formatEtb(item.unitPriceEtb, lang)}</td>
                      <td className={`py-3 pr-4 font-latin tabular-nums font-semibold ${low ? 'text-mk-warn-text' : 'text-mk-primary'}`}>
                        {item.quantity} {low ? ui.lowTag : ''}
                      </td>
                      <td className="py-3 text-right whitespace-nowrap space-x-1.5">
                        <button type="button" onClick={() => onAdjustStock(item.id, -1, 'Branch dispatch')} className="px-2.5 py-1 rounded-lg border border-mk-border-strong text-xs cursor-pointer">-1</button>
                        <button type="button" onClick={() => onAdjustStock(item.id, 5, 'Restock delivery')} className="px-2.5 py-1 rounded-lg border border-mk-primary text-mk-primary text-xs font-medium cursor-pointer">+5</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4 border-t border-mk-border">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!branchName || !branchLoc) return;
                await onAddBranch({ name: branchName, location: branchLoc, manager: branchMgr });
                setBranchName(''); setBranchLoc(''); setBranchMgr('');
              }}
              className="space-y-2.5"
            >
              <p className="text-sm font-semibold text-mk-text">{ui.addBranchTitle}</p>
              <input type="text" required value={branchName} onChange={(e) => setBranchName(e.target.value)} placeholder={ui.branchNamePlaceholder} className="w-full rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required value={branchLoc} onChange={(e) => setBranchLoc(e.target.value)} placeholder={ui.locationShortPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
                <input type="text" value={branchMgr} onChange={(e) => setBranchMgr(e.target.value)} placeholder={ui.managerShortPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-mk-primary text-white text-xs font-semibold cursor-pointer">{ui.addBranchBtn}</button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!skuCode || !skuName) return;
                await onAddSku({
                  sku: skuCode,
                  name: skuName,
                  variant: skuVariant || 'Standard',
                  branchId: branchFilter === 'all' ? snapshot.branches[0]?.id || 'br-bole' : branchFilter,
                  quantity: Number(skuQty || 0),
                  lowStockThreshold: 4,
                  unitPriceEtb: Number(skuPrice || 0),
                });
                setSkuCode(''); setSkuName(''); setSkuVariant('');
              }}
              className="space-y-2.5"
            >
              <p className="text-sm font-semibold text-mk-text">{ui.addSkuTitle}</p>
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required value={skuCode} onChange={(e) => setSkuCode(e.target.value)} placeholder={ui.skuCodePlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs font-latin uppercase" />
                <input type="text" required value={skuName} onChange={(e) => setSkuName(e.target.value)} placeholder={ui.productNamePlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
                <input type="text" value={skuVariant} onChange={(e) => setSkuVariant(e.target.value)} placeholder={ui.variantPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={0} value={skuQty} onChange={(e) => setSkuQty(e.target.value)} placeholder={ui.qtyPlaceholder} className="rounded-xl border border-mk-border-strong px-2.5 py-2 text-xs tabular-nums" />
                  <input type="number" min={0} value={skuPrice} onChange={(e) => setSkuPrice(e.target.value)} placeholder="ETB" className="rounded-xl border border-mk-border-strong px-2.5 py-2 text-xs tabular-nums" />
                </div>
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-mk-primary text-white text-xs font-semibold cursor-pointer">{ui.addSkuBtn}</button>
            </form>
          </div>

          <div className="pt-4 border-t border-mk-border space-y-2">
            <p className="text-sm font-semibold text-mk-text">{ui.stockHistoryTitle}</p>
            <div className="divide-y divide-mk-divider max-h-48 overflow-y-auto text-xs">
              {snapshot.stockMovements.slice(0, 12).map((mov) => (
                <div key={mov.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-latin">
                    <strong>{mov.sku}</strong> · {mov.delta > 0 ? `+${mov.delta}` : mov.delta} · {mov.reason}
                  </span>
                  <span className="text-mk-muted font-latin">{mov.actor} · {mov.createdAt.slice(0, 16).replace('T', ' ')}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB: JOB APPLICATIONS */}
      {currentTab === 'jobs' && (isEmployer || isRealStaff) && (
        <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
          <h2 className="text-base sm:text-lg font-bold text-mk-text">
            {ui.jobAppsTitle} ({snapshot.jobApplications.length})
          </h2>
          {snapshot.jobApplications.length === 0 ? (
            <p className="py-10 text-xs sm:text-sm text-mk-muted text-center bg-mk-bg/50 rounded-xl border border-dashed border-mk-border">
              {isAm ? 'እስካሁን የሥራ ማመልከቻ አልደረሰዎትም።' : 'No job applications received yet.'}
            </p>
          ) : (
            <div className="divide-y divide-mk-divider">
              {snapshot.jobApplications.map((app) => (
                <div key={app.id} className="py-4 flex flex-wrap items-start justify-between gap-3 text-xs sm:text-sm">
                  <div className="space-y-1 max-w-xl">
                    <p className="font-semibold text-mk-text">{app.applicantName} · {app.phone} · CV: {app.cvReference}</p>
                    <p className="text-mk-primary font-medium text-xs">{app.listingTitle}</p>
                    <p className="text-mk-muted text-xs">{app.coverNote}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-mk-body px-2.5 py-1 rounded-full bg-mk-bg">{localizeStatus(app.status, ui)}</span>
                    {app.status === 'submitted' && (
                      <>
                        <button type="button" onClick={() => onUpdateJobApp(app.id, 'shortlisted')} className="px-3 py-1.5 rounded-lg bg-mk-secondary hover:bg-mk-secondary-hover text-white font-semibold cursor-pointer">{ui.shortlistBtn}</button>
                        <button type="button" onClick={() => onUpdateJobApp(app.id, 'rejected')} className="px-3 py-1.5 rounded-lg border border-mk-warn-text text-mk-warn-text font-semibold cursor-pointer">{ui.declineBtn}</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB: ADMIN MANUAL PAYMENTS & VERIFICATIONS */}
      {currentTab === 'payments' && isRealStaff && (
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-bold text-mk-text flex items-center gap-2">
                <Shield className="h-5 w-5 text-mk-primary" aria-hidden="true" />
                <span>{ui.adminProofQueueTitle}</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={exportMaskedCsv} className="px-3 py-1.5 rounded-lg border border-mk-border-strong text-xs font-medium text-mk-body hover:border-mk-primary inline-flex items-center gap-1.5 cursor-pointer">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.exportMaskedCsv}</span>
                </button>
                <a href="/api/v1/admin/backup" className="px-3 py-1.5 rounded-lg border border-mk-primary text-xs font-medium text-mk-primary hover:bg-mk-primary/5 inline-flex items-center gap-1.5">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.jsonBackup}</span>
                </a>
              </div>
            </div>

            <div className="divide-y divide-mk-border">
              {snapshot.paymentProofs.map((proof) => (
                <div key={proof.id} className="py-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-mk-text font-latin">
                        {proof.userName} · {localizePlanName(proof.planName, ui)} · {formatEtb(proof.amountEtb, lang)}
                      </p>
                      <p className="text-xs text-mk-muted font-latin">
                        {proof.paymentMethod.toUpperCase()} · <strong>{proof.transactionReference}</strong> · SHA-256: {proof.receiptHashSha256.slice(0, 14)}…
                      </p>
                      {proof.receiptAttached && (
                        <a
                          href={`/api/v1/admin/payment-proofs/${encodeURIComponent(proof.id)}/screenshot`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-mk-primary hover:underline"
                        >
                          <Download className="h-3 w-3" aria-hidden="true" />
                          <span>{isAm ? 'የደረሰኝ ምስል (ለአስተዳዳሪ ብቻ)' : 'View Private Receipt Screenshot'}</span>
                        </a>
                      )}
                      {(proof.duplicateRefFlag || proof.duplicateHashFlag) && (
                        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-mk-warn-text bg-mk-warn-bg px-2.5 py-1 rounded">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{ui.duplicateDetectedFull}</span>
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-mk-bg text-mk-text">{localizeStatus(proof.status, ui)}</span>
                  </div>

                  {proof.status === 'pending' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminReason[proof.id] ?? ''}
                        onChange={(e) => setAdminReason((prev) => ({ ...prev, [proof.id]: e.target.value }))}
                        placeholder={ui.mandatoryReasonPlaceholder}
                        className="flex-1 min-w-[200px] rounded-xl border border-mk-border-strong px-3 py-1.5 text-xs"
                      />
                      <button type="button" onClick={() => onReviewProof(proof.id, 'approved', adminReason[proof.id] || ui.defaultApproveReason)} className="px-3.5 py-1.5 rounded-lg bg-mk-secondary hover:bg-mk-secondary-hover text-white text-xs font-semibold cursor-pointer">
                        {ui.approveBtn}
                      </button>
                      <button type="button" onClick={() => onReviewProof(proof.id, 'rejected', adminReason[proof.id] || ui.defaultRejectReason)} className="px-3.5 py-1.5 rounded-lg border border-mk-warn-text text-mk-warn-text text-xs font-semibold cursor-pointer">
                        {ui.rejectBtn}
                      </button>
                    </div>
                  )}

                  {proof.status === 'approved' && onRefundProof && (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={adminReason[`ref-${proof.id}`] ?? ''}
                        onChange={(e) => setAdminReason((prev) => ({ ...prev, [`ref-${proof.id}`]: e.target.value }))}
                        placeholder={isAm ? 'የተመላሽ ምክንያት...' : 'Refund reason (min 4 chars)...'}
                        className="flex-1 min-w-[200px] rounded-xl border border-mk-border-strong px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => onRefundProof(proof.id, adminReason[`ref-${proof.id}`] || 'Refunded by administrator')}
                        className="px-3 py-1.5 rounded-lg border border-mk-warn-text text-mk-warn-text text-xs font-semibold cursor-pointer"
                      >
                        {isAm ? 'ተመላሽ አድርግ' : 'Mark Refunded'}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
            <h2 className="text-base font-bold text-mk-text">{ui.verificationsQueueTitle}</h2>
            <div className="divide-y divide-mk-divider">
              {snapshot.verifications.map((ver) => (
                <div key={ver.id} className="py-3 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="font-semibold text-mk-text">{ver.userName}</span>
                    <span className="text-mk-muted">{localizeStatus(ver.status, ui)}</span>
                  </div>
                  <p className="text-mk-muted">{ver.requestedTier} · {ver.documentLabel}</p>
                  {ver.status === 'pending' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => onReviewVerification(ver.id, 'approved', 'Documents verified')} className="px-3 py-1.5 rounded-lg bg-mk-secondary hover:bg-mk-secondary-hover text-white font-semibold cursor-pointer">
                        {ui.approveBtn}
                      </button>
                      <button type="button" onClick={() => onReviewVerification(ver.id, 'rejected', 'Unclear document scan')} className="px-3 py-1.5 rounded-lg border border-mk-warn-text text-mk-warn-text font-semibold cursor-pointer">
                        {ui.rejectBtn}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: ADMIN REPORTS & TICKETS */}
      {currentTab === 'moderation' && isRealStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
            <h2 className="text-base font-bold text-mk-text">{ui.reportsQueueTitle}</h2>
            <div className="divide-y divide-mk-divider">
              {snapshot.reports.map((rpt) => (
                <div key={rpt.id} className="py-3 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-mk-text">{rpt.listingTitle}</span>
                    <span className="text-mk-muted">{localizeStatus(rpt.status, ui)}</span>
                  </div>
                  <p className="text-mk-muted">{rpt.reason} — {rpt.details}</p>
                  {rpt.status === 'open' && (
                    <div className="flex gap-2">
                      <button type="button" onClick={() => onReviewReport(rpt.id, 'actioned', 'Flagged for manual audit')} className="px-3 py-1.5 rounded-lg bg-mk-warn-text text-white font-semibold cursor-pointer">
                        {ui.flagListingBtn}
                      </button>
                      <button type="button" onClick={() => onReviewReport(rpt.id, 'dismissed', 'No policy violation found')} className="px-3 py-1.5 rounded-lg border border-mk-border-strong text-mk-body font-semibold cursor-pointer">
                        {ui.dismissBtn}
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-4">
            <h2 className="text-base font-bold text-mk-text">{ui.supportQueueTitle}</h2>
            <div className="divide-y divide-mk-divider max-h-96 overflow-y-auto">
              {snapshot.tickets.map((tkt) => (
                <div key={tkt.id} className="py-3 space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold text-mk-text">{tkt.subject}</span>
                    <span className="text-mk-muted">{localizeStatus(tkt.status, ui)}</span>
                  </div>
                  <p className="text-mk-muted">{tkt.message}</p>
                  {tkt.reply && <p className="text-mk-primary">{ui.sellerReplyLabel} {tkt.reply}</p>}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={ticketReplies[tkt.id] ?? ''}
                      onChange={(e) => setTicketReplies((prev) => ({ ...prev, [tkt.id]: e.target.value }))}
                      placeholder={ui.writeReplyPlaceholder}
                      className="flex-1 rounded-lg border border-mk-border-strong px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await onReplyTicket(tkt.id, ticketReplies[tkt.id] || ui.statusResolved, 'resolved');
                        setTicketReplies((prev) => ({ ...prev, [tkt.id]: '' }));
                      }}
                      className="px-3 py-1.5 rounded-lg bg-mk-primary text-white font-semibold cursor-pointer"
                    >
                      {ui.resolveBtn}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: ADMIN PLANS */}
      {currentTab === 'plans' && isRealStaff && onTogglePlansEnabled && onCreatePlan && onUpdatePlan && onDeletePlan && (
        <AdminPlansManager
          lang={lang}
          plans={snapshot.plans}
          plansEnabled={snapshot.platformSettings.plansEnabled}
          onTogglePlansEnabled={onTogglePlansEnabled}
          onCreatePlan={onCreatePlan}
          onUpdatePlan={onUpdatePlan}
          onDeletePlan={onDeletePlan}
        />
      )}

      {/* TAB: ADMIN SOCIAL STUDIO */}
      {currentTab === 'social' && isRealStaff && onSaveSocialSettings && onQueueSocialPost && onUpdateSocialStatus && onDeleteSocialPost && (
        <AdminSocialStudio
          lang={lang}
          listings={snapshot.listings}
          socialAutoQueue={snapshot.platformSettings.socialAutoQueue}
          socialChannels={snapshot.platformSettings.socialChannels}
          socialQueue={snapshot.socialQueue}
          onSaveSocialSettings={onSaveSocialSettings}
          onQueuePost={onQueueSocialPost}
          onUpdateQueueStatus={onUpdateSocialStatus}
          onDeleteQueuePost={onDeleteSocialPost}
        />
      )}

      {/* TAB: ADMIN BANNER & YOUTUBE VIDEO */}
      {currentTab === 'banner' && isRealStaff && onSaveBannerSettings && (
        <AdminBannerManager
          lang={lang}
          bannerSettings={snapshot.platformSettings.bannerSettings ?? DEFAULT_BANNER_SETTINGS}
          onSaveBannerSettings={onSaveBannerSettings}
          onUploadBannerImage={onUploadBannerImage}
        />
      )}

      {/* TAB: ADMIN SYSTEM & AUDIT */}
      {currentTab === 'system' && isRealStaff && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!newRegion || !newCity || !newSubCity) return;
              await onAddLocation({ region: newRegion, city: newCity, subCity: newSubCity, labelAm: newLabelAm });
              setNewRegion('');
              setNewCity('');
              setNewSubCity('');
              setNewLabelAm('');
            }}
            className="bg-white rounded-2xl border border-mk-border p-5 space-y-3"
          >
            <h2 className="text-base font-bold text-mk-text">{ui.addLocationTitle}</h2>
            <p className="text-xs text-mk-muted">{ui.managingLocationsNote} {snapshot.locations.length}</p>
            <div className="grid grid-cols-2 gap-2.5">
              <input type="text" required value={newRegion} onChange={(e) => setNewRegion(e.target.value)} placeholder={ui.regionPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
              <input type="text" required value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder={ui.cityPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
              <input type="text" required value={newSubCity} onChange={(e) => setNewSubCity(e.target.value)} placeholder={ui.subCityPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
              <input type="text" value={newLabelAm} onChange={(e) => setNewLabelAm(e.target.value)} placeholder={ui.amharicLabelPlaceholder} className="rounded-xl border border-mk-border-strong px-3 py-2 text-xs" />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-mk-primary text-white text-xs font-semibold cursor-pointer">
              {ui.addLocationBtn}
            </button>
          </form>

          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-3">
            <h2 className="text-base font-bold text-mk-text">{ui.auditLogTitle}</h2>
            <div className="divide-y divide-mk-divider max-h-72 overflow-y-auto">
              {snapshot.auditLogs.slice(0, 15).map((log) => (
                <div key={log.id} className="py-2 text-xs space-y-0.5">
                  <p className="font-semibold text-mk-text">{log.action} · {log.actor}</p>
                  <p className="text-mk-muted">{log.detail}</p>
                  <p className="text-[11px] text-mk-muted font-latin">{log.createdAt.slice(0, 16).replace('T', ' ')}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: NOTIFICATIONS */}
      {currentTab === 'notifications' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <section className="lg:col-span-8 bg-white rounded-2xl border border-mk-border p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-mk-text flex items-center gap-2">
                <Bell className="h-4 w-4 text-mk-primary" aria-hidden="true" />
                <span>{ui.notificationsTitle} ({unreadNotifs} {ui.unreadLabel})</span>
              </h2>
              {unreadNotifs > 0 && (
                <button type="button" onClick={onMarkNotificationsRead} className="text-xs font-semibold text-mk-primary hover:underline cursor-pointer">
                  {ui.markAllRead}
                </button>
              )}
            </div>
            <div className="divide-y divide-mk-divider max-h-96 overflow-y-auto">
              {snapshot.notifications.map((n) => (
                <div key={n.id} className={`py-3 text-xs sm:text-sm space-y-0.5 ${n.read ? 'opacity-65' : ''}`}>
                  <p className="font-semibold text-mk-text">{n.title}</p>
                  <p className="text-mk-muted text-xs">{n.body}</p>
                  <p className="text-[11px] text-mk-muted font-latin">{n.createdAt.slice(0, 16).replace('T', ' ')}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="lg:col-span-4 bg-white rounded-2xl border border-mk-border p-5 space-y-3 h-fit">
            <h2 className="text-base font-bold text-mk-text">{ui.notifConsentTitle}</h2>
            <div className="space-y-3 text-xs sm:text-sm text-mk-body">
              {([
                { key: 'inApp', label: ui.prefInApp },
                { key: 'email', label: ui.prefEmail },
                { key: 'sms', label: ui.prefSms },
                { key: 'marketingConsent', label: ui.prefMarketing },
              ] as { key: keyof NotificationPreferences; label: string }[]).map((opt) => (
                <label key={opt.key} className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={snapshot.notificationPrefs[opt.key]}
                    onChange={(e) => onUpdateNotifPrefs({ [opt.key]: e.target.checked })}
                    className="accent-mk-primary h-4 w-4"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: VERIFY & SUPPORT */}
      {currentTab === 'support' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-3">
            <h2 className="text-base font-bold text-mk-text flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-mk-secondary" aria-hidden="true" />
              <span>{ui.otpTitle}</span>
            </h2>
            <p className="text-xs text-mk-muted">{ui.otpNote}</p>
            <div className="flex gap-2">
              <input type="tel" value={otpPhone} onChange={(e) => setOtpPhone(e.target.value)} className="flex-1 rounded-xl border border-mk-border-strong px-3 py-2 text-sm font-latin" placeholder="+251911..." />
              <button type="button" onClick={async () => { const res = await onRequestOtp(otpPhone); setOtpStatus(res.ok ? `OTP: ${res.code}` : res.error || 'Error'); }} className="px-4 py-2 rounded-xl bg-mk-primary text-white text-xs font-semibold cursor-pointer whitespace-nowrap">{ui.sendOtpBtn}</button>
            </div>
            <div className="flex gap-2">
              <input type="text" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} className="flex-1 rounded-xl border border-mk-border-strong px-3 py-2 text-sm font-latin tabular-nums" placeholder={ui.otpCodePlaceholder} />
              <button type="button" onClick={async () => { const res = await onVerifyOtp(otpPhone, otpCode); setOtpStatus(res.ok ? ui.otpVerifiedMsg : res.error || 'Failed'); }} className="px-4 py-2 rounded-xl border border-mk-primary text-mk-primary text-xs font-semibold cursor-pointer whitespace-nowrap">{ui.verifyBtn}</button>
            </div>
            {otpStatus && <p className="text-xs font-medium text-mk-primary font-latin">{otpStatus}</p>}
          </section>

          <section className="bg-white rounded-2xl border border-mk-border p-5 space-y-3">
            <h2 className="text-base font-bold text-mk-text">{ui.supportTicketTitle}</h2>
            <form onSubmit={handleTicketSubmit} className="space-y-2.5">
              <input type="text" value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} placeholder={ui.ticketSubjectPlaceholder} className="w-full rounded-xl border border-mk-border-strong px-3 py-2 text-sm" />
              <textarea rows={3} value={ticketBody} onChange={(e) => setTicketBody(e.target.value)} placeholder={ui.ticketBodyPlaceholder} className="w-full rounded-xl border border-mk-border-strong px-3 py-2 text-sm" />
              <div className="flex items-center justify-between gap-2">
                <button type="submit" className="px-4 py-2 rounded-xl bg-mk-primary text-white text-xs font-semibold cursor-pointer">{ui.openTicketBtn}</button>
                {ticketDone && <span className="text-xs text-mk-primary font-medium">{ui.ticketSubmittedMsg}</span>}
              </div>
            </form>
          </section>
        </div>
      )}
      {/* TAB: MERCHANT SHOP PROFORMA */}
      {currentTab === 'proforma_merchant' && (effectiveRole === 'merchant' || isRealStaff) && onQuoteProforma && onRespondProforma && (
        <ProformaManager
          lang={lang}
          targetType="merchant"
          proformas={allProformas}
          currentUser={currentUser}
          isStaff={isRealStaff}
          onQuoteProforma={onQuoteProforma}
          onRespondProforma={onRespondProforma}
        />
      )}

      {/* TAB: ENTERPRISE ORGANIZATION RFQ */}
      {currentTab === 'proforma_enterprise' && (effectiveRole === 'enterprise' || isRealStaff) && onQuoteProforma && onRespondProforma && (
        <ProformaManager
          lang={lang}
          targetType="enterprise"
          proformas={allProformas}
          currentUser={currentUser}
          isStaff={isRealStaff}
          onQuoteProforma={onQuoteProforma}
          onRespondProforma={onRespondProforma}
        />
      )}
    </div>
  );
}
