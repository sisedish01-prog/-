export type LanguageCode = 'am' | 'en' | 'om' | 'ti' | 'so';

export type ListingType = 'sales' | 'rentals' | 'services' | 'jobs' | 'logistics' | 'books';

export type VerificationTier = 'none' | 'phone' | 'identity' | 'business_tin';

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'moderator'
  | 'buyer'
  | 'seller'
  | 'property_owner'
  | 'service_provider'
  | 'logistics_operator'
  | 'employer'
  | 'bookseller'
  | 'merchant'
  | 'enterprise';

export type ListingStatus = 'active' | 'draft' | 'sold' | 'rented' | 'closed' | 'flagged' | 'expired';

export type PaymentMethod =
  | 'telebirr'
  | 'cbe'
  | 'awash'
  | 'dashen'
  | 'abyssinia'
  | 'oromia'
  | 'bank_transfer';

export type PaymentProofStatus = 'pending' | 'approved' | 'rejected' | 'refunded';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  verificationTier: VerificationTier;
  marketingConsent: boolean;
  emailVerified?: boolean;
  phoneVerified?: boolean;
  createdAt: string;
}

export interface AdminUserSummary extends AuthUser {
  failedLogins: number;
  lockedUntil?: string;
}

export interface OrderItem {
  id: string;
  listingId: string;
  listingCode: string;
  listingTitle: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  quantity: number;
  totalEtb: number;
  status: 'requested' | 'accepted' | 'completed' | 'cancelled';
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  channel: 'in_app' | 'sms' | 'email' | 'push';
  read: boolean;
  isPublic?: boolean;
  listingId?: string;
  listingCode?: string;
  listingType?: ListingType;
  priceEtb?: number;
  locationLabel?: string;
  createdAt: string;
}

export interface JobApplicationItem {
  id: string;
  listingId: string;
  listingTitle: string;
  applicantName: string;
  phone: string;
  cvReference: string;
  coverNote: string;
  status: 'submitted' | 'shortlisted' | 'rejected';
  createdAt: string;
}

export interface NotificationPreferences {
  inApp: boolean;
  sms: boolean;
  email: boolean;
  marketingConsent: boolean;
}

export interface LocationNode {
  id: string;
  region: string;
  city: string;
  subCity: string;
  labelAm: string;
  labelEn: string;
}

export interface CategoryMeta {
  id: string;
  listingType: ListingType;
  labelKey: string;
  subcategories: { id: string; labelEn: string; labelAm: string }[];
}

export interface ListingAttributes {
  // sales
  condition?: 'new' | 'like_new' | 'used' | 'refurbished';
  brand?: string;
  model?: string;
  warranty?: string;
  // rentals
  billingPeriod?: 'hourly' | 'daily' | 'monthly' | 'yearly';
  depositEtb?: number;
  availabilityDate?: string;
  bedrooms?: number;
  // services
  serviceArea?: string;
  pricingType?: 'fixed' | 'hourly' | 'quote';
  experienceYears?: number;
  // jobs
  salaryMin?: number;
  salaryMax?: number;
  employmentType?: 'full_time' | 'part_time' | 'contract' | 'remote';
  deadline?: string;
  applicationMethod?: 'in_app' | 'email' | 'phone';
  // logistics
  originLocation?: string;
  destinationLocation?: string;
  vehicleType?: string;
  payloadKg?: number;
  // books (physical print editions only — not digital)
  author?: string;
  publisher?: string;
  bookLanguage?: string;
  binding?: 'hardcover' | 'paperback';
  isbn?: string;
  publishYear?: number;
  pages?: number;
}

export interface SellerProfile {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  verificationTier: VerificationTier;
  memberSince: string;
  responseRate: number;
  rating: number;
  reviewCount: number;
  branchCount?: number;
  orgName?: string;
}

export interface ListingItem {
  id: string;
  listingCode: string; // e.g. MG-1042
  userId: string;
  seller: SellerProfile;
  categoryId: string;
  subcategoryId?: string;
  subcategoryLabel?: string;
  listingType: ListingType;
  status: ListingStatus;
  title: string;
  titleAm?: string;
  description: string;
  priceEtb: number;
  negotiable: boolean;
  locationId: string;
  locationLabel: string;
  images: string[];
  featured: boolean;
  boostedUntil?: string;
  views: number;
  leadsCount: number;
  attributes: ListingAttributes;
  searchText: string;
  riskSignals: string[];
  expiresAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface OfflineDraft {
  clientUuid: string;
  baseListingId?: string;
  baseUpdatedAt?: string;
  listingType: ListingType;
  categoryId: string;
  subcategoryId?: string;
  subcategoryLabel?: string;
  title: string;
  description: string;
  priceEtb: number;
  negotiable: boolean;
  locationId: string;
  locationLabel?: string;
  attributes: ListingAttributes;
  images: string[];
  updatedAt: string;
  syncState: 'local' | 'syncing' | 'conflict' | 'error' | 'synced';
  syncError?: string;
  serverConflictCopy?: ListingItem;
}

export interface ConversationMessage {
  id: string;
  listingId: string;
  listingTitle: string;
  senderName: string;
  senderRole: 'buyer' | 'seller';
  body: string;
  channel: 'in_app' | 'whatsapp' | 'telegram' | 'sms' | 'phone_reveal';
  createdAt: string;
}

export interface SavedSearch {
  id: string;
  query: string;
  listingType: ListingType | 'all';
  locationId: string;
  verifiedOnly: boolean;
  alertsEnabled: boolean;
  createdAt: string;
}

export interface ReviewItem {
  id: string;
  listingId: string;
  authorName: string;
  rating: number;
  comment: string;
  sellerReply?: string;
  createdAt: string;
}

export interface PaymentProofItem {
  id: string;
  userId: string;
  userName: string;
  planName: string;
  amountEtb: number;
  paymentMethod: PaymentMethod;
  transactionReference: string;
  receiptHashSha256: string;
  receiptAttached?: boolean;
  duplicateRefFlag: boolean;
  duplicateHashFlag: boolean;
  status: PaymentProofStatus;
  reason?: string;
  refundReason?: string;
  reviewedBy?: string;
  submittedAt: string;
  reviewedAt?: string;
  refundedAt?: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  userName: string;
  phone: string;
  requestedTier: 'identity' | 'business_tin';
  documentLabel: string;
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
  submittedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  actorUserId?: string;
  action: string;
  entityType: string;
  entityId: string;
  detail: string;
  ipAddress?: string;
  result?: 'success' | 'denied' | 'failed';
  createdAt: string;
}

export interface BranchItem {
  id: string;
  name: string;
  location: string;
  manager: string;
  activeListings: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  branchId: string;
  name: string;
  variant: string;
  quantity: number;
  lowStockThreshold: number;
  unitPriceEtb: number;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  inventoryId: string;
  sku: string;
  delta: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: 'trust' | 'billing' | 'verification' | 'technical' | 'appeal';
  status: 'open' | 'answered' | 'resolved';
  message: string;
  reply?: string;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  listingId: string;
  listingTitle: string;
  reason: string;
  details: string;
  status: 'open' | 'dismissed' | 'actioned';
  moderatorNote?: string;
  createdAt: string;
}

export interface PlanOption {
  id: string;
  nameEn: string;
  nameAm: string;
  priceEtb: number;
  period: string;
  listingLimit: string;
  listingLimitAm?: string;
  boostCredits: number;
  features: string[];
  featuresAm?: string[];
  highlighted?: boolean;
  active?: boolean;
}

export type SocialPlatform = 'telegram' | 'facebook' | 'instagram' | 'tiktok';

export interface SocialChannelConfig {
  platform: SocialPlatform;
  label: string;
  handle: string;
  channelUrl: string;
  enabled: boolean;
}

export interface SocialPostQueueItem {
  id: string;
  listingId?: string;
  listingCode?: string;
  title: string;
  caption: string;
  imageUrl?: string;
  listingUrl: string;
  platforms: Record<SocialPlatform, 'pending' | 'posted' | 'skipped'>;
  createdAt: string;
  updatedAt: string;
}

export type BannerSlideKind = 'image' | 'youtube';

export interface BannerSlide {
  id: string;
  kind: BannerSlideKind;
  titleAm: string;
  titleEn?: string;
  subtitleAm?: string;
  subtitleEn?: string;
  mediaUrl: string;
  youtubeId?: string;
  durationSec?: number;
  active: boolean;
}

export interface BannerSettings {
  autoSlideEnabled: boolean;
  slideIntervalSec: number;
  includeLatestListings: boolean;
  latestListingsCount: number;
  slides: BannerSlide[];
}

export interface PlatformSettings {
  plansEnabled: boolean;
  socialAutoQueue: boolean;
  socialChannels: SocialChannelConfig[];
  bannerSettings?: BannerSettings;
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: {
    page?: number;
    per_page?: number;
    total?: number;
  };
  error?: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  } | null;
}

export type ProformaTargetType = 'merchant' | 'enterprise';
export type ProformaStatus = 'requested' | 'quoted' | 'accepted' | 'declined' | 'cancelled';

export interface ProformaLineItem {
  id: string;
  name: string;
  specification?: string;
  quantity: number;
  unit: string;
  unitPriceEtb?: number;
  available?: boolean;
  itemNote?: string;
}

export interface ProformaRequest {
  id: string;
  referenceCode: string;
  targetType: ProformaTargetType;
  sellerId: string;
  sellerName: string;
  requesterId?: string;
  requesterName: string;
  requesterPhone: string;
  requesterEmail?: string;
  requesterCompany?: string;
  requesterTin?: string;
  title: string;
  notes?: string;
  deliveryLocation?: string;
  neededByDate?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  includeVat?: boolean;
  discountEtb?: number;
  deliveryFeeEtb?: number;
  validUntil?: string;
  sellerTin?: string;
  sellerNote?: string;
  quoteReference?: string;
  items: ProformaLineItem[];
  subtotalEtb?: number;
  vatAmountEtb?: number;
  totalEtb?: number;
  status: ProformaStatus;
  createdAt: string;
  quotedAt?: string;
  respondedAt?: string;
  updatedAt: string;
}

export interface AppSnapshot {
  listings: ListingItem[];
  locations: LocationNode[];
  messages: ConversationMessage[];
  reviews: ReviewItem[];
  paymentProofs: PaymentProofItem[];
  verifications: VerificationRequest[];
  auditLogs: AuditLogEntry[];
  branches: BranchItem[];
  inventory: InventoryItem[];
  stockMovements: StockMovement[];
  tickets: SupportTicket[];
  reports: ReportItem[];
  savedSearches: SavedSearch[];
  notifications: NotificationItem[];
  jobApplications: JobApplicationItem[];
  notificationPrefs: NotificationPreferences;
  plans: PlanOption[];
  platformSettings: PlatformSettings;
  socialQueue: SocialPostQueueItem[];
  proformaRequests?: ProformaRequest[];
}
