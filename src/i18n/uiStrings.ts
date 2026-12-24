import type {
  LanguageCode,
  ListingStatus,
  ListingType,
  LocationNode,
  PaymentMethod,
  UserRole,
  VerificationTier,
} from '../types';

export interface UiStringPack {
  // Common & App shell
  moreFilters: string;
  subcategory: string;
  allSubcategories: string;
  condition: string;
  anyCondition: string;
  condNew: string;
  condLikeNew: string;
  condUsed: string;
  condRefurbished: string;
  minPriceEtb: string;
  maxPriceEtb: string;
  any: string;
  offlineDraftsCount: string;
  noSavedTitle: string;
  browseMarket: string;
  savedSearchesTitle: string;
  allSellers: string;
  alertsActive: string;
  runSearch: string;
  noInquiriesYet: string;
  allListingsQuery: string;
  welcomePrefix: string;
  heroImageAlt: string;

  // Toasts
  toastRemovedSaved: string;
  toastSavedList: string;
  toastUpdated: string;
  toastPublished: string;
  toastDeleted: string;
  toastRenewed: string;
  toastDraftSaved: string;
  toastDraftDeleted: string;
  toastConflict: string;
  toastSynced: string;
  toastSearchSaved: string;
  toastSearchOffline: string;
  toastReviewAdded: string;
  toastReplySaved: string;
  toastReportQueued: string;
  toastProofPrefix: string;
  toastVerificationPrefix: string;
  toastReportPrefix: string;
  toastTicketUpdated: string;
  toastLocationAdded: string;
  toastBranchCreated: string;
  toastSkuAdded: string;
  toastInventoryUpdated: string;
  toastAppPrefix: string;
  toastPrefsSaved: string;
  toastStatusPrefix: string;
  toastTicketOpened: string;
  toastSignedOut: string;
  toastOfflineAction: string;
  toastNetworkDraft: string;

  // Visual fallback labels
  visSales: string;
  visRentals: string;
  visServices: string;
  visJobs: string;
  visLogistics: string;

  // Billing periods
  periodHourly: string;
  periodDaily: string;
  periodMonthly: string;
  periodYearly: string;
  perMonth: string;

  // Status labels
  statusActive: string;
  statusDraft: string;
  statusSold: string;
  statusRented: string;
  statusClosed: string;
  statusFlagged: string;
  statusExpired: string;
  statusPending: string;
  statusApproved: string;
  statusRejected: string;
  statusOpen: string;
  statusDismissed: string;
  statusActioned: string;
  statusAnswered: string;
  statusResolved: string;
  statusSubmitted: string;
  statusShortlisted: string;

  // Verification tiers
  tierTin: string;
  tierIdentity: string;
  tierPhone: string;
  tierNone: string;

  // Roles
  roleBuyer: string;
  roleSeller: string;
  roleServiceProvider: string;
  roleEmployer: string;
  roleLogistics: string;
  roleMerchant: string;
  roleEnterprise: string;
  roleAdmin: string;

  // Payment methods
  methodTelebirr: string;
  methodCbe: string;
  methodAwash: string;
  methodOtherBank: string;

  // Employment types
  empFullTime: string;
  empPartTime: string;
  empContract: string;
  empRemote: string;

  // Listing Detail
  edit: string;
  renew60: string;
  delete: string;
  viewsLabel: string;
  inquiriesLabel: string;
  expiresLabel: string;
  trustSignalPrefix: string;
  trustSignalSuffix: string;
  ratingLabel: string;
  rating5: string;
  rating4: string;
  rating3: string;
  rating2: string;
  rating1: string;
  reviewPlaceholder: string;
  reviewMinChars: string;
  reviewPosted: string;
  noReviewsYet: string;
  sellerReplyLabel: string;
  replyPlaceholder: string;
  replyBtn: string;
  zeroCommissionDirect: string;
  responseRateLabel: string;
  memberSinceLabel: string;
  applyJobTitle: string;
  fullNamePlaceholder: string;
  phonePlaceholder: string;
  attachCvLabel: string;
  coverNotePlaceholder: string;
  submitApplication: string;
  appSubmitted: string;
  appFailed: string;
  noCvAttached: string;
  messagePlaceholder: string;
  messageRecorded: string;
  manualShareSuffix: string;
  copyLink: string;
  linkCopied: string;
  socialOauthNote: string;
  reportSubmitted: string;
  reportReasonScam: string;
  reportReasonDuplicate: string;
  reportReasonProhibited: string;
  reportReasonMisleading: string;
  reportDetailsPlaceholder: string;
  submitReport: string;
  cancel: string;
  safetyReminder: string;
  attrCondition: string;
  attrBrand: string;
  attrModel: string;
  attrWarranty: string;
  attrBillingPeriod: string;
  attrDeposit: string;
  attrBedrooms: string;
  attrAvailableFrom: string;
  attrServiceArea: string;
  attrExperience: string;
  attrYearsSuffix: string;
  attrEmployment: string;
  attrDeadline: string;
  attrOrigin: string;
  attrDestination: string;
  attrVehicle: string;
  attrPayload: string;

  // Listing Composer
  stepOfLabel: string;
  typeDescSales: string;
  typeDescRentals: string;
  typeDescServices: string;
  typeDescJobs: string;
  typeDescLogistics: string;
  titleLabel: string;
  titlePlaceholder: string;
  salaryMonthlyLabel: string;
  priceEtbLabel: string;
  locationLabel: string;
  subcategoryLabel: string;
  generalOption: string;
  brandLabel: string;
  brandPlaceholder: string;
  billingPeriodLabel: string;
  depositEtbLabel: string;
  serviceAreaLabel: string;
  serviceAreaPlaceholder: string;
  experienceYearsLabel: string;
  employmentTypeLabel: string;
  deadlineLabel: string;
  routeLabel: string;
  routePlaceholder: string;
  payloadKgLabel: string;
  descriptionLabel: string;
  descriptionPlaceholder: string;
  photosLabel: string;
  addPhoto: string;
  maxPhotosError: string;
  publishingLabel: string;
  untitledDraft: string;
  idempotencyNote: string;
  errTitleMin: string;
  errDescMin: string;
  errPriceInvalid: string;
  errLocationReq: string;

  // Plans & Billing
  plansTitle: string;
  plansSubtitle: string;
  mostPopular: string;
  freeLabel: string;
  includedByDefault: string;
  selectedBelow: string;
  selectPlan: string;
  manualProofTitle: string;
  manualProofNote: string;
  selectedPlanLabel: string;
  paymentMethodLabel: string;
  txRefLabel: string;
  txRefPlaceholder: string;
  receiptOptionalLabel: string;
  attachReceiptLabel: string;
  submittingLabel: string;
  submitProofBtn: string;
  proofSubmittedMsg: string;
  proofRefError: string;
  proofSubmitError: string;
  recentProofsTitle: string;
  duplicateFlaggedShort: string;
  planStarterName: string;
  planStarterLimit: string;
  planStarterFeatures: string[];
  planProName: string;
  planProLimit: string;
  planProFeatures: string[];
  planEntName: string;
  planEntLimit: string;
  planEntFeatures: string[];

  // Dashboard Hub
  dashTitle: string;
  dashSubtitle: string;
  signOut: string;
  signInCreateBtn: string;
  kpiActiveListings: string;
  kpiTotalViews: string;
  kpiContactLeads: string;
  kpiPendingReviews: string;
  offlineDraftsPanelTitle: string;
  offlineDraftsPanelNote: string;
  notificationsTitle: string;
  unreadLabel: string;
  markAllRead: string;
  notifConsentTitle: string;
  prefInApp: string;
  prefEmail: string;
  prefSms: string;
  prefMarketing: string;
  adminProofQueueTitle: string;
  exportMaskedCsv: string;
  jsonBackup: string;
  duplicateDetectedFull: string;
  statusPrefix: string;
  mandatoryReasonPlaceholder: string;
  approveBtn: string;
  rejectBtn: string;
  defaultApproveReason: string;
  defaultRejectReason: string;
  categoryTrendsTitle: string;
  listingsWord: string;
  leadsWord: string;
  reportsQueueTitle: string;
  flagListingBtn: string;
  dismissBtn: string;
  verificationsQueueTitle: string;
  supportQueueTitle: string;
  writeReplyPlaceholder: string;
  resolveBtn: string;
  addLocationTitle: string;
  managingLocationsNote: string;
  regionPlaceholder: string;
  cityPlaceholder: string;
  subCityPlaceholder: string;
  amharicLabelPlaceholder: string;
  addLocationBtn: string;
  auditLogTitle: string;
  enterpriseBranchesTitle: string;
  allBranches: string;
  managerPrefix: string;
  activeListingsSuffix: string;
  lowStockAlertPrefix: string;
  leftWord: string;
  thSku: string;
  thProduct: string;
  thPrice: string;
  thQty: string;
  thStockAction: string;
  lowTag: string;
  addBranchTitle: string;
  branchNamePlaceholder: string;
  locationShortPlaceholder: string;
  managerShortPlaceholder: string;
  addBranchBtn: string;
  addSkuTitle: string;
  skuCodePlaceholder: string;
  productNamePlaceholder: string;
  variantPlaceholder: string;
  qtyPlaceholder: string;
  addSkuBtn: string;
  stockHistoryTitle: string;
  jobAppsTitle: string;
  shortlistBtn: string;
  declineBtn: string;
  lifecycleTitle: string;
  totalWord: string;
  thListing: string;
  thViewsLeads: string;
  thStatus: string;
  thActions: string;
  renewBtn: string;
  otpTitle: string;
  otpNote: string;
  sendOtpBtn: string;
  verifyBtn: string;
  otpCodePlaceholder: string;
  otpVerifiedMsg: string;
  supportTicketTitle: string;
  ticketSubjectPlaceholder: string;
  ticketBodyPlaceholder: string;
  openTicketBtn: string;
  ticketSubmittedMsg: string;

  // Auth Modal
  authSignInTitle: string;
  authCreateTitle: string;
  authCreateTab: string;
  authSignInTab: string;
  authFullName: string;
  authPhone: string;
  authRole: string;
  authEmail: string;
  authPassword: string;
  authPasswordPlaceholder: string;
  authMarketingLabel: string;
  authPleaseWait: string;
  authScryptNote: string;
  authFailed: string;
  authNetworkError: string;

  // Info Modal
  docsModalTitle: string;
  policiesModalTitle: string;
  docsIntro: string;
  docsDeliverables: string;
  viewSitemap: string;
  viewRobots: string;
  policyTradeTitle: string;
  policyTradeBody: string;
  policyProhibitedTitle: string;
  policyProhibitedBody: string;
  policyPrivacyTitle: string;
  policyPrivacyBody: string;
}

export const UI_STRINGS: Record<LanguageCode, UiStringPack> = {
  am: {
    moreFilters: 'ተጨማሪ ማጣሪያ',
    subcategory: 'ንዑስ ምድብ',
    allSubcategories: 'ሁሉም ንዑስ ምድቦች',
    condition: 'ሁኔታ',
    anyCondition: 'ማንኛውም ሁኔታ',
    condNew: 'አዲስ',
    condLikeNew: 'እንደ አዲስ',
    condUsed: 'ያገለገለ',
    condRefurbished: 'የታደሰ',
    minPriceEtb: 'ዝቅተኛ ዋጋ (ብር)',
    maxPriceEtb: 'ከፍተኛ ዋጋ (ብር)',
    any: 'ማንኛውም',
    offlineDraftsCount: 'ከመስመር ውጭ ረቂቅ(ቆች)',
    noSavedTitle: 'እስካሁን የተቀመጠ ማስታወቂያ የለም።',
    browseMarket: 'ገበያውን ያስሱ',
    savedSearchesTitle: 'የተቀመጡ ፍለጋዎች እና ማሳወቂያዎች',
    allSellers: 'ሁሉም ሻጮች',
    alertsActive: 'ማሳወቂያ ነቅቷል',
    runSearch: 'ፍለጋውን አሂድ',
    noInquiriesYet: 'እስካሁን ምንም መልዕክት የለም።',
    allListingsQuery: 'ሁሉም ማስታወቂያዎች',
    welcomePrefix: 'እንኳን ደህና መጡ፣',
    heroImageAlt: 'ዘመናዊ የአዲስ አበባ ገበያ ጠረጴዛ ስልክ፣ ቡና እና ባህላዊ ልብስ ጋር',

    toastRemovedSaved: 'ከተቀመጡት ተወግዷል።',
    toastSavedList: 'ወደ ዝርዝርዎ ተቀምጧል።',
    toastUpdated: 'ተሻሽሏል',
    toastPublished: 'ታትሟል',
    toastDeleted: 'ማስታወቂያው ተሰርዟል።',
    toastRenewed: 'ማስታወቂያው ለ60 ቀናት ታድሷል።',
    toastDraftSaved: 'ረቂቁ በስልክዎ ላይ (IndexedDB) ተቀምጧል።',
    toastDraftDeleted: 'የመስመር ውጭ ረቂቅ ተሰርዟል።',
    toastConflict: 'የረቂቅ ግጭት ተገኝቷል — በዳሽቦርድ ይመልከቱ።',
    toastSynced: 'ረቂቅ(ቆች) ተመሳስለዋል።',
    toastSearchSaved: 'የፍለጋ ማሳወቂያ ተቀምጧል።',
    toastSearchOffline: 'ያለ ኢንተርኔት ፍለጋ ማስቀመጥ አይቻልም።',
    toastReviewAdded: 'ግምገማዎ ተጨምሯል።',
    toastReplySaved: 'የሻጭ መልስ ተቀምጧል።',
    toastReportQueued: 'ሪፖርትዎ ለግምገማ ተልኳል።',
    toastProofPrefix: 'የክፍያ ማስረጃ ሁኔታ፡',
    toastVerificationPrefix: 'የማረጋገጫ ሁኔታ፡',
    toastReportPrefix: 'የሪፖርት ሁኔታ፡',
    toastTicketUpdated: 'ትኬቱ ተዘምኗል።',
    toastLocationAdded: 'አዲስ ቦታ ተጨምሯል።',
    toastBranchCreated: 'ቅርንጫፍ ተፈጥሯል።',
    toastSkuAdded: 'SKU ወደ ክምችት ተጨምሯል።',
    toastInventoryUpdated: 'ክምችቱ ተዘምኗል።',
    toastAppPrefix: 'የማመልከቻ ሁኔታ፡',
    toastPrefsSaved: 'ምርጫዎችዎ ተቀምጠዋል።',
    toastStatusPrefix: 'ሁኔታው ተቀይሯል፡',
    toastTicketOpened: 'የድጋፍ ትኬት ተከፍቷል።',
    toastSignedOut: 'ከመለያዎ ወጥተዋል።',
    toastOfflineAction: 'ያለ ኢንተርኔት ይህን መፈጸም አይቻልም።',
    toastNetworkDraft: 'የኔትወርክ ችግር። በኋላ ለማመሳሰል እንደ ረቂቅ ያስቀምጡ።',

    visSales: 'የገበያ እቃዎች',
    visRentals: 'ንብረት እና ኪራይ',
    visServices: 'ሙያዊ አገልግሎት',
    visJobs: 'የስራ እድል',
    visLogistics: 'ጭነት እና መስመር',

    periodHourly: 'በሰዓት',
    periodDaily: 'በቀን',
    periodMonthly: 'በወር',
    periodYearly: 'በዓመት',
    perMonth: '/በወር',

    statusActive: 'ንቁ',
    statusDraft: 'ረቂቅ',
    statusSold: 'ተሽጧል',
    statusRented: 'ተከራይቷል',
    statusClosed: 'ተዘግቷል',
    statusFlagged: 'ምልክት የተደረገበት',
    statusExpired: 'ጊዜው አልፏል',
    statusPending: 'በመጠባበቅ ላይ',
    statusApproved: 'ጸድቋል',
    statusRejected: 'ውድቅ ተደርጓል',
    statusOpen: 'ክፍት',
    statusDismissed: 'ተዘግቷል',
    statusActioned: 'እርምጃ ተወስዷል',
    statusAnswered: 'ተመልሷል',
    statusResolved: 'ተፈቷል',
    statusSubmitted: 'ቀርቧል',
    statusShortlisted: 'ተመርጧል',

    tierTin: 'TIN እና የንግድ ፈቃድ የተረጋገጠ',
    tierIdentity: 'መታወቂያ የተረጋገጠ',
    tierPhone: 'ስልክ የተረጋገጠ',
    tierNone: 'ያልተረጋገጠ መለያ',

    roleBuyer: 'ገዥ / ፈላጊ',
    roleSeller: 'ሻጭ / አከራይ',
    roleServiceProvider: 'አገልግሎት ሰጪ',
    roleEmployer: 'ቀጣሪ',
    roleLogistics: 'የጭነት አገልግሎት',
    roleMerchant: 'ነጋዴ',
    roleEnterprise: 'ድርጅት (Enterprise)',
    roleAdmin: 'አስተዳዳሪ (Admin)',

    methodTelebirr: 'ቴሌብር (ማኑዋል ቁጥር)',
    methodCbe: 'ንግድ ባንክ (CBE) ዝውውር',
    methodAwash: 'አዋሽ ባንክ ዝውውር',
    methodOtherBank: 'ሌላ የተፈቀደ ባንክ',

    empFullTime: 'ሙሉ ጊዜ',
    empPartTime: 'ትርፍ ጊዜ',
    empContract: 'ኮንትራት',
    empRemote: 'ከርቀት (Remote)',

    edit: 'አርም',
    renew60: 'አድስ (+60 ቀን)',
    delete: 'ሰርዝ',
    viewsLabel: 'እይታዎች',
    inquiriesLabel: 'ጥያቄዎች',
    expiresLabel: 'የሚያበቃው',
    trustSignalPrefix: 'የታማኝነት ምልክት፡',
    trustSignalSuffix: 'በቀጥታ ከመክፈልዎ በፊት እቃውን ይመልከቱ እና ይጠንቀቁ።',
    ratingLabel: 'ደረጃ',
    rating5: '5 / 5 — እጅግ በጣም ጥሩ',
    rating4: '4 / 5 — ጥሩ',
    rating3: '3 / 5 — መካከለኛ',
    rating2: '2 / 5 — ዝቅተኛ',
    rating1: '1 / 5 — አይመከርም',
    reviewPlaceholder: 'ከሻጩ ጋር የነበረዎትን ቀጥተኛ ልምድ ያጋሩ...',
    reviewMinChars: 'እባክዎ ቢያንስ 4 ፊደላትን ይጻፉ።',
    reviewPosted: 'ግምገማዎ ተለጥፏል።',
    noReviewsYet: 'ለዚህ ማስታወቂያ እስካሁን ግምገማ የለም።',
    sellerReplyLabel: 'የሻጭ መልስ፡',
    replyPlaceholder: 'የሻጭ መልስ ይጻፉ...',
    replyBtn: 'መልስ',
    zeroCommissionDirect: '0% ኮሚሽን — በቀጥታ ይስማሙ',
    responseRateLabel: 'ምላሽ',
    memberSinceLabel: 'አባል ከ',
    applyJobTitle: 'ለዚህ ስራ ያመልክቱ (CV / Resume)',
    fullNamePlaceholder: 'ሙሉ ስም',
    phonePlaceholder: 'ስልክ (0911...)',
    attachCvLabel: 'የCV ፋይል ያያይዙ (PDF/DOC)',
    coverNotePlaceholder: 'አጭር የስራ ልምድ ማብራሪያ...',
    submitApplication: 'ማመልከቻ ላክ',
    appSubmitted: 'ማመልከቻዎ ወደ ቀጣሪው መልዕክት ሳጥን ተልኳል።',
    appFailed: 'ማመልከቻውን መላክ አልተቻለም።',
    noCvAttached: 'CV አልተያያዘም',
    messagePlaceholder: 'ስለ ዝግጁነት፣ የመመልከቻ ሰዓት ወይም የመጨረሻ ዋጋ ይጠይቁ...',
    messageRecorded: 'መልዕክትዎ በመልዕክቶች ሳጥንዎ ውስጥ ተቀምጧል።',
    manualShareSuffix: '(ማኑዋል ማጋሪያ)',
    copyLink: 'ሊንክ ቅዳ',
    linkCopied: 'ሊንኩ ተቀድቷል',
    socialOauthNote: 'በTelegram/Instagram/TikTok/Facebook በራስ-ሰር መለጠፍ የOAuth ቁልፎችን ይፈልጋል (ውቅር ያስፈልጋል)።',
    reportSubmitted: 'ሪፖርቱ ወደ ቁጥጥር ዝርዝር ተልኳል።',
    reportReasonScam: 'አጠራጣሪ ዋጋ ወይም ማጭበርበር',
    reportReasonDuplicate: 'የተደገመ ማስታወቂያ',
    reportReasonProhibited: 'የተከለከለ እቃ',
    reportReasonMisleading: 'አሳሳች ፎቶ ወይም መረጃ',
    reportDetailsPlaceholder: 'ለአስተዳዳሪ ተጨማሪ ዝርዝር (አማራጭ)...',
    submitReport: 'ሪፖርት ላክ',
    cancel: 'ሰርዝ',
    safetyReminder: 'የደህንነት ማሳሰቢያ፡ በሕዝብ ቦታ ይገናኙ፣ ከመክፈልዎ በፊት የባለቤትነት ሰነዶችን ያረጋግጡ፣ እቃውን ሳያዩ ቅድመ ክፍያ አይላኩ።',
    attrCondition: 'ሁኔታ',
    attrBrand: 'ብራንድ',
    attrModel: 'ሞዴል',
    attrWarranty: 'ዋስትና',
    attrBillingPeriod: 'የክፍያ ጊዜ',
    attrDeposit: 'ተቀማጭ (Deposit)',
    attrBedrooms: 'መኝታ ክፍሎች',
    attrAvailableFrom: 'የሚገኝበት ቀን',
    attrServiceArea: 'የአገልግሎት አካባቢ',
    attrExperience: 'የስራ ልምድ',
    attrYearsSuffix: 'ዓመታት',
    attrEmployment: 'የቅጥር አይነት',
    attrDeadline: 'የመጨረሻ ቀን',
    attrOrigin: 'መነሻ',
    attrDestination: 'መድረሻ',
    attrVehicle: 'ተሽከርካሪ',
    attrPayload: 'የጭነት አቅም',

    stepOfLabel: 'ደረጃ',
    typeDescSales: 'ኤሌክትሮኒክስ፣ መኪና፣ የቤት እቃ፣ አልባሳት',
    typeDescRentals: 'አፓርትመንት፣ ቢሮ፣ ሱቅ፣ መኪና',
    typeDescServices: 'ጥገና፣ ተከላ፣ ዲዛይን፣ ትምህርት',
    typeDescJobs: 'ክፍት የስራ ቦታዎች፣ ደመወዝ፣ ማመልከቻ',
    typeDescLogistics: 'የጭነት መስመሮች፣ መኪኖች፣ አቅም',
    titleLabel: 'ርዕስ',
    titlePlaceholder: 'ምሳሌ፡ iPhone 15 Pro 256GB — አዲስ የታሸገ',
    salaryMonthlyLabel: 'ደመወዝ (ብር / በወር)',
    priceEtbLabel: 'ዋጋ (ብር)',
    locationLabel: 'አካባቢ / ቦታ',
    subcategoryLabel: 'ንዑስ ምድብ',
    generalOption: 'ጠቅላላ',
    brandLabel: 'ብራንድ',
    brandPlaceholder: 'Toyota, Apple, Samsung...',
    billingPeriodLabel: 'የክፍያ ጊዜ',
    depositEtbLabel: 'ተቀማጭ ገንዘብ (ብር)',
    serviceAreaLabel: 'የአገልግሎት አካባቢ',
    serviceAreaPlaceholder: 'አዲስ አበባ፣ ሀገር አቀፍ...',
    experienceYearsLabel: 'ልምድ (በዓመት)',
    employmentTypeLabel: 'የቅጥር አይነት',
    deadlineLabel: 'የማመልከቻ የመጨረሻ ቀን',
    routeLabel: 'መነሻ → መድረሻ',
    routePlaceholder: 'አዲስ አበባ እስከ አዳማ / ሀዋሳ',
    payloadKgLabel: 'የጭነት አቅም (ኪ.ግ)',
    descriptionLabel: 'ዝርዝር መግለጫ',
    descriptionPlaceholder: 'ሁኔታውን፣ ትክክለኛ መለያ ቦታውን፣ የመመልከቻ ሰዓት እና ውሎችን ያካትቱ...',
    photosLabel: 'ፎቶዎች (በራስ-ሰር የMARAKI ማህተም የሚያርፍባቸው)',
    addPhoto: 'ፎቶ ጨምር',
    maxPhotosError: 'በአንድ ማስታወቂያ ከፍተኛው 4 ፎቶዎች ይፈቀዳሉ።',
    publishingLabel: 'በመታተም ላይ...',
    untitledDraft: 'ርዕስ የሌለው ረቂቅ',
    idempotencyNote: 'የIdempotency ቁልፍ፡',
    errTitleMin: 'ርዕሱ ቢያንስ 4 ፊደላት መሆን አለበት።',
    errDescMin: 'መግለጫው ቢያንስ 12 ፊደላት መሆን አለበት።',
    errPriceInvalid: 'ትክክለኛ ዋጋ በብር ያስገቡ።',
    errLocationReq: 'እባክዎ አካባቢ ይምረጡ።',

    plansTitle: '0% ኮሚሽን እቅዶች እና የማስታወቂያ ማበረታቻ',
    plansSubtitle: 'ማራኪ ገበያ ከገዥና ሻጭ ሽያጭ ኮሚሽን አይቆርጥም። ገቢው ከአማራጭ ምዝገባ፣ ተመራጭ ማስታወቂያ እና የድርጅት መሳሪያዎች ብቻ ነው።',
    mostPopular: 'በጣም ተወዳጅ',
    freeLabel: 'ነፃ',
    includedByDefault: 'በነባሪነት የተካተተ',
    selectedBelow: 'ከታች ተመርጧል',
    selectPlan: 'እቅድ ምረጥ',
    manualProofTitle: 'የክፍያ ማስረጃ (Manual Proof) ማቅረቢያ',
    manualProofNote: 'ክፍያ 100% በማንዋል ብቻ ነው። በቴሌብር ወይም በኢትዮጵያ ባንኮች ከከፈሉ በኋላ የዝውውር ቁጥሩን ከታች ለአስተዳዳሪ ማረጋገጫ ያስገቡ።',
    selectedPlanLabel: 'የተመረጠ እቅድ',
    paymentMethodLabel: 'የክፍያ መንገድ',
    txRefLabel: 'የግብይት ማመሳከሪያ ቁጥር (Reference)',
    txRefPlaceholder: 'ምሳሌ፡ TB-984120334 ወይም FT26352...',
    receiptOptionalLabel: 'የደረሰኝ ምስል (አማራጭ — ድግግሞሽ በSHA-256 ይፈተሻል)',
    attachReceiptLabel: 'ደረሰኝ ምስል ያያይዙ (SHA-256)',
    submittingLabel: 'በመላክ ላይ...',
    submitProofBtn: 'የክፍያ ማስረጃ ላክ',
    proofSubmittedMsg: 'የክፍያ ማስረጃው ለአስተዳዳሪ ግምገማ ቀርቧል። ከጸደቀ በኋላ አገልግሎቱ ይከፈታል።',
    proofRefError: 'እባክዎ የቴሌብር ወይም የባንክ ማመሳከሪያ ቁጥር ያስገቡ።',
    proofSubmitError: 'የክፍያ ማስረጃውን መላክ አልተቻለም።',
    recentProofsTitle: 'የቅርብ ጊዜ የክፍያ ማስረጃዎች',
    duplicateFlaggedShort: 'ምልክት የተደረገበት፡ የተደገመ ቁጥር ወይም ደረሰኝ',
    planStarterName: 'መጀመሪያ',
    planStarterLimit: '5 ንቁ ማስታወቂያዎች',
    planStarterFeatures: ['0% የግብይት ኮሚሽን', 'ቀጥታ ስልክ እና መልዕክት', 'ከመስመር ውጭ ረቂቅ ማስቀመጥ'],
    planProName: 'ፕሮ ሻጭ',
    planProLimit: '40 ንቁ ማስታወቂያዎች',
    planProFeatures: ['4 ተመራጭ ማበረታቻ ክሬዲቶች', 'የተረጋገጠ ንግድ ባጅ ግምገማ', 'በፍለጋ ውስጥ ቅድሚያ', 'የጥያቄ ምላሽ ትንታኔ'],
    planEntName: 'ድርጅት እና ነጋዴ',
    planEntLimit: 'ያልተገደበ ማስታወቂያ',
    planEntFeatures: ['የብዙ ቅርንጫፍ አስተዳደር', 'የSKU ክምችት እና ዝቅተኛ እቃ ማሳሰቢያ', 'የቡድን ሚናዎች (ባለቤት / ስራ አስኪያጅ / ሰራተኛ)', 'CSV ትንታኔ ማውረድ'],

    dashTitle: 'የስራ ቦታ እና መቆጣጠሪያ ማዕከል',
    dashSubtitle: 'ማስታወቂያዎችን፣ ማሳወቂያዎችን፣ የስራ ማመልከቻዎችን፣ የድርጅት ክምችትን እና የአስተዳዳሪ ግምገማዎችን ያስተዳድሩ።',
    signOut: 'ውጣ',
    signInCreateBtn: 'ግባ / መለያ ፍጠር',
    kpiActiveListings: 'ንቁ ማስታወቂያዎች',
    kpiTotalViews: 'ጠቅላላ እይታዎች',
    kpiContactLeads: 'የግንኙነት ጥያቄዎች',
    kpiPendingReviews: 'በመጠባበቅ ላይ ያሉ ግምገማዎች',
    offlineDraftsPanelTitle: 'ከመስመር ውጭ የተቀመጡ ረቂቆች (IndexedDB)',
    offlineDraftsPanelNote: 'እያንዳንዱ ረቂቅ የclient_uuid ቁልፍ እና ከተመለሱ በኋላ የግጭት ፍተሻ አለው።',
    notificationsTitle: 'ማሳወቂያዎች',
    unreadLabel: 'ያልተነበቡ',
    markAllRead: 'ሁሉንም የተነበቡ አድርግ',
    notifConsentTitle: 'ማሳወቂያዎች እና ፈቃድ',
    prefInApp: 'በመተግበሪያ ውስጥ የጥያቄ እና ግምገማ ማሳወቂያ',
    prefEmail: 'የኢሜል ማጠቃለያዎች',
    prefSms: 'የSMS ማሳወቂያዎች (gateway ውቅር ያስፈልጋል)',
    prefMarketing: 'የማስታወቂያ እና ቅናሽ መልዕክት ፈቃድ',
    adminProofQueueTitle: 'የክፍያ ማስረጃ ግምገማ ዝርዝር',
    exportMaskedCsv: 'የተሸፈነ CSV አውርድ',
    jsonBackup: 'JSON Backup',
    duplicateDetectedFull: 'የተደገመ ማመሳከሪያ ቁጥር ወይም የደረሰኝ ምስል ተገኝቷል',
    statusPrefix: 'ሁኔታ፡',
    mandatoryReasonPlaceholder: 'የግምገማ ምክንያት (ቢያንስ 4 ፊደላት)...',
    approveBtn: 'አጽድቅ',
    rejectBtn: 'ውድቅ አድርግ',
    defaultApproveReason: 'በባንክ መግለጫ ተረጋግጧል',
    defaultRejectReason: 'የተደገመ ወይም ልክ ያልሆነ ደረሰኝ',
    categoryTrendsTitle: 'የምድብ አዝማሚያ እና ጥያቄዎች',
    listingsWord: 'ማስታወቂያዎች',
    leadsWord: 'ጥያቄዎች',
    reportsQueueTitle: 'የሪፖርቶች ቁጥጥር ዝርዝር',
    flagListingBtn: 'ማስታወቂያውን ምልክት አድርግ',
    dismissBtn: 'ዝጋ / እለፍ',
    verificationsQueueTitle: 'የመታወቂያ እና TIN ማረጋገጫ ዝርዝር',
    supportQueueTitle: 'የድጋፍ ትኬቶች ዝርዝር',
    writeReplyPlaceholder: 'የድጋፍ መልስ ይጻፉ...',
    resolveBtn: 'ፍታ / ዝጋ',
    addLocationTitle: 'አዲስ የኢትዮጵያ አካባቢ ጨምር',
    managingLocationsNote: 'በአሁኑ ጊዜ ያሉ ንቁ አካባቢዎች፡',
    regionPlaceholder: 'ክልል (ምሳሌ፡ ኦሮሚያ)',
    cityPlaceholder: 'ከተማ (ምሳሌ፡ ቢሾፍቱ)',
    subCityPlaceholder: 'ክፍለ ከተማ / አካባቢ',
    amharicLabelPlaceholder: 'የአማርኛ ስያሜ (አማራጭ)',
    addLocationBtn: 'ቦታ ጨምር',
    auditLogTitle: 'የማይቀየር የAudit መዝገብ',
    enterpriseBranchesTitle: 'ቅርንጫፎች እና የብዙ ቅርንጫፍ ክምችት',
    allBranches: 'ሁሉም ቅርንጫፎች',
    managerPrefix: 'ስራ አስኪያጅ፡',
    activeListingsSuffix: 'ንቁ ማስታወቂያዎች',
    lowStockAlertPrefix: 'ዝቅተኛ ክምችት ማሳሰቢያ፡',
    leftWord: 'ቀርቷል',
    thSku: 'SKU',
    thProduct: 'ምርት',
    thPrice: 'ዋጋ',
    thQty: 'ብዛት',
    thStockAction: 'የክምችት እርምጃ',
    lowTag: '(ዝቅተኛ)',
    addBranchTitle: 'አዲስ ቅርንጫፍ ጨምር',
    branchNamePlaceholder: 'የቅርንጫፍ ስም (ምሳሌ፡ ፒያሳ)',
    locationShortPlaceholder: 'አካባቢ',
    managerShortPlaceholder: 'ስራ አስኪያጅ',
    addBranchBtn: 'ቅርንጫፍ ጨምር',
    addSkuTitle: 'አዲስ SKU ጨምር',
    skuCodePlaceholder: 'SKU ኮድ',
    productNamePlaceholder: 'የምርት ስም',
    variantPlaceholder: 'አይነት / ሞዴል',
    qtyPlaceholder: 'ብዛት',
    addSkuBtn: 'SKU ጨምር',
    stockHistoryTitle: 'የክምችት እንቅስቃሴ ታሪክ',
    jobAppsTitle: 'የስራ ማመልከቻዎች',
    shortlistBtn: 'ምረጥ (Shortlist)',
    declineBtn: 'ውድቅ አድርግ',
    lifecycleTitle: 'የማስታወቂያዎች ሁኔታ እና አፈጻጸም',
    totalWord: 'ጠቅላላ',
    thListing: 'ማስታወቂያ',
    thViewsLeads: 'እይታ / ጥያቄ',
    thStatus: 'ሁኔታ',
    thActions: 'እርምጃዎች',
    renewBtn: 'አድስ',
    otpTitle: 'የስልክ OTP ማረጋገጫ (Sandbox)',
    otpNote: 'LogSmsDriver ይጠቀማል (የ5 ሙከራ ገደብ)። ቀጥታ SMS የgateway ቁልፍ ይፈልጋል።',
    sendOtpBtn: 'OTP ላክ',
    verifyBtn: 'አረጋግጥ',
    otpCodePlaceholder: 'ባለ 6 አሃዝ ኮድ',
    otpVerifiedMsg: 'ስልኩ በተሳካ ሁኔታ ተረጋግጧል።',
    supportTicketTitle: 'የታማኝነት እና የደንበኛ ድጋፍ ትኬት',
    ticketSubjectPlaceholder: 'ርዕስ (ምሳሌ፡ ይግባኝ ወይም የTIN ማረጋገጫ)',
    ticketBodyPlaceholder: 'የድጋፍ ቡድናችን እንዴት ሊረዳዎ እንደሚችል ይግለጹ...',
    openTicketBtn: 'ትኬት ክፈት',
    ticketSubmittedMsg: 'ትኬቱ ተልኳል።',

    authSignInTitle: 'ወደ ማራኪ ገበያ ይግቡ',
    authCreateTitle: 'መለያዎን ይፍጠሩ',
    authCreateTab: 'መለያ ፍጠር',
    authSignInTab: 'ግባ',
    authFullName: 'ሙሉ ስም',
    authPhone: 'የኢትዮጵያ ስልክ ቁጥር',
    authRole: 'የመለያ ሚና',
    authEmail: 'ኢሜል',
    authPassword: 'የይለፍ ቃል',
    authPasswordPlaceholder: 'ቢያንስ 8 ፊደላት',
    authMarketingLabel: 'አማራጭ፡ የገበያ ምክሮችን እና የማስተዋወቂያ መረጃዎችን ልቀበል።',
    authPleaseWait: 'እባክዎ ይጠብቁ...',
    authScryptNote: 'የይለፍ ቃላት በscrypt ተመስጥረው በHTTP-only SameSite session ይጠበቃሉ።',
    authFailed: 'መግባት/መመዝገብ አልተሳካም።',
    authNetworkError: 'የኔትወርክ ችግር። ኢንተርኔት ሲኖር እንደገና ይሞክሩ።',

    docsModalTitle: 'የREST API፣ SQL ስኪማ እና SEO ሰነድ',
    policiesModalTitle: 'ደንቦች፣ ግላዊነት እና የተከለከሉ እቃዎች',
    docsIntro: 'እያንዳንዱ የAPI መስመር መደበኛ JSON መልስ ይሰጣል፤ ማስታወቂያ የሚቀይሩ መስመሮች Idempotency-Key እና HTTP 409 ግጭት ፍተሻ ይጠቀማሉ።',
    docsDeliverables: 'በማከማቻው ውስጥ የሚገኙ ሰነዶች፡ database/maraki_gebeya_schema.sql (30+ ሰንጠረዦች ያሉት ሙሉ MySQL 8+ ስኪማ) እና docs/ARCHITECTURE_AND_DEPLOYMENT.md።',
    viewSitemap: 'sitemap.xml ክፈት',
    viewRobots: 'robots.txt ክፈት',
    policyTradeTitle: '0% ኮሚሽን ቀጥተኛ ግብይት',
    policyTradeBody: 'ማራኪ ገበያ የገዥን ገንዘብ አይይዝም፣ escrow አይሰጥም፣ ኮሚሽንም አይቆርጥም። ሁልጊዜ በሕዝብ ቦታ ይገናኙ እና ከመክፈልዎ በፊት እቃውን ያረጋግጡ።',
    policyProhibitedTitle: 'የተከለከሉ እቃዎች እና ቁጥጥር',
    policyProhibitedBody: 'ሕገ-ወጥ ዕፆች፣ ፈቃድ የሌላቸው የጦር መሳሪያዎች፣ ሐሰተኛ ገንዘብ፣ የተሰረቁ እቃዎች እና የማጭበርበሪያ ሰነዶች በጥብቅ የተከለከሉ ናቸው።',
    policyPrivacyTitle: 'ግላዊነት፣ ፈቃድ እና መረጃ አያያዝ',
    policyPrivacyBody: 'ስልክ ቁጥሮች በነባሪነት የተሸፈኑ ሲሆኑ ተጠቃሚው ሲጫን ብቻ ይታያሉ። የማስታወቂያ መልዕክቶች ፈቃድ ይፈልጋሉ፤ በዳሽቦርድ በማንኛውም ጊዜ ማጥፋት ይቻላል።',
  },

  en: {
    moreFilters: 'More filters',
    subcategory: 'Subcategory',
    allSubcategories: 'All subcategories',
    condition: 'Condition',
    anyCondition: 'Any condition',
    condNew: 'New',
    condLikeNew: 'Like New',
    condUsed: 'Used',
    condRefurbished: 'Refurbished',
    minPriceEtb: 'Min Price (ETB)',
    maxPriceEtb: 'Max Price (ETB)',
    any: 'Any',
    offlineDraftsCount: 'offline draft(s)',
    noSavedTitle: 'No saved listings yet.',
    browseMarket: 'Browse marketplace',
    savedSearchesTitle: 'Saved Searches & Alerts',
    allSellers: 'All sellers',
    alertsActive: 'Alerts active',
    runSearch: 'Run search',
    noInquiriesYet: 'No inquiries yet.',
    allListingsQuery: 'All listings',
    welcomePrefix: 'Welcome,',
    heroImageAlt: 'Addis Ababa modern marketplace table with smartphone, Ethiopian coffee, and woven habesha cloth',

    toastRemovedSaved: 'Removed from saved.',
    toastSavedList: 'Saved to your list.',
    toastUpdated: 'Updated',
    toastPublished: 'Published',
    toastDeleted: 'Listing deleted.',
    toastRenewed: 'Listing renewed for 60 days.',
    toastDraftSaved: 'Draft saved locally in IndexedDB.',
    toastDraftDeleted: 'Offline draft deleted.',
    toastConflict: 'draft conflict(s) detected — review in Dashboard.',
    toastSynced: 'offline draft(s) synced.',
    toastSearchSaved: 'Search alert saved.',
    toastSearchOffline: 'Could not save search while offline.',
    toastReviewAdded: 'Review added.',
    toastReplySaved: 'Seller reply saved.',
    toastReportQueued: 'Report queued for moderation.',
    toastProofPrefix: 'Payment proof',
    toastVerificationPrefix: 'Verification',
    toastReportPrefix: 'Report',
    toastTicketUpdated: 'Ticket updated.',
    toastLocationAdded: 'Location added.',
    toastBranchCreated: 'Branch created.',
    toastSkuAdded: 'SKU added to inventory.',
    toastInventoryUpdated: 'Inventory updated.',
    toastAppPrefix: 'Application',
    toastPrefsSaved: 'Preferences saved.',
    toastStatusPrefix: 'Listing marked as',
    toastTicketOpened: 'Support ticket opened.',
    toastSignedOut: 'Signed out.',
    toastOfflineAction: 'Offline — cannot complete this action.',
    toastNetworkDraft: 'Network error. Save as an offline draft to sync later.',

    visSales: 'Marketplace Goods',
    visRentals: 'Property & Rental',
    visServices: 'Professional Service',
    visJobs: 'Career Opportunity',
    visLogistics: 'Freight & Corridor',

    periodHourly: 'hourly',
    periodDaily: 'daily',
    periodMonthly: 'monthly',
    periodYearly: 'yearly',
    perMonth: '/month',

    statusActive: 'Active',
    statusDraft: 'Draft',
    statusSold: 'Sold',
    statusRented: 'Rented',
    statusClosed: 'Closed',
    statusFlagged: 'Flagged',
    statusExpired: 'Expired',
    statusPending: 'Pending',
    statusApproved: 'Approved',
    statusRejected: 'Rejected',
    statusOpen: 'Open',
    statusDismissed: 'Dismissed',
    statusActioned: 'Actioned',
    statusAnswered: 'Answered',
    statusResolved: 'Resolved',
    statusSubmitted: 'Submitted',
    statusShortlisted: 'Shortlisted',

    tierTin: 'TIN & Business License Verified',
    tierIdentity: 'Identity Document Verified',
    tierPhone: 'Phone Verified',
    tierNone: 'Unverified Account',

    roleBuyer: 'Buyer / Seeker',
    roleSeller: 'Seller / Landlord',
    roleServiceProvider: 'Service Provider',
    roleEmployer: 'Employer',
    roleLogistics: 'Logistics Operator',
    roleMerchant: 'Merchant',
    roleEnterprise: 'Enterprise',
    roleAdmin: 'Admin',

    methodTelebirr: 'Telebirr (Manual ref)',
    methodCbe: 'CBE Bank Transfer',
    methodAwash: 'Awash Bank Transfer',
    methodOtherBank: 'Other Approved Bank',

    empFullTime: 'Full-time',
    empPartTime: 'Part-time',
    empContract: 'Contract',
    empRemote: 'Remote',

    edit: 'Edit',
    renew60: 'Renew (+60d)',
    delete: 'Delete',
    viewsLabel: 'views',
    inquiriesLabel: 'inquiries',
    expiresLabel: 'Expires',
    trustSignalPrefix: 'Automated trust review signal:',
    trustSignalSuffix: 'Exercise normal caution and inspect before paying directly.',
    ratingLabel: 'Rating',
    rating5: '5 / 5 — Excellent',
    rating4: '4 / 5 — Good',
    rating3: '3 / 5 — Fair',
    rating2: '2 / 5 — Poor',
    rating1: '1 / 5 — Avoid',
    reviewPlaceholder: 'Share your direct experience inspecting or communicating with this seller...',
    reviewMinChars: 'Please write at least 4 characters.',
    reviewPosted: 'Review posted.',
    noReviewsYet: 'No reviews yet for this listing.',
    sellerReplyLabel: 'Seller reply:',
    replyPlaceholder: 'Write seller reply...',
    replyBtn: 'Reply',
    zeroCommissionDirect: '0% commission — arrange directly',
    responseRateLabel: 'response',
    memberSinceLabel: 'Member since',
    applyJobTitle: 'Apply for this position (CV / Resume)',
    fullNamePlaceholder: 'Full name',
    phonePlaceholder: 'Phone (0911...)',
    attachCvLabel: 'Attach CV filename (PDF/DOC)',
    coverNotePlaceholder: 'Short experience summary...',
    submitApplication: 'Submit application',
    appSubmitted: 'Application submitted to employer inbox.',
    appFailed: 'Could not submit application.',
    noCvAttached: 'No CV file attached',
    messagePlaceholder: 'Ask about availability, inspection time, or final price...',
    messageRecorded: 'Message recorded in your Messages inbox.',
    manualShareSuffix: '(manual share workflow)',
    copyLink: 'Copy link',
    linkCopied: 'Link copied',
    socialOauthNote: 'Automated posting to Telegram/Instagram/TikTok/Facebook requires provider OAuth credentials (configuration required).',
    reportSubmitted: 'Report submitted to moderation queue.',
    reportReasonScam: 'Suspicious pricing or scam',
    reportReasonDuplicate: 'Duplicate listing',
    reportReasonProhibited: 'Prohibited item',
    reportReasonMisleading: 'Misleading photos or details',
    reportDetailsPlaceholder: 'Optional details for moderator...',
    submitReport: 'Submit report',
    cancel: 'Cancel',
    safetyReminder: 'Safety reminder: Meet in public places, verify ownership documents before paying, and never wire prepayments before inspecting.',
    attrCondition: 'Condition',
    attrBrand: 'Brand',
    attrModel: 'Model',
    attrWarranty: 'Warranty',
    attrBillingPeriod: 'Billing period',
    attrDeposit: 'Deposit',
    attrBedrooms: 'Bedrooms',
    attrAvailableFrom: 'Available from',
    attrServiceArea: 'Service area',
    attrExperience: 'Experience',
    attrYearsSuffix: 'years',
    attrEmployment: 'Employment',
    attrDeadline: 'Deadline',
    attrOrigin: 'Origin',
    attrDestination: 'Destination',
    attrVehicle: 'Vehicle',
    attrPayload: 'Payload',

    stepOfLabel: 'Step',
    typeDescSales: 'Electronics, vehicles, home goods, fashion',
    typeDescRentals: 'Apartments, offices, shops, cars',
    typeDescServices: 'Repairs, installation, design, tutoring',
    typeDescJobs: 'Openings, salary ranges, applications',
    typeDescLogistics: 'Freight routes, trucks, cargo capacity',
    titleLabel: 'Title',
    titlePlaceholder: 'e.g., iPhone 15 Pro 256GB — Sealed Box',
    salaryMonthlyLabel: 'Salary (ETB / month)',
    priceEtbLabel: 'Price (ETB)',
    locationLabel: 'Location',
    subcategoryLabel: 'Subcategory',
    generalOption: 'General',
    brandLabel: 'Brand',
    brandPlaceholder: 'Toyota, Apple, Samsung...',
    billingPeriodLabel: 'Billing Period',
    depositEtbLabel: 'Deposit (ETB)',
    serviceAreaLabel: 'Service Area',
    serviceAreaPlaceholder: 'Addis Ababa, nationwide...',
    experienceYearsLabel: 'Experience (years)',
    employmentTypeLabel: 'Employment Type',
    deadlineLabel: 'Application Deadline',
    routeLabel: 'Origin → Destination',
    routePlaceholder: 'Addis Ababa to Adama / Hawassa',
    payloadKgLabel: 'Payload Capacity (kg)',
    descriptionLabel: 'Description',
    descriptionPlaceholder: 'Include condition, exact location landmark, inspection availability, and terms...',
    photosLabel: 'Photos (auto-watermarked WebP copy)',
    addPhoto: 'Add photo',
    maxPhotosError: 'Maximum 4 photos allowed per listing.',
    publishingLabel: 'Publishing...',
    untitledDraft: 'Untitled draft',
    idempotencyNote: 'Idempotency key:',
    errTitleMin: 'Title must be at least 4 characters.',
    errDescMin: 'Description must be at least 12 characters.',
    errPriceInvalid: 'Enter a valid price in ETB.',
    errLocationReq: 'Select a location.',

    plansTitle: 'Zero-Commission Plans & Boost Billing',
    plansSubtitle: 'Maraki Gebeya never deducts a commission from buyer-to-seller sales. Revenue comes strictly from optional subscriptions, featured placement, and enterprise tools.',
    mostPopular: 'Most popular',
    freeLabel: 'Free',
    includedByDefault: 'Included by default',
    selectedBelow: 'Selected below',
    selectPlan: 'Select plan',
    manualProofTitle: 'Manual Payment-Proof Submission',
    manualProofNote: 'Payments are 100% manual verification only. Transfer via Telebirr or an Ethiopian bank, then submit your reference below for admin review.',
    selectedPlanLabel: 'Selected Plan',
    paymentMethodLabel: 'Method',
    txRefLabel: 'Transaction Reference Code',
    txRefPlaceholder: 'e.g., TB-984120334 or FT26352...',
    receiptOptionalLabel: 'Receipt Screenshot (optional — SHA-256 checked for duplicates)',
    attachReceiptLabel: 'Attach receipt image to compute SHA-256',
    submittingLabel: 'Submitting...',
    submitProofBtn: 'Submit payment proof',
    proofSubmittedMsg: 'Payment proof submitted for admin review. Entitlements activate only after explicit approval.',
    proofRefError: 'Enter the Telebirr or bank transaction reference code.',
    proofSubmitError: 'Could not submit payment proof.',
    recentProofsTitle: 'Recent Billing Proofs',
    duplicateFlaggedShort: 'Flagged: duplicate reference or receipt hash',
    planStarterName: 'Starter',
    planStarterLimit: '5 active listings',
    planStarterFeatures: ['0% transaction commission', 'Direct phone & message leads', 'Offline draft sync'],
    planProName: 'Pro Seller',
    planProLimit: '40 active listings',
    planProFeatures: ['4 Featured Boost credits', 'Verified business badge review', 'Priority search placement', 'Lead response analytics'],
    planEntName: 'Merchant & Enterprise',
    planEntLimit: 'Unlimited listings',
    planEntFeatures: ['Multi-branch management', 'SKU inventory & low-stock alerts', 'Team roles (Owner / Manager / Staff)', 'CSV analytics export'],

    dashTitle: 'Role Workspace & Control Center',
    dashSubtitle: 'Manage listings, notifications, job applications, enterprise stock, and admin moderation queues.',
    signOut: 'Sign out',
    signInCreateBtn: 'Sign In / Create Account',
    kpiActiveListings: 'Active Listings',
    kpiTotalViews: 'Total Views (deduplicated)',
    kpiContactLeads: 'Contact Leads',
    kpiPendingReviews: 'Pending Reviews',
    offlineDraftsPanelTitle: 'Offline Saved Drafts (IndexedDB)',
    offlineDraftsPanelNote: 'Each draft carries a client_uuid idempotency key and conflict check on reconnect.',
    notificationsTitle: 'Notifications',
    unreadLabel: 'unread',
    markAllRead: 'Mark all read',
    notifConsentTitle: 'Notification & Consent',
    prefInApp: 'In-app lead & review alerts',
    prefEmail: 'Email summaries',
    prefSms: 'SMS alerts (gateway config required)',
    prefMarketing: 'Marketing promotions consent',
    adminProofQueueTitle: 'Manual Payment-Proof Review Queue',
    exportMaskedCsv: 'Export Masked CSV',
    jsonBackup: 'JSON Backup',
    duplicateDetectedFull: 'Duplicate reference or receipt image hash detected',
    statusPrefix: 'Status:',
    mandatoryReasonPlaceholder: 'Mandatory review reason (min 4 chars)...',
    approveBtn: 'Approve',
    rejectBtn: 'Reject',
    defaultApproveReason: 'Confirmed bank statement',
    defaultRejectReason: 'Duplicate or invalid receipt',
    categoryTrendsTitle: 'Category Trends & Leads',
    listingsWord: 'listings',
    leadsWord: 'leads',
    reportsQueueTitle: 'Reports Moderation Queue',
    flagListingBtn: 'Flag Listing',
    dismissBtn: 'Dismiss',
    verificationsQueueTitle: 'Identity & TIN Verification Queue',
    supportQueueTitle: 'Support Tickets Queue',
    writeReplyPlaceholder: 'Write support reply...',
    resolveBtn: 'Resolve',
    addLocationTitle: 'Add Ethiopian Location Hierarchy',
    managingLocationsNote: 'Currently managing active locations:',
    regionPlaceholder: 'Region (e.g., Oromia)',
    cityPlaceholder: 'City (e.g., Bishoftu)',
    subCityPlaceholder: 'Sub-city / Area',
    amharicLabelPlaceholder: 'Amharic label (optional)',
    addLocationBtn: 'Add location',
    auditLogTitle: 'Immutable Audit Log',
    enterpriseBranchesTitle: 'Branches & Multi-Branch Inventory',
    allBranches: 'All branches',
    managerPrefix: 'Manager:',
    activeListingsSuffix: 'active listings',
    lowStockAlertPrefix: 'Low-stock alert:',
    leftWord: 'left',
    thSku: 'SKU',
    thProduct: 'Product',
    thPrice: 'Price',
    thQty: 'Qty',
    thStockAction: 'Stock Action',
    lowTag: '(low)',
    addBranchTitle: 'Add New Branch',
    branchNamePlaceholder: 'Branch name (e.g., Piassa Outlet)',
    locationShortPlaceholder: 'Location',
    managerShortPlaceholder: 'Manager',
    addBranchBtn: 'Add branch',
    addSkuTitle: 'Add Inventory SKU',
    skuCodePlaceholder: 'SKU Code',
    productNamePlaceholder: 'Product Name',
    variantPlaceholder: 'Variant',
    qtyPlaceholder: 'Qty',
    addSkuBtn: 'Add SKU',
    stockHistoryTitle: 'Stock Movement History',
    jobAppsTitle: 'Job Applications',
    shortlistBtn: 'Shortlist',
    declineBtn: 'Decline',
    lifecycleTitle: 'Listings Lifecycle & Metrics',
    totalWord: 'total',
    thListing: 'Listing',
    thViewsLeads: 'Views / Leads',
    thStatus: 'Status',
    thActions: 'Actions',
    renewBtn: 'Renew',
    otpTitle: 'Phone OTP Verification (Sandbox)',
    otpNote: 'Uses LogSmsDriver with hashed OTP storage and 5-attempt throttling. Live SMS requires gateway credentials.',
    sendOtpBtn: 'Send OTP',
    verifyBtn: 'Verify',
    otpCodePlaceholder: '6-digit code',
    otpVerifiedMsg: 'Phone verified successfully.',
    supportTicketTitle: 'Trust & Customer Support Ticket',
    ticketSubjectPlaceholder: 'Subject (e.g., Appeal or TIN verification)',
    ticketBodyPlaceholder: 'Describe how our support team can help...',
    openTicketBtn: 'Open ticket',
    ticketSubmittedMsg: 'Ticket submitted.',

    authSignInTitle: 'Sign in to Maraki Gebeya',
    authCreateTitle: 'Create your account',
    authCreateTab: 'Create Account',
    authSignInTab: 'Sign In',
    authFullName: 'Full Name',
    authPhone: 'Ethiopian Phone',
    authRole: 'Account Role',
    authEmail: 'Email',
    authPassword: 'Password',
    authPasswordPlaceholder: 'Minimum 8 characters',
    authMarketingLabel: 'Optional: Receive marketplace tips and promotional updates (unsubscribe anytime).',
    authPleaseWait: 'Please wait...',
    authScryptNote: 'Passwords are hashed with scrypt and stored in an HTTP-only SameSite session.',
    authFailed: 'Authentication failed.',
    authNetworkError: 'Network error. Try again when online.',

    docsModalTitle: 'REST API, SQL Schema & SEO Reference',
    policiesModalTitle: 'Policies, Privacy & Prohibited Items',
    docsIntro: 'Every API endpoint returns { success, data, meta, error }. Mutating listing endpoints enforce Idempotency-Key and HTTP 409 Conflict checks for offline edits.',
    docsDeliverables: 'Repository deliverables included: /database/maraki_gebeya_schema.sql (normalized MySQL 8+ schema with 30+ tables) and /docs/ARCHITECTURE_AND_DEPLOYMENT.md.',
    viewSitemap: 'View sitemap.xml',
    viewRobots: 'View robots.txt',
    policyTradeTitle: 'Zero-Commission Direct Trade',
    policyTradeBody: 'Maraki Gebeya does not hold buyer funds, provide escrow, or deduct transaction commissions. Always inspect goods in public places and verify ownership documents before paying.',
    policyProhibitedTitle: 'Prohibited Items & Moderation',
    policyProhibitedBody: 'Illegal substances, unlicensed firearms, counterfeit currency, stolen goods, fraudulent documents, and advance-fee scams are strictly prohibited.',
    policyPrivacyTitle: 'Privacy, Consent & Retention',
    policyPrivacyBody: 'Phone numbers are masked by default and revealed only on explicit user click. Marketing updates require opt-in consent and can be disabled anytime in Dashboard > Notification & Consent.',
  },

  om: {
    moreFilters: 'Calallii dabalataa',
    subcategory: 'Ramaddii xiqqaa',
    allSubcategories: 'Ramaddiiwwan hunda',
    condition: 'Haala',
    anyCondition: 'Haala kamiyyuu',
    condNew: 'Haaraa',
    condLikeNew: 'Akka haaraa',
    condUsed: 'Kan tajaajile',
    condRefurbished: 'Kan haaromfame',
    minPriceEtb: 'Gatii xiqqaa (ETB)',
    maxPriceEtb: 'Gatii guddaa (ETB)',
    any: 'Kamiyyuu',
    offlineDraftsCount: 'wixinee offline',
    noSavedTitle: 'Beeksisni olkaa’ame hin jiru.',
    browseMarket: 'Gabaa daawwadhu',
    savedSearchesTitle: 'Barbaacha Olkaa’ame & Beeksisa',
    allSellers: 'Gurgurtoota hunda',
    alertsActive: 'Beeksisni hojjetaa jira',
    runSearch: 'Barbaadi',
    noInquiriesYet: 'Ergaan hin jiru.',
    allListingsQuery: 'Beeksisa hunda',
    welcomePrefix: 'Baga nagaan dhufte,',
    heroImageAlt: 'Gabaa ammayyaa Finfinnee bilbila, buna Itoophiyaa fi uffata aadaa waliin',

    toastRemovedSaved: 'Olkaa’amaa keessaa haqame.',
    toastSavedList: 'Tarree keetti olkaa’ame.',
    toastUpdated: 'Haaromfameera',
    toastPublished: 'Maxxanfameera',
    toastDeleted: 'Beeksisni haqameera.',
    toastRenewed: 'Beeksisni guyyoota 60f haaromfameera.',
    toastDraftSaved: 'Wixineen IndexedDB keessatti olkaa’ameera.',
    toastDraftDeleted: 'Wixineen offline haqameera.',
    toastConflict: 'Walitti bu’iinsa wixinee argame — Daashboordii ilaali.',
    toastSynced: 'wixineen offline wal-simsiifameera.',
    toastSearchSaved: 'Beeksisni barbaachaa olkaa’ameera.',
    toastSearchOffline: 'Offline irratti barbaacha olkaa’uun hin danda’amu.',
    toastReviewAdded: 'Madaalliin dabalamera.',
    toastReplySaved: 'Deebiin gurguraa olkaa’ameera.',
    toastReportQueued: 'Gabaasni gamaaggamaaf ergameera.',
    toastProofPrefix: 'Ragaan kaffaltii:',
    toastVerificationPrefix: 'Mirkaneessi:',
    toastReportPrefix: 'Gabaasni:',
    toastTicketUpdated: 'Tikeettiin haaromfameera.',
    toastLocationAdded: 'Iddoon dabalamera.',
    toastBranchCreated: 'Dameen uumameera.',
    toastSkuAdded: 'SKU dabalamera.',
    toastInventoryUpdated: 'Kuusaan haaromfameera.',
    toastAppPrefix: 'Iyyannoon:',
    toastPrefsSaved: 'Filannoon olkaa’ameera.',
    toastStatusPrefix: 'Haalli jijjiirame:',
    toastTicketOpened: 'Tikeettiin deeggarsaa banameera.',
    toastSignedOut: 'Baateetta.',
    toastOfflineAction: 'Offline — gochi kun hin danda’amu.',
    toastNetworkDraft: 'Rakkoo neetwoorkii. Akka wixineetti olkaa’i.',

    visSales: 'Meeshaa Gabaa',
    visRentals: 'Qabeenya & Kiraa',
    visServices: 'Tajaajila Ogummaa',
    visJobs: 'Carraa Hojii',
    visLogistics: 'Fe’umsa & Daandii',

    periodHourly: 'sa’aatiitti',
    periodDaily: 'guyyaatti',
    periodMonthly: 'ji’atti',
    periodYearly: 'waggatti',
    perMonth: '/ji’atti',

    statusActive: 'Hojjetaa',
    statusDraft: 'Wixinee',
    statusSold: 'Gurgurame',
    statusRented: 'Kireeffame',
    statusClosed: 'Cufame',
    statusFlagged: 'Mallatteeffame',
    statusExpired: 'Yeroon darbe',
    statusPending: 'Eegamaa',
    statusApproved: 'Mirkanaa’e',
    statusRejected: 'Kufaa ta’e',
    statusOpen: 'Banaa',
    statusDismissed: 'Dhiifame',
    statusActioned: 'Tarkaanfiin fudhatame',
    statusAnswered: 'Deebii argate',
    statusResolved: 'Furame',
    statusSubmitted: 'Dhiyaate',
    statusShortlisted: 'Filatame',

    tierTin: 'TIN & Hayyama Daldalaa Mirkanaa’e',
    tierIdentity: 'Eenyummaan Mirkanaa’e',
    tierPhone: 'Bilbilli Mirkanaa’e',
    tierNone: 'Hin mirkanoofne',

    roleBuyer: 'Bitaa / Barbaadaa',
    roleSeller: 'Gurguraa / Kireessaa',
    roleServiceProvider: 'Tajaajila Kennaa',
    roleEmployer: 'Qacaraa',
    roleLogistics: 'Ogeessa Fe’umsaa',
    roleMerchant: 'Daldalaa',
    roleEnterprise: 'Dhaabbata',
    roleAdmin: 'Bulchaa',

    methodTelebirr: 'Telebirr (Lakkoofsa)',
    methodCbe: 'Baankii CBE',
    methodAwash: 'Baankii Awash',
    methodOtherBank: 'Baankii Biroo',

    empFullTime: 'Yeroo guutuu',
    empPartTime: 'Yeroo gabaabaa',
    empContract: 'Kontiraata',
    empRemote: 'Fagoorraa',

    edit: 'Gulaali',
    renew60: 'Haaromsi (+60g)',
    delete: 'Haqi',
    viewsLabel: 'ilaallame',
    inquiriesLabel: 'gaaffii',
    expiresLabel: 'Xumurama',
    trustSignalPrefix: 'Mallattoo amanamummaa:',
    trustSignalSuffix: 'Kaffaltii dura meeshaa ilaalaa of eeggannoo godhaa.',
    ratingLabel: 'Madaallii',
    rating5: '5 / 5 — Baay’ee gaarii',
    rating4: '4 / 5 — Gaarii',
    rating3: '3 / 5 — Giddu-galeessa',
    rating2: '2 / 5 — Gad-aanaa',
    rating1: '1 / 5 — Hin gorfamu',
    reviewPlaceholder: 'Muuxannoo gurguraa kana waliin qabdan qoodaa...',
    reviewMinChars: 'Yoo xiqqaate qubee 4 barreessaa.',
    reviewPosted: 'Madaalliin maxxanfameera.',
    noReviewsYet: 'Beeksisa kanaaf madaalliin hin jiru.',
    sellerReplyLabel: 'Deebii gurguraa:',
    replyPlaceholder: 'Deebii gurguraa barreessi...',
    replyBtn: 'Deebisi',
    zeroCommissionDirect: 'Komishinii 0% — kallattiin waliigalaa',
    responseRateLabel: 'deebii',
    memberSinceLabel: 'Miseensa erga',
    applyJobTitle: 'Hojii kanaaf iyyadhu (CV)',
    fullNamePlaceholder: 'Maqaa guutuu',
    phonePlaceholder: 'Bilbila (0911...)',
    attachCvLabel: 'Faayila CV maxxansi (PDF/DOC)',
    coverNotePlaceholder: 'Ibsa gabaabaa muuxannoo...',
    submitApplication: 'Iyyannoo ergi',
    appSubmitted: 'Iyyannoon gara qacaraatti ergameera.',
    appFailed: 'Iyyannoo erguun hin danda’amne.',
    noCvAttached: 'CV hin maxxanfamne',
    messagePlaceholder: 'Waa’ee argamuu, sa’aatii ilaaluu ykn gatii gaafadhu...',
    messageRecorded: 'Ergaan keessan sanduuqa keessatti olkaa’ameera.',
    manualShareSuffix: '(qooduu harkaa)',
    copyLink: 'Liinkii waraabi',
    linkCopied: 'Liinkiin waraabameera',
    socialOauthNote: 'Maxxansa ofumaan Telegram/Instagram/TikTok/Facebook irratti erguun hayyama OAuth barbaada.',
    reportSubmitted: 'Gabaasni ergameera.',
    reportReasonScam: 'Gatii shakkisiisaa ykn gowwoomsaa',
    reportReasonDuplicate: 'Beeksisa irra deddeebi’e',
    reportReasonProhibited: 'Meeshaa dhorkame',
    reportReasonMisleading: 'Suuraa ykn ibsa dogoggoraa',
    reportDetailsPlaceholder: 'Bal’ina dabalataa (dirqama miti)...',
    submitReport: 'Gabaasa ergi',
    cancel: 'Haqi',
    safetyReminder: 'Hubachiisa nageenyaa: Bakka uummataatti wal argaa, kaffaltii dura sanada abbummaa mirkaneessaa.',
    attrCondition: 'Haala',
    attrBrand: 'Biraandii',
    attrModel: 'Moodeela',
    attrWarranty: 'Wabiin',
    attrBillingPeriod: 'Yeroo kaffaltii',
    attrDeposit: 'Qabsiisa',
    attrBedrooms: 'Kutaa ciisichaa',
    attrAvailableFrom: 'Kan argamu',
    attrServiceArea: 'Iddoo tajaajilaa',
    attrExperience: 'Muuxannoo',
    attrYearsSuffix: 'waggaa',
    attrEmployment: 'Gosa hojii',
    attrDeadline: 'Guyyaa xumuraa',
    attrOrigin: 'Ka’umsa',
    attrDestination: 'Gahumsa',
    attrVehicle: 'Konkolaataa',
    attrPayload: 'Ba’aa',

    stepOfLabel: 'Sadarkaa',
    typeDescSales: 'Elektirooniksii, konkolaataa, meeshaa manaa',
    typeDescRentals: 'Apaartimantii, waajjira, suuqii, konkolaataa',
    typeDescServices: 'Suphaa, hidhuu, dizaayinii, barsiisuu',
    typeDescJobs: 'Hojii banaa, mindaa, iyyannoo',
    typeDescLogistics: 'Daandii fe’umsaa, konkolaataa guddaa',
    titleLabel: 'Mata duree',
    titlePlaceholder: 'Fkn: iPhone 15 Pro 256GB — Haaraa',
    salaryMonthlyLabel: 'Mindaa (ETB / ji’atti)',
    priceEtbLabel: 'Gatii (ETB)',
    locationLabel: 'Iddoo',
    subcategoryLabel: 'Ramaddii xiqqaa',
    generalOption: 'Waliigala',
    brandLabel: 'Biraandii',
    brandPlaceholder: 'Toyota, Apple, Samsung...',
    billingPeriodLabel: 'Yeroo kaffaltii',
    depositEtbLabel: 'Qabsiisa (ETB)',
    serviceAreaLabel: 'Iddoo tajaajilaa',
    serviceAreaPlaceholder: 'Finfinnee, biyyoolessa...',
    experienceYearsLabel: 'Muuxannoo (waggaa)',
    employmentTypeLabel: 'Gosa qacarrii',
    deadlineLabel: 'Guyyaa xumuraa iyyannoo',
    routeLabel: 'Ka’umsa → Gahumsa',
    routePlaceholder: 'Finfinnee gara Adaamaa / Hawaasaa',
    payloadKgLabel: 'Ulfaatina fe’umsaa (kg)',
    descriptionLabel: 'Ibsa bal’aa',
    descriptionPlaceholder: 'Haala, iddoo sirrii, sa’aatii ilaaluu fi haala waliigaltee ibsaa...',
    photosLabel: 'Suuraawwan (chaappaa MARAKI ofumaan)',
    addPhoto: 'Suuraa dabali',
    maxPhotosError: 'Suuraa 4 qofa hayyamama.',
    publishingLabel: 'Maxxanfamaa jira...',
    untitledDraft: 'Wixinee mata duree hin qabne',
    idempotencyNote: 'Furtuu Idempotency:',
    errTitleMin: 'Mata dureen yoo xiqqaate qubee 4 ta’uu qaba.',
    errDescMin: 'Ibsi yoo xiqqaate qubee 12 ta’uu qaba.',
    errPriceInvalid: 'Gatii sirrii ETB galchi.',
    errLocationReq: 'Iddoo filadhu.',

    plansTitle: 'Karoora Komishinii 0% fi Kaffaltii Boost',
    plansSubtitle: 'Maraakii Gabayaa gurgurtaa irraa komishinii hin muru. Galiin tajaajila filannoo irraa qofa argama.',
    mostPopular: 'Baay’ee filatamaa',
    freeLabel: 'Bilisaa',
    includedByDefault: 'Dursee dabalamera',
    selectedBelow: 'Gadiitti filatame',
    selectPlan: 'Karoora filadhu',
    manualProofTitle: 'Ragaa Kaffaltii Harkaan Galchuu',
    manualProofNote: 'Kaffaltiin 100% harkaan qofa mirkanaaʼa. Telebirr ykn baankii Itoophiyaatiin ergitee lakkoofsa kaffaltii gadiitti galchi.',
    selectedPlanLabel: 'Karoora Filatame',
    paymentMethodLabel: 'Mala kaffaltii',
    txRefLabel: 'Koodii Wabii Kaffaltii',
    txRefPlaceholder: 'Fkn: TB-984120334 ykn FT26352...',
    receiptOptionalLabel: 'Suuraa nagahee (dirqama miti — SHA-256 ni qorata)',
    attachReceiptLabel: 'Suuraa nagahee maxxansi (SHA-256)',
    submittingLabel: 'Ergamaa jira...',
    submitProofBtn: 'Ragaa kaffaltii ergi',
    proofSubmittedMsg: 'Ragaan ergameera. Bulchaan erga mirkaneessee booda banama.',
    proofRefError: 'Koodii wabii Telebirr ykn baankii galchi.',
    proofSubmitError: 'Ragaa erguun hin danda’amne.',
    recentProofsTitle: 'Ragaalee Kaffaltii Dhihoo',
    duplicateFlaggedShort: 'Mallatteeffame: lakkoofsi ykn nagaheen irra deddeebi’e',
    planStarterName: 'Jalqabaa',
    planStarterLimit: 'Beeksisa hojjetaa 5',
    planStarterFeatures: ['Komishinii 0%', 'Bilbila fi ergaa kallattii', 'Wixinee offline wal-simsiisuu'],
    planProName: 'Pro Gurguraa',
    planProLimit: 'Beeksisa hojjetaa 40',
    planProFeatures: ['Kireeditii Boost 4', 'Mallattoo daldalaa mirkanaa’e', 'Dursa barbaachaa', 'Xiinxala deebii'],
    planEntName: 'Dhaabbata & Daldalaa',
    planEntLimit: 'Beeksisa daangaa hin qabne',
    planEntFeatures: ['Bulchiinsa damee hedduu', 'Kuusaa SKU fi akeekkachiisa', 'Gahee garee', 'CSV baasuu'],

    dashTitle: 'Iddoo Hojii fi Wiirtuu To’annoo',
    dashSubtitle: 'Beeksisa, beeksisoota, iyyannoo hojii, kuusaa dhaabbataa fi to’annoo bulchaa hooggani.',
    signOut: 'Ba’i',
    signInCreateBtn: 'Seeni / Herrega Bani',
    kpiActiveListings: 'Beeksisa Hojjetaa',
    kpiTotalViews: 'Ilaallama Waliigalaa',
    kpiContactLeads: 'Gaaffii Quunnamsii',
    kpiPendingReviews: 'Gamaaggama Eegamaa',
    offlineDraftsPanelTitle: 'Wixineewwan Offline (IndexedDB)',
    offlineDraftsPanelNote: 'Wixineen hundi furtuu client_uuid qaba.',
    notificationsTitle: 'Beeksisoota',
    unreadLabel: 'hin dubbifamne',
    markAllRead: 'Hunda dubbifame godhi',
    notifConsentTitle: 'Beeksisa & Hayyama',
    prefInApp: 'Beeksisa gaaffii fi madaallii',
    prefEmail: 'Cuunfaa imeelii',
    prefSms: 'Beeksisa SMS',
    prefMarketing: 'Hayyama beeksisa gabaa',
    adminProofQueueTitle: 'Tarree Ragaa Kaffaltii Bulchaa',
    exportMaskedCsv: 'CSV Haguugame Baasi',
    jsonBackup: 'JSON Backup',
    duplicateDetectedFull: 'Lakkoofsa wabii ykn suuraa nagahee walfakkaatu argameera',
    statusPrefix: 'Haala:',
    mandatoryReasonPlaceholder: 'Sababa gamaaggamaa (qubee 4+)...',
    approveBtn: 'Mirkaneessi',
    rejectBtn: 'Kuffisi',
    defaultApproveReason: 'Ibsa baankiin mirkanaa’e',
    defaultRejectReason: 'Nagahee dogoggoraa ykn irra deddeebi’e',
    categoryTrendsTitle: 'Haala Ramaddii & Gaaffii',
    listingsWord: 'beeksisa',
    leadsWord: 'gaaffii',
    reportsQueueTitle: 'Tarree Gabaasaa',
    flagListingBtn: 'Mallatteessi',
    dismissBtn: 'Dhiisi',
    verificationsQueueTitle: 'Tarree Mirkaneessa Eenyummaa & TIN',
    supportQueueTitle: 'Tarree Tikeettii Deeggarsaa',
    writeReplyPlaceholder: 'Deebii deeggarsaa barreessi...',
    resolveBtn: 'Furi',
    addLocationTitle: 'Iddoo Haaraa Itoophiyaa Dabali',
    managingLocationsNote: 'Iddoowwan hojjetaa jiran:',
    regionPlaceholder: 'Naannoo (fkn: Oromiyaa)',
    cityPlaceholder: 'Magaalaa (fkn: Bishooftuu)',
    subCityPlaceholder: 'Kutaa Magaalaa',
    amharicLabelPlaceholder: 'Maqaa Amaariffaa (dirqama miti)',
    addLocationBtn: 'Iddoo dabali',
    auditLogTitle: 'Galmee Audit hin jijjiiramne',
    enterpriseBranchesTitle: 'Dameewwan & Kuusaa',
    allBranches: 'Dameewwan hunda',
    managerPrefix: 'Hogganaa:',
    activeListingsSuffix: 'beeksisa hojjetaa',
    lowStockAlertPrefix: 'Akeekkachiisa kuusaa xiqqaa:',
    leftWord: 'hafe',
    thSku: 'SKU',
    thProduct: 'Oomisha',
    thPrice: 'Gatii',
    thQty: 'Baay’ina',
    thStockAction: 'Tarkaanfii',
    lowTag: '(xiqqaa)',
    addBranchTitle: 'Damee Haaraa Dabali',
    branchNamePlaceholder: 'Maqaa damee',
    locationShortPlaceholder: 'Iddoo',
    managerShortPlaceholder: 'Hogganaa',
    addBranchBtn: 'Damee dabali',
    addSkuTitle: 'SKU Haaraa Dabali',
    skuCodePlaceholder: 'Koodii SKU',
    productNamePlaceholder: 'Maqaa oomishaa',
    variantPlaceholder: 'Gosa',
    qtyPlaceholder: 'Baay’ina',
    addSkuBtn: 'SKU dabali',
    stockHistoryTitle: 'Seenaa Sochii Kuusaa',
    jobAppsTitle: 'Iyyannoo Hojii',
    shortlistBtn: 'Filadhu',
    declineBtn: 'Kuffisi',
    lifecycleTitle: 'Marsaa Jireenyaa Beeksisa',
    totalWord: 'waliigala',
    thListing: 'Beeksisa',
    thViewsLeads: 'Ilaallama / Gaaffii',
    thStatus: 'Haala',
    thActions: 'Tarkaanfii',
    renewBtn: 'Haaromsi',
    otpTitle: 'Mirkaneessa Bilbilaa OTP (Sandbox)',
    otpNote: 'LogSmsDriver fayyadama (yaalii 5). SMS kallattiin furtuu barbaada.',
    sendOtpBtn: 'OTP ergi',
    verifyBtn: 'Mirkaneessi',
    otpCodePlaceholder: 'Koodii dijiitii 6',
    otpVerifiedMsg: 'Bilbilli milkaa’inaan mirkanaa’eera.',
    supportTicketTitle: 'Tikeettii Deeggarsaa',
    ticketSubjectPlaceholder: 'Mata duree',
    ticketBodyPlaceholder: 'Akkaataa gargaarsi barbaachisu ibsi...',
    openTicketBtn: 'Tikeettii bani',
    ticketSubmittedMsg: 'Tikeettiin ergameera.',

    authSignInTitle: 'Gara Maraakii Gabayaa seeni',
    authCreateTitle: 'Herrega kee uumi',
    authCreateTab: 'Herrega Bani',
    authSignInTab: 'Seeni',
    authFullName: 'Maqaa Guutuu',
    authPhone: 'Bilbila Itoophiyaa',
    authRole: 'Gahee Herregaa',
    authEmail: 'Imeelii',
    authPassword: 'Jecha iccitii',
    authPasswordPlaceholder: 'Yoo xiqqaate qubee 8',
    authMarketingLabel: 'Dirqama miti: Odeeffannoo fi beeksisa gabaa argadhu.',
    authPleaseWait: 'Maaloo eegi...',
    authScryptNote: 'Jechi iccitii scrypt tiin dhokfamee olkaa’ama.',
    authFailed: 'Seenuun hin milkoofne.',
    authNetworkError: 'Rakkoo neetwoorkii.',

    docsModalTitle: 'Sanada REST API, SQL & SEO',
    policiesModalTitle: 'Seera, Iccitii & Meeshaa Dhorkame',
    docsIntro: 'Endpoints hundi { success, data, meta, error } deebisu.',
    docsDeliverables: 'Faayiloota: /database/maraki_gebeya_schema.sql fi /docs/ARCHITECTURE_AND_DEPLOYMENT.md.',
    viewSitemap: 'sitemap.xml ilaali',
    viewRobots: 'robots.txt ilaali',
    policyTradeTitle: 'Daldala Kallattii Komishinii 0%',
    policyTradeBody: 'Maraakii Gabayaa maallaqa hin qabu; komishiniis hin muru.',
    policyProhibitedTitle: 'Meeshaa Dhorkame',
    policyProhibitedBody: 'Meeshaaleen seeraan alaa fi gowwoomsaan cimsanii dhorkamaniiru.',
    policyPrivacyTitle: 'Iccitii fi Hayyama',
    policyPrivacyBody: 'Lakkoofsi bilbilaa dhokfamee jira; yeroo cuqaafamu qofa mul’ata.',
  },

  ti: {
    moreFilters: 'ተወሳኺ መጽረዪ',
    subcategory: 'ንኡስ ምድብ',
    allSubcategories: 'ኩሉ ንኡስ ምድብ',
    condition: 'ኩነታት',
    anyCondition: 'ዝኾነ ኩነታት',
    condNew: 'ሓዲሽ',
    condLikeNew: 'ከም ሓዲሽ',
    condUsed: 'ዝተጠቐመ',
    condRefurbished: 'ዝተሓደሰ',
    minPriceEtb: 'ዝተሓተ ዋጋ (ብር)',
    maxPriceEtb: 'ዝለዓለ ዋጋ (ብር)',
    any: 'ዝኾነ',
    offlineDraftsCount: 'ብዘይ ኢንተርኔት ረቂቕ',
    noSavedTitle: 'ዝተዓቀበ ምልክታ የለን።',
    browseMarket: 'ዕዳጋ ርኣዩ',
    savedSearchesTitle: 'ዝተዓቀበ ድሌትን ምልክታታትን',
    allSellers: 'ኩሎም ሸየጥቲ',
    alertsActive: 'መፍለጢ ንጡፍ',
    runSearch: 'ድሌት ኣካይድ',
    noInquiriesYet: 'መልእኽቲ የለን።',
    allListingsQuery: 'ኩሉ ምልክታታት',
    welcomePrefix: 'እንቋዕ ብደሓን መጻእኩም፣',
    heroImageAlt: 'ዘመናዊ ዕዳጋ ኣዲስ ኣበባ ምስ ስልኪ፣ ቡንን ባህላዊ ክዳንን',

    toastRemovedSaved: 'ካብ ዝተዓቀቡ ተወጊዱ።',
    toastSavedList: 'ኣብ ዝርዝርካ ተዓቂቡ።',
    toastUpdated: 'ተሓዲሱ',
    toastPublished: 'ተሓቲሙ',
    toastDeleted: 'ምልክታ ተሰሪዙ።',
    toastRenewed: 'ን60 መዓልቲ ተሓዲሱ።',
    toastDraftSaved: 'ረቂቕ ኣብ IndexedDB ተዓቂቡ።',
    toastDraftDeleted: 'ረቂቕ ተሰሪዙ።',
    toastConflict: 'ግጭት ረቂቕ ተረኺቡ — ኣብ ዳሽቦርድ ርኣዩ።',
    toastSynced: 'ረቂቓት ተወሃሂዶም።',
    toastSearchSaved: 'ድሌት ተዓቂቡ።',
    toastSearchOffline: 'ብዘይ ኢንተርኔት ምዕቃብ ኣይከኣልን።',
    toastReviewAdded: 'ግምገማ ተወሲኹ።',
    toastReplySaved: 'መልሲ ሸያጢ ተዓቂቡ።',
    toastReportQueued: 'ሪፖርት ተላኢኹ።',
    toastProofPrefix: 'መረጋገጺ ክፍሊት፡',
    toastVerificationPrefix: 'ምርግጋጽ፡',
    toastReportPrefix: 'ሪፖርት፡',
    toastTicketUpdated: 'ትኬት ተሓዲሱ።',
    toastLocationAdded: 'ቦታ ተወሲኹ።',
    toastBranchCreated: 'ጨንፈር ተፈጢሩ።',
    toastSkuAdded: 'SKU ተወሲኹ።',
    toastInventoryUpdated: 'ክምችት ተሓዲሱ።',
    toastAppPrefix: 'ምልክታ ስራሕ፡',
    toastPrefsSaved: 'ምርጫታት ተዓቂቦም።',
    toastStatusPrefix: 'ኩነታት ተቐይሩ፡',
    toastTicketOpened: 'ትኬት ደገፍ ተኸፊቱ።',
    toastSignedOut: 'ወጺእኩም ኣለኹም።',
    toastOfflineAction: 'ብዘይ ኢንተርኔት ኣይከኣልን።',
    toastNetworkDraft: 'ጸገም ኔትወርክ። ከም ረቂቕ ዓቅቡ።',

    visSales: 'ኣቑሑት ዕዳጋ',
    visRentals: 'ንብረትን ክራይን',
    visServices: 'ሞያዊ ኣገልግሎት',
    visJobs: 'ዕድል ስራሕ',
    visLogistics: 'ጽዕነትን መስመርን',

    periodHourly: 'ብሰዓት',
    periodDaily: 'ብመዓልቲ',
    periodMonthly: 'ብወርሒ',
    periodYearly: 'ብዓመት',
    perMonth: '/ብወርሒ',

    statusActive: 'ንጡፍ',
    statusDraft: 'ረቂቕ',
    statusSold: 'ተሸይጡ',
    statusRented: 'ተኻርዩ',
    statusClosed: 'ተዓጽዩ',
    statusFlagged: 'ምልክት ዝተገብረ',
    statusExpired: 'ግዚኡ ሓሊፉ',
    statusPending: 'ኣብ ምጽባይ',
    statusApproved: 'ጸዲቑ',
    statusRejected: 'ተነጺጉ',
    statusOpen: 'ክፉት',
    statusDismissed: 'ተሓሊፉ',
    statusActioned: 'ስጉምቲ ተወሲዱ',
    statusAnswered: 'ተመሊሱ',
    statusResolved: 'ተፈቲሑ',
    statusSubmitted: 'ቀሪቡ',
    statusShortlisted: 'ተመሪጹ',

    tierTin: 'TIN እና ፍቓድ ንግዲ ዝተረጋገጸ',
    tierIdentity: 'መንነት ዝተረጋገጸ',
    tierPhone: 'ስልኪ ዝተረጋገጸ',
    tierNone: 'ዘይተረጋገጸ',

    roleBuyer: 'ዓዳጊ / ደላዪ',
    roleSeller: 'ሸያጢ / ኣካራዪ',
    roleServiceProvider: 'ወሃቢ ኣገልግሎት',
    roleEmployer: 'ቆጻሪ',
    roleLogistics: 'ኣገልግሎት ጽዕነት',
    roleMerchant: 'ነጋዳይ',
    roleEnterprise: 'ትካል (Enterprise)',
    roleAdmin: 'ኣመሓዳሪ (Admin)',

    methodTelebirr: 'ቴሌብር (ማኑዋል ቁጽሪ)',
    methodCbe: 'ባንኪ ንግዲ (CBE)',
    methodAwash: 'ባንኪ ኣዋሽ',
    methodOtherBank: 'ካልእ ዝተፈቐደ ባንኪ',

    empFullTime: 'ምሉእ ግዜ',
    empPartTime: 'ክፋል ግዜ',
    empContract: 'ኮንትራት',
    empRemote: 'ካብ ርሑቕ',

    edit: 'ኣርም',
    renew60: 'ሓድስ (+60መ)',
    delete: 'ሰርዝ',
    viewsLabel: 'ርእይቶታት',
    inquiriesLabel: 'ሕቶታት',
    expiresLabel: 'ዝውዳእ',
    trustSignalPrefix: 'ምልክት እምነት፡',
    trustSignalSuffix: 'ቅድሚ ምኽፋልኩም ኣቐዲምኩም ተመልከቱ።',
    ratingLabel: 'ደረጃ',
    rating5: '5 / 5 — ብጣዕሚ ጽቡቕ',
    rating4: '4 / 5 — ጽቡቕ',
    rating3: '3 / 5 — ማእከላይ',
    rating2: '2 / 5 — ትሑት',
    rating1: '1 / 5 — ኣይምከርን',
    reviewPlaceholder: 'ምስዚ ሸያጢ ዝነበረኩም ተመኩሮ ኣካፍሉ...',
    reviewMinChars: 'ብውሑዱ 4 ፊደላት ጸሓፉ።',
    reviewPosted: 'ግምገማ ተለጢፉ።',
    noReviewsYet: 'እዚ ምልክታ ግምገማ የብሉን።',
    sellerReplyLabel: 'መልሲ ሸያጢ፡',
    replyPlaceholder: 'መልሲ ሸያጢ ጸሓፉ...',
    replyBtn: 'መልስ',
    zeroCommissionDirect: '0% ኮሚሽን — ብቐጥታ ተሰማምዑ',
    responseRateLabel: 'ምላሽ',
    memberSinceLabel: 'ኣባል ካብ',
    applyJobTitle: 'ነዚ ስራሕ ኣመልክቱ (CV)',
    fullNamePlaceholder: 'ምሉእ ስም',
    phonePlaceholder: 'ስልኪ (0911...)',
    attachCvLabel: 'CV ኣታሓሕዝ (PDF/DOC)',
    coverNotePlaceholder: 'ሓጺር መግለጺ ተመኩሮ...',
    submitApplication: 'ምልክታ ስደድ',
    appSubmitted: 'ምልክታ ናብ ቆጻሪ ተላኢኹ።',
    appFailed: 'ምልክታ ምስዳድ ኣይተኻእለን።',
    noCvAttached: 'CV ኣይተታሓሓዘን',
    messagePlaceholder: 'ብዛዕባ ዋጋ ወይ ምርኣይ ሕተቱ...',
    messageRecorded: 'መልእኽቲ ኣብ ሳጹንኩም ተዓቂቡ።',
    manualShareSuffix: '(ማኑዋል ምክፋል)',
    copyLink: 'ሊንክ ቅዳሕ',
    linkCopied: 'ሊንክ ተቐዲሑ',
    socialOauthNote: 'ብኣውቶማቲክ ምልጣፍ ናይ OAuth ቁልፊ ይሓትት።',
    reportSubmitted: 'ሪፖርት ተላኢኹ።',
    reportReasonScam: 'ዘጠራጥር ዋጋ ወይ ምትላል',
    reportReasonDuplicate: 'ተደጋጋሚ ምልክታ',
    reportReasonProhibited: 'ዝተኸልከለ ኣቕሓ',
    reportReasonMisleading: 'ዘጋጊ ስእሊ ወይ ሓበሬታ',
    reportDetailsPlaceholder: 'ተወሳኺ ዝርዝር (ኣማራጺ)...',
    submitReport: 'ሪፖርት ስደድ',
    cancel: 'ሰርዝ',
    safetyReminder: 'ድሕንነት፡ ኣብ ህዝባዊ ቦታ ተራኸቡ፣ ቅድሚ ምኽፋል ሰነድ ኣረጋግጹ።',
    attrCondition: 'ኩነታት',
    attrBrand: 'ብራንድ',
    attrModel: 'ሞዴል',
    attrWarranty: 'ውሕስና',
    attrBillingPeriod: 'ግዜ ክፍሊት',
    attrDeposit: 'መትሓዚ',
    attrBedrooms: 'መደቀሲ ክፍሊ',
    attrAvailableFrom: 'ዝርከበሉ',
    attrServiceArea: 'ቦታ ኣገልግሎት',
    attrExperience: 'ተመኩሮ',
    attrYearsSuffix: 'ዓመታት',
    attrEmployment: 'ዓይነት ስራሕ',
    attrDeadline: 'መወዳእታ ዕለት',
    attrOrigin: 'መበገሲ',
    attrDestination: 'መዕረፊ',
    attrVehicle: 'መኪና',
    attrPayload: 'ዓቕሚ ጽዕነት',

    stepOfLabel: 'ደረጃ',
    typeDescSales: 'ኤሌክትሮኒክስ፣ መኪና፣ ናይ ገዛ ኣቑሑት',
    typeDescRentals: 'ኣፓርትመንት፣ ቢሮ፣ ድኳን፣ መኪና',
    typeDescServices: 'ጽገና፣ ተከላ፣ ዲዛይን፣ ትምህርቲ',
    typeDescJobs: 'ክፉት ስራሕ፣ ደመወዝ፣ ምልክታ',
    typeDescLogistics: 'መስመር ጽዕነት፣ መካይን፣ ዓቕሚ',
    titleLabel: 'ኣርእስቲ',
    titlePlaceholder: 'ምሳሌ፡ iPhone 15 Pro 256GB — ሓዲሽ',
    salaryMonthlyLabel: 'ደመወዝ (ብር / ብወርሒ)',
    priceEtbLabel: 'ዋጋ (ብር)',
    locationLabel: 'ቦታ',
    subcategoryLabel: 'ንኡስ ምድብ',
    generalOption: 'ሓፈሻዊ',
    brandLabel: 'ብራንድ',
    brandPlaceholder: 'Toyota, Apple, Samsung...',
    billingPeriodLabel: 'ግዜ ክፍሊት',
    depositEtbLabel: 'መትሓዚ (ብር)',
    serviceAreaLabel: 'ቦታ ኣገልግሎት',
    serviceAreaPlaceholder: 'ኣዲስ ኣበባ፣ ሃገር ለኸ...',
    experienceYearsLabel: 'ተመኩሮ (ዓመታት)',
    employmentTypeLabel: 'ዓይነት ቆጸራ',
    deadlineLabel: 'መወዳእታ ዕለት',
    routeLabel: 'መበገሲ → መዕረፊ',
    routePlaceholder: 'ኣዲስ ኣበባ ናብ ኣዳማ / ሃዋሳ',
    payloadKgLabel: 'ዓቕሚ ጽዕነት (ኪ.ግ)',
    descriptionLabel: 'ዝርዝር መግለጺ',
    descriptionPlaceholder: 'ኩነታት፣ ትኽክለኛ ቦታን ውዕላትን ጸሓፉ...',
    photosLabel: 'ስእልታት (ብኣውቶማቲክ MARAKI ማህተም)',
    addPhoto: 'ስእሊ ወስኽ',
    maxPhotosError: 'ክሳብ 4 ስእልታት ጥራይ ይፍቀዱ።',
    publishingLabel: 'ይሕተም ኣሎ...',
    untitledDraft: 'ኣርእስቲ ዘይብሉ ረቂቕ',
    idempotencyNote: 'ቁልፊ Idempotency፡',
    errTitleMin: 'ኣርእስቲ ብውሑዱ 4 ፊደላት ክኸውን ኣለዎ።',
    errDescMin: 'መግለጺ ብውሑዱ 12 ፊደላት ክኸውን ኣለዎ።',
    errPriceInvalid: 'ትኽክለኛ ዋጋ ብብር ኣእቱ።',
    errLocationReq: 'ቦታ ምረጽ።',

    plansTitle: '0% ኮሚሽን መደባትን ክፍሊት Boostን',
    plansSubtitle: 'ማራኪ ገበያ ካብ መሸጣ ኮሚሽን ኣይቆርጽን።',
    mostPopular: 'ዝበዝሕ ዝተመርጸ',
    freeLabel: 'ብነጻ',
    includedByDefault: 'ብቐጥታ ዝተካተተ',
    selectedBelow: 'ኣብ ታሕቲ ተመሪጹ',
    selectPlan: 'መደብ ምረጽ',
    manualProofTitle: 'መረጋገጺ ክፍሊት ብኢድ ምቕራብ',
    manualProofNote: 'ክፍሊት 100% ብኢድ ጥራይ እዩ ዝረጋገጽ። ብቴሌብር ወይ ባንክ ድሕሪ ምኽፋልኩም ቁጽሪ ምስግጋር ኣብ ታሕቲ ኣእትዉ።',
    selectedPlanLabel: 'ዝተመርጸ መደብ',
    paymentMethodLabel: 'ኣገባብ ክፍሊት',
    txRefLabel: 'ቁጽሪ መወከሲ ክፍሊት',
    txRefPlaceholder: 'ምሳሌ፡ TB-984120334...',
    receiptOptionalLabel: 'ስእሊ ደረሰኝ (ኣማራጺ — SHA-256)',
    attachReceiptLabel: 'ስእሊ ደረሰኝ ኣታሓሕዝ (SHA-256)',
    submittingLabel: 'ይለኣኽ ኣሎ...',
    submitProofBtn: 'መረጋገጺ ክፍሊት ስደድ',
    proofSubmittedMsg: 'መረጋገጺ ቀሪቡ ኣሎ። ድሕሪ ምጽዳቕ ይኽፈት።',
    proofRefError: 'ቁጽሪ መወከሲ ቴሌብር ወይ ባንኪ ኣእቱ።',
    proofSubmitError: 'መረጋገጺ ምስዳድ ኣይተኻእለን።',
    recentProofsTitle: 'ናይ ቀረባ እዋን መረጋገጺታት',
    duplicateFlaggedShort: 'ምልክት፡ ዝተደገመ ቁጽሪ ወይ ደረሰኝ',
    planStarterName: 'መጀመሪ',
    planStarterLimit: '5 ንጡፍ ምልክታታት',
    planStarterFeatures: ['0% ኮሚሽን', 'ቀጥታ ስልክን መልእኽትን', 'ምውህሃድ ረቂቕ offline'],
    planProName: 'ፕሮ ሸያጢ',
    planProLimit: '40 ንጡፍ ምልክታታት',
    planProFeatures: ['4 Boost ክሬዲት', 'ዝተረጋገጸ ባጅ ግምገማ', 'ቀዳምነት ኣብ ድሌት', 'ትንታነ ምላሽ'],
    planEntName: 'ትካልን ነጋዳይን',
    planEntLimit: 'ዘይተገደበ ምልክታ',
    planEntFeatures: ['ምሕደራ ብዙሓት ጨናፍር', 'ክምችት SKU', 'ናይ ጉጅለ ግደ', 'CSV ትንታነ'],

    dashTitle: 'መስርሕን መቆጻጸሪ ማእከልን',
    dashSubtitle: 'ምልክታታት፣ መፍለጢታት፣ ክምችትን ግምገማ ኣመሓዳርን ኣመሓድሩ።',
    signOut: 'ውጻእ',
    signInCreateBtn: 'እቶ / ኣካውንት ፍጠር',
    kpiActiveListings: 'ንጡፍ ምልክታታት',
    kpiTotalViews: 'ጠቕላላ ርእይቶታት',
    kpiContactLeads: 'ሕቶታት ርክብ',
    kpiPendingReviews: 'ዝጽበዩ ግምገማታት',
    offlineDraftsPanelTitle: 'ረቂቓት Offline (IndexedDB)',
    offlineDraftsPanelNote: 'ነፍሲ ወከፍ ረቂቕ client_uuid ቁልፊ ኣለዎ።',
    notificationsTitle: 'መፍለጢታት',
    unreadLabel: 'ዘይተነበቡ',
    markAllRead: 'ኩሉ ዝተነበበ ግበር',
    notifConsentTitle: 'መፍለጥን ፍቓድን',
    prefInApp: 'ውሽጣዊ መፍለጢ',
    prefEmail: 'ጽማቕ ኢመይል',
    prefSms: 'መፍለጢ SMS',
    prefMarketing: 'ፍቓድ መልእኽቲ ዕዳጋ',
    adminProofQueueTitle: 'ዝርዝር ግምገማ ክፍሊት',
    exportMaskedCsv: 'ዝተሸፈነ CSV ኣውርድ',
    jsonBackup: 'JSON Backup',
    duplicateDetectedFull: 'ዝተደገመ ቁጽሪ ወይ ደረሰኝ ተረኺቡ',
    statusPrefix: 'ኩነታት፡',
    mandatoryReasonPlaceholder: 'ምኽንያት ግምገማ (4+ ፊደላት)...',
    approveBtn: 'ኣጽድቕ',
    rejectBtn: 'ንጸግ',
    defaultApproveReason: 'ብባንኪ ተረጋጊጹ',
    defaultRejectReason: 'ዝተደገመ ወይ ጌጋ ደረሰኝ',
    categoryTrendsTitle: 'ዝንባለ ምድብን ሕቶታትን',
    listingsWord: 'ምልክታታት',
    leadsWord: 'ሕቶታት',
    reportsQueueTitle: 'ዝርዝር ሪፖርት',
    flagListingBtn: 'ምልክት ግበር',
    dismissBtn: 'ሕለፍ',
    verificationsQueueTitle: 'ዝርዝር ምርግጋጽ መንነትን TINን',
    supportQueueTitle: 'ዝርዝር ትኬት ደገፍ',
    writeReplyPlaceholder: 'መልሲ ደገፍ ጸሓፉ...',
    resolveBtn: 'ፍታሕ',
    addLocationTitle: 'ሓዲሽ ቦታ ኢትዮጵያ ወስኽ',
    managingLocationsNote: 'ንጡፋት ቦታታት፡',
    regionPlaceholder: 'ክልል',
    cityPlaceholder: 'ከተማ',
    subCityPlaceholder: 'ክፍለ ከተማ',
    amharicLabelPlaceholder: 'ስያሜ ኣምሓርኛ (ኣማራጺ)',
    addLocationBtn: 'ቦታ ወስኽ',
    auditLogTitle: 'መዝገብ Audit',
    enterpriseBranchesTitle: 'ጨናፍርን ክምችትን',
    allBranches: 'ኩሎም ጨናፍር',
    managerPrefix: 'ሓላፊ፡',
    activeListingsSuffix: 'ንጡፍ ምልክታታት',
    lowStockAlertPrefix: 'መጠንቀቕታ ትሑት ክምችት፡',
    leftWord: 'ተሪፉ',
    thSku: 'SKU',
    thProduct: 'ምህርቲ',
    thPrice: 'ዋጋ',
    thQty: 'ብዝሒ',
    thStockAction: 'ስጉምቲ',
    lowTag: '(ትሑት)',
    addBranchTitle: 'ሓዲሽ ጨንፈር ወስኽ',
    branchNamePlaceholder: 'ስም ጨንፈር',
    locationShortPlaceholder: 'ቦታ',
    managerShortPlaceholder: 'ሓላፊ',
    addBranchBtn: 'ጨንፈር ወስኽ',
    addSkuTitle: 'ሓዲሽ SKU ወስኽ',
    skuCodePlaceholder: 'ኮድ SKU',
    productNamePlaceholder: 'ስም ምህርቲ',
    variantPlaceholder: 'ዓይነት',
    qtyPlaceholder: 'ብዝሒ',
    addSkuBtn: 'SKU ወስኽ',
    stockHistoryTitle: 'ታሪክ ምንቅስቓስ ክምችት',
    jobAppsTitle: 'ምልክታታት ስራሕ',
    shortlistBtn: 'ምረጽ',
    declineBtn: 'ንጸግ',
    lifecycleTitle: 'ኩነታት ምልክታታት',
    totalWord: 'ጠቕላላ',
    thListing: 'ምልክታ',
    thViewsLeads: 'ርእይቶ / ሕቶ',
    thStatus: 'ኩነታት',
    thActions: 'ስጉምቲ',
    renewBtn: 'ሓድስ',
    otpTitle: 'ምርግጋጽ ስልኪ OTP (Sandbox)',
    otpNote: 'LogSmsDriver ይጥቀም። ቀጥታ SMS ቁልፊ ይሓትት።',
    sendOtpBtn: 'OTP ስደድ',
    verifyBtn: 'ኣረጋግጽ',
    otpCodePlaceholder: '6 ኣሃዝ ኮድ',
    otpVerifiedMsg: 'ስልኪ ተረጋጊጹ።',
    supportTicketTitle: 'ትኬት ደገፍ ዓሚል',
    ticketSubjectPlaceholder: 'ኣርእስቲ',
    ticketBodyPlaceholder: 'ከመይ ክንሕግዘኩም ከም ንኽእል ግለጹ...',
    openTicketBtn: 'ትኬት ክፈት',
    ticketSubmittedMsg: 'ትኬት ተላኢኹ።',

    authSignInTitle: 'ናብ ማራኪ ገበያ እቶ',
    authCreateTitle: 'ኣካውንትካ ፍጠር',
    authCreateTab: 'ኣካውንት ፍጠር',
    authSignInTab: 'እቶ',
    authFullName: 'ምሉእ ስም',
    authPhone: 'ስልኪ ኢትዮጵያ',
    authRole: 'ግደ ኣካውንት',
    authEmail: 'ኢመይል',
    authPassword: 'መሕለፊ ቃል',
    authPasswordPlaceholder: 'ብውሑዱ 8 ፊደላት',
    authMarketingLabel: 'ኣማራጺ፡ ሓበሬታ ዕዳጋ ክረክብ እደሊ።',
    authPleaseWait: 'በጃኹም ተጸበዩ...',
    authScryptNote: 'መሕለፊ ቃል ብscrypt ተሓቢኡ ይዕቀብ።',
    authFailed: 'ምእታው ኣይተሳኸዐን።',
    authNetworkError: 'ጸገም ኔትወርክ።',

    docsModalTitle: 'ሰነድ REST API፣ SQL & SEO',
    policiesModalTitle: 'ሕግታት፣ ብሕትውናን ዝተኸልከሉን',
    docsIntro: 'ኩሎም endpoints ብመልክዕ { success, data, meta, error } ይምልሱ።',
    docsDeliverables: 'ፋይላት፡ /database/maraki_gebeya_schema.sql እና /docs/ARCHITECTURE_AND_DEPLOYMENT.md።',
    viewSitemap: 'sitemap.xml ርኣዩ',
    viewRobots: 'robots.txt ርኣዩ',
    policyTradeTitle: '0% ኮሚሽን ቀጥታ ንግዲ',
    policyTradeBody: 'ማራኪ ገበያ ገንዘብ ኣይሕዝን ኮሚሽን እውን ኣይቆርጽን።',
    policyProhibitedTitle: 'ዝተኸልከሉ ኣቑሑት',
    policyProhibitedBody: 'ዘይሕጋዊ ኣቑሑትን ምትላልን ብጥብቂ ዝተኸልከሉ እዮም።',
    policyPrivacyTitle: 'ብሕትውናን ፍቓድን',
    policyPrivacyBody: 'ቁጽሪ ስልኪ ተሸፊኑ እዩ ዝጽናሕ፤ ኣብ ምጥዋቕ ጥራይ ይርአ።',
  },

  so: {
    moreFilters: 'Shaandheyn dheeraad',
    subcategory: 'Qayb-hoosaad',
    allSubcategories: 'Dhammaan qayb-hoosaadyada',
    condition: 'Xaaladda',
    anyCondition: 'Xaalad kasta',
    condNew: 'Cusub',
    condLikeNew: 'Sida cusub',
    condUsed: 'La isticmaalay',
    condRefurbished: 'La hagaajiyey',
    minPriceEtb: 'Qiime ugu hooseeya (ETB)',
    maxPriceEtb: 'Qiime ugu sareeya (ETB)',
    any: 'Mid kasta',
    offlineDraftsCount: 'qabyo offline',
    noSavedTitle: 'Weli xayeysiis lama keydin.',
    browseMarket: 'Eeg suuqa',
    savedSearchesTitle: 'Raadinta Keydsan & Digniino',
    allSellers: 'Iibiyeyaasha oo dhan',
    alertsActive: 'Digniintu way shaqaynaysaa',
    runSearch: 'Raadi',
    noInquiriesYet: 'Weli farriin ma jirto.',
    allListingsQuery: 'Dhammaan xayeysiisyada',
    welcomePrefix: 'Ku soo dhawoow,',
    heroImageAlt: 'Miis suuq casri ah oo Addis Ababa oo leh teleefoon, qaxwo Itoobiyaan ah iyo dhar dhaqameed',

    toastRemovedSaved: 'Waa laga saaray keydka.',
    toastSavedList: 'Waxaa lagu keydiyey liiskaaga.',
    toastUpdated: 'La cusboonaysiiyey',
    toastPublished: 'La daabacay',
    toastDeleted: 'Xayeysiiska waa la tirtiray.',
    toastRenewed: 'Waxaa loo cusboonaysiiyey 60 maalmood.',
    toastDraftSaved: 'Qabyada waxaa lagu keydiyey IndexedDB.',
    toastDraftDeleted: 'Qabyada offline waa la tirtiray.',
    toastConflict: 'Khilaaf qabyo ayaa la helay — ka eeg Maamulka.',
    toastSynced: 'qabyo offline ah ayaa la isku xiray.',
    toastSearchSaved: 'Raadinta waa la keydiyey.',
    toastSearchOffline: 'Offline laguma keydin karo raadin.',
    toastReviewAdded: 'Qiimeyn ayaa lagu daray.',
    toastReplySaved: 'Jawaabta iibiyaha waa la keydiyey.',
    toastReportQueued: 'Warbixinta waa la diray.',
    toastProofPrefix: 'Caddeynta lacagta:',
    toastVerificationPrefix: 'Xaqiijinta:',
    toastReportPrefix: 'Warbixinta:',
    toastTicketUpdated: 'Tigidhka waa la cusboonaysiiyey.',
    toastLocationAdded: 'Goob ayaa lagu daray.',
    toastBranchCreated: 'Laan ayaa la abuuray.',
    toastSkuAdded: 'SKU ayaa lagu daray.',
    toastInventoryUpdated: 'Kaydka waa la cusboonaysiiyey.',
    toastAppPrefix: 'Codsiga:',
    toastPrefsSaved: 'Doorashooyinka waa la keydiyey.',
    toastStatusPrefix: 'Xaaladda waxaa laga dhigay:',
    toastTicketOpened: 'Tigidh taageero ayaa la furay.',
    toastSignedOut: 'Waad ka baxday.',
    toastOfflineAction: 'Offline — ma suurtowdo.',
    toastNetworkDraft: 'Cilad shabakad. U keydi qabyo ahaan.',

    visSales: 'Alaabta Suuqa',
    visRentals: 'Hanti & Kiro',
    visServices: 'Adeeg Xirfadeed',
    visJobs: 'Fursad Shaqo',
    visLogistics: 'Xamuul & Waddo',

    periodHourly: 'saacaddii',
    periodDaily: 'maalintii',
    periodMonthly: 'bishii',
    periodYearly: 'sannadkii',
    perMonth: '/bishii',

    statusActive: 'Shaqaynaya',
    statusDraft: 'Qabyo',
    statusSold: 'La iibiyey',
    statusRented: 'La kireeyey',
    statusClosed: 'La xiray',
    statusFlagged: 'La calaamadeeyey',
    statusExpired: 'Dhacay',
    statusPending: 'Sugaya',
    statusApproved: 'La ansixiyey',
    statusRejected: 'La diiday',
    statusOpen: 'Furan',
    statusDismissed: 'La iska dhaafay',
    statusActioned: 'Tallaabo laga qaaday',
    statusAnswered: 'La jawaabay',
    statusResolved: 'La xaliyey',
    statusSubmitted: 'La gudbiyey',
    statusShortlisted: 'La xushay',

    tierTin: 'TIN & Shatiga Ganacsiga La Xaqiijiyey',
    tierIdentity: 'Aqoonsiga La Xaqiijiyey',
    tierPhone: 'Teleefoon La Xaqiijiyey',
    tierNone: 'Aan la xaqiijin',

    roleBuyer: 'Iibsade / Raadiye',
    roleSeller: 'Iibiye / Kireeye',
    roleServiceProvider: 'Adeeg Bixin',
    roleEmployer: 'Shaqo-bixiye',
    roleLogistics: 'Gaadiid & Xamuul',
    roleMerchant: 'Ganacsade',
    roleEnterprise: 'Shirkad (Enterprise)',
    roleAdmin: 'Maamule (Admin)',

    methodTelebirr: 'Telebirr (Tixraac gacan)',
    methodCbe: 'Bangiga CBE',
    methodAwash: 'Bangiga Awash',
    methodOtherBank: 'Bangi Kale',

    empFullTime: 'Waqti buuxa',
    empPartTime: 'Waqti dhiman',
    empContract: 'Qandaraas',
    empRemote: 'Fogaan (Remote)',

    edit: 'Wax ka beddel',
    renew60: 'Cusboonaysii (+60m)',
    delete: 'Tirtir',
    viewsLabel: 'daawasho',
    inquiriesLabel: 'su’aalo',
    expiresLabel: 'Dhacaya',
    trustSignalPrefix: 'Calaamad kalsooni:',
    trustSignalSuffix: 'Taxaddar muuji oo kormeer ka hor intaadan lacag bixin.',
    ratingLabel: 'Qiimeyn',
    rating5: '5 / 5 — Aad u fiican',
    rating4: '4 / 5 — Fiican',
    rating3: '3 / 5 — Dhexdhexaad',
    rating2: '2 / 5 — Liita',
    rating1: '1 / 5 — Ha qaadan',
    reviewPlaceholder: 'La wadaag khibraddaada tooska ah ee iibiyahan...',
    reviewMinChars: 'Fadlan qor ugu yaraan 4 xaraf.',
    reviewPosted: 'Qiimeynta waa la daabacay.',
    noReviewsYet: 'Weli qiimeyn malahan.',
    sellerReplyLabel: 'Jawaabta iibiyaha:',
    replyPlaceholder: 'Qor jawaabta iibiyaha...',
    replyBtn: 'Jawaab',
    zeroCommissionDirect: '0% komishan — si toos ah u heshii',
    responseRateLabel: 'jawaab',
    memberSinceLabel: 'Xubin tan iyo',
    applyJobTitle: 'Codso shaqadan (CV)',
    fullNamePlaceholder: 'Magaca buuxa',
    phonePlaceholder: 'Teleefoon (0911...)',
    attachCvLabel: 'Ku lifaaq CV (PDF/DOC)',
    coverNotePlaceholder: 'Faahfaahin kooban oo khibrad ah...',
    submitApplication: 'Dir codsiga',
    appSubmitted: 'Codsiga waa la diray.',
    appFailed: 'Codsiga lama diri karin.',
    noCvAttached: 'CV kuma lifaaqna',
    messagePlaceholder: 'Weydii helitaanka, waqtiga kormeerka ama qiimaha ugu dambeeya...',
    messageRecorded: 'Farriintaada waa la keydiyey.',
    manualShareSuffix: '(wadaagis gacan)',
    copyLink: 'Koobiyeer xiriiriyaha',
    linkCopied: 'Waa la koobiyeeyey',
    socialOauthNote: 'Daabacaadda tooska ah ee baraha bulshada waxay u baahan tahay OAuth.',
    reportSubmitted: 'Warbixinta waa la gudbiyey.',
    reportReasonScam: 'Qiime shaki leh ama khiyaano',
    reportReasonDuplicate: 'Xayeysiis soo noqnoqday',
    reportReasonProhibited: 'Alaab mamnuuc ah',
    reportReasonMisleading: 'Sawirro ama xog marin habaabin',
    reportDetailsPlaceholder: 'Faahfaahin dheeraad ah (ikhtiyaari)...',
    submitReport: 'Dir warbixin',
    cancel: 'Jooji',
    safetyReminder: 'Xasuusin ammaan: Ku kulma meel dadweyne, xaqiiji dukumentiyada ka hor lacag bixinta.',
    attrCondition: 'Xaaladda',
    attrBrand: 'Nooca/Brand',
    attrModel: 'Moodel',
    attrWarranty: 'Dammaanad',
    attrBillingPeriod: 'Mudada lacag bixinta',
    attrDeposit: 'Damaano/Deposit',
    attrBedrooms: 'Qolal jiif',
    attrAvailableFrom: 'La heli karo',
    attrServiceArea: 'Aagga adeegga',
    attrExperience: 'Khibrad',
    attrYearsSuffix: 'sano',
    attrEmployment: 'Nooca shaqada',
    attrDeadline: 'Wakhtiga kama dambaysta',
    attrOrigin: 'Meesha laga bilaabayo',
    attrDestination: 'Meesha loo socdo',
    attrVehicle: 'Gaadiid',
    attrPayload: 'Culayska xamuulka',

    stepOfLabel: 'Tallaabo',
    typeDescSales: 'Elektaroonig, baabuur, alaab guri',
    typeDescRentals: 'Guryo, xafiisyo, dukaamo, baabuur',
    typeDescServices: 'Dayactir, rakibid, naqshad, waxbarasho',
    typeDescJobs: 'Fursado, mushahar, codsiyo',
    typeDescLogistics: 'Xamuul, baabuur waawayn',
    titleLabel: 'Cinwaan',
    titlePlaceholder: 'Tusaale: iPhone 15 Pro 256GB — Cusub',
    salaryMonthlyLabel: 'Mushahar (ETB / bishii)',
    priceEtbLabel: 'Qiime (ETB)',
    locationLabel: 'Goobta',
    subcategoryLabel: 'Qayb-hoosaad',
    generalOption: 'Guud',
    brandLabel: 'Brand',
    brandPlaceholder: 'Toyota, Apple, Samsung...',
    billingPeriodLabel: 'Mudada lacag bixinta',
    depositEtbLabel: 'Deposit (ETB)',
    serviceAreaLabel: 'Aagga adeegga',
    serviceAreaPlaceholder: 'Addis Ababa, dalka oo dhan...',
    experienceYearsLabel: 'Khibrad (sano)',
    employmentTypeLabel: 'Nooca shaqada',
    deadlineLabel: 'Dhammaadka codsiga',
    routeLabel: 'Bilow → Dhammaad',
    routePlaceholder: 'Addis Ababa ilaa Adama / Hawassa',
    payloadKgLabel: 'Culayska xamuulka (kg)',
    descriptionLabel: 'Faahfaahin',
    descriptionPlaceholder: 'Ku dar xaaladda, goobta saxda ah, iyo shuruudaha...',
    photosLabel: 'Sawirro (calaamad MARAKI oo otomaatig ah)',
    addPhoto: 'Ku dar sawir',
    maxPhotosError: 'Ugu badnaan 4 sawir ayaa la oggol yahay.',
    publishingLabel: 'Waa la daabacayaa...',
    untitledDraft: 'Qabyo aan cinwaan lahayn',
    idempotencyNote: 'Furaha Idempotency:',
    errTitleMin: 'Cinwaanku waa inuu ahaadaa ugu yaraan 4 xaraf.',
    errDescMin: 'Faahfaahintu waa inay ahaataa ugu yaraan 12 xaraf.',
    errPriceInvalid: 'Geli qiime sax ah oo ETB ah.',
    errLocationReq: 'Dooro goob.',

    plansTitle: 'Qorshayaasha 0% Komishan & Lacag-bixinta Boost',
    plansSubtitle: 'Maraki Gebeya kama jarto komishan iibka u dhaxeeya iibsadaha iyo iibiyaha.',
    mostPopular: 'Ugu caansan',
    freeLabel: 'Bilaash',
    includedByDefault: 'Si toos ah ugu jira',
    selectedBelow: 'Hoos looga doortay',
    selectPlan: 'Dooro qorshe',
    manualProofTitle: 'Gudbinta Caddeynta Lacag-bixinta Gacanta',
    manualProofNote: 'Lacag-bixintu waa 100% gacan keliya. Ku dir Telebirr ama bangi Itoobiya ah kadibna hoos geli tixraaca.',
    selectedPlanLabel: 'Qorshaha La Doortay',
    paymentMethodLabel: 'Habka',
    txRefLabel: 'Koodhka Tixraaca Lacag-bixinta',
    txRefPlaceholder: 'Tusaale: TB-984120334...',
    receiptOptionalLabel: 'Sawirka rasiidhka (ikhtiyaari — SHA-256)',
    attachReceiptLabel: 'Ku lifaaq rasiidhka (SHA-256)',
    submittingLabel: 'Waa la dirayaa...',
    submitProofBtn: 'Dir caddeynta lacagta',
    proofSubmittedMsg: 'Caddeynta waa la gudbiyey. Waxay furmaysaa markii la ansixiyo.',
    proofRefError: 'Geli tixraaca Telebirr ama bangiga.',
    proofSubmitError: 'Lama diri karin caddeynta.',
    recentProofsTitle: 'Caddeymihii Ugu Dambeeyey',
    duplicateFlaggedShort: 'La calaamadeeyey: tixraac ama rasiidh soo noqday',
    planStarterName: 'Bilow',
    planStarterLimit: '5 xayeysiis oo shaqaynaya',
    planStarterFeatures: ['0% komishan', 'Teleefoon & farriin toos ah', 'Keydinta qabyada offline'],
    planProName: 'Pro Iibiye',
    planProLimit: '40 xayeysiis oo shaqaynaya',
    planProFeatures: ['4 Boost credit', 'Xaqiijin ganacsi', 'Meesha sare ee raadinta', 'Falanqaynta jawaabta'],
    planEntName: 'Shirkad & Ganacsade',
    planEntLimit: 'Xayeysiis aan xadidnayn',
    planEntFeatures: ['Maamulka laamo badan', 'Kaydka SKU & digniin', 'Doorarka kooxda', 'Dhoofinta CSV'],

    dashTitle: 'Goobta Shaqada & Xarunta Maamulka',
    dashSubtitle: 'Maamul xayeysiisyada, ogeysiisyada, codsiyada shaqada, kaydka iyo maamulka.',
    signOut: 'Ka bax',
    signInCreateBtn: 'Gal / Samee Akoon',
    kpiActiveListings: 'Xayeysiis Shaqaynaya',
    kpiTotalViews: 'Wadarta Daawashada',
    kpiContactLeads: 'Fursadaha Xiriirka',
    kpiPendingReviews: 'Dib-u-eegis Sugaya',
    offlineDraftsPanelTitle: 'Qabyooyinka Offline (IndexedDB)',
    offlineDraftsPanelNote: 'Qabyo kastaa waxay leedahay fure client_uuid.',
    notificationsTitle: 'Ogeysiisyada',
    unreadLabel: 'aan la akhrin',
    markAllRead: 'Dhammaan u calaamadee la akhriyey',
    notifConsentTitle: 'Ogeysiis & Oggolaansho',
    prefInApp: 'Ogeysiiska gudaha app-ka',
    prefEmail: 'Soo koobista iimaylka',
    prefSms: 'Ogeysiisyada SMS',
    prefMarketing: 'Oggolaanshaha suuqgeynta',
    adminProofQueueTitle: 'Safka Caddeynta Lacag-bixinta',
    exportMaskedCsv: 'Dhoofi CSV La Daboolay',
    jsonBackup: 'JSON Backup',
    duplicateDetectedFull: 'Tixraac ama sawir rasiidh oo isku mid ah ayaa la helay',
    statusPrefix: 'Xaaladda:',
    mandatoryReasonPlaceholder: 'Sababta dib-u-eegista (4+ xaraf)...',
    approveBtn: 'Ansixi',
    rejectBtn: 'Diid',
    defaultApproveReason: 'Bangiga laga xaqiijiyey',
    defaultRejectReason: 'Rasiidh khaldan ama soo noqday',
    categoryTrendsTitle: 'Isbeddelka Qaybaha & Su’aalaha',
    listingsWord: 'xayeysiis',
    leadsWord: 'xiriir',
    reportsQueueTitle: 'Safka Warbixinnada',
    flagListingBtn: 'Calaamadee',
    dismissBtn: 'Iska dhaaf',
    verificationsQueueTitle: 'Safka Xaqiijinta Aqoonsiga & TIN',
    supportQueueTitle: 'Safka Tigidhada Taageerada',
    writeReplyPlaceholder: 'Qor jawaabta taageerada...',
    resolveBtn: 'Xali',
    addLocationTitle: 'Ku dar Goob Itoobiya ah',
    managingLocationsNote: 'Goobaha firfircoon:',
    regionPlaceholder: 'Gobol (tusaale: Oromia)',
    cityPlaceholder: 'Magaalo (tusaale: Bishoftu)',
    subCityPlaceholder: 'Degmo / Aag',
    amharicLabelPlaceholder: 'Magaca Amxaariga (ikhtiyaari)',
    addLocationBtn: 'Ku dar goob',
    auditLogTitle: 'Diiwaanka Audit',
    enterpriseBranchesTitle: 'Laamaha & Kaydka',
    allBranches: 'Dhammaan laamaha',
    managerPrefix: 'Maamule:',
    activeListingsSuffix: 'xayeysiis shaqaynaya',
    lowStockAlertPrefix: 'Digniin kayd yar:',
    leftWord: 'hadhay',
    thSku: 'SKU',
    thProduct: 'Alaab',
    thPrice: 'Qiime',
    thQty: 'Tirada',
    thStockAction: 'Tallaabo',
    lowTag: '(yar)',
    addBranchTitle: 'Ku dar Laan Cusub',
    branchNamePlaceholder: 'Magaca laanta',
    locationShortPlaceholder: 'Goob',
    managerShortPlaceholder: 'Maamule',
    addBranchBtn: 'Ku dar laan',
    addSkuTitle: 'Ku dar SKU Cusub',
    skuCodePlaceholder: 'Koodhka SKU',
    productNamePlaceholder: 'Magaca alaabta',
    variantPlaceholder: 'Nooca',
    qtyPlaceholder: 'Tirada',
    addSkuBtn: 'Ku dar SKU',
    stockHistoryTitle: 'Taariikhda Dhaqdhaqaaqa Kaydka',
    jobAppsTitle: 'Codsiyada Shaqada',
    shortlistBtn: 'Xulo',
    declineBtn: 'Diid',
    lifecycleTitle: 'Xaaladda Xayeysiisyada',
    totalWord: 'wadar',
    thListing: 'Xayeysiis',
    thViewsLeads: 'Daawasho / Xiriir',
    thStatus: 'Xaalad',
    thActions: 'Tallaabo',
    renewBtn: 'Cusboonaysii',
    otpTitle: 'Xaqiijinta Teleefoonka OTP (Sandbox)',
    otpNote: 'Wuxuu isticmaalaa LogSmsDriver. SMS dhab ah wuxuu u baahan yahay furayaal.',
    sendOtpBtn: 'Dir OTP',
    verifyBtn: 'Xaqiiji',
    otpCodePlaceholder: '6 lambar',
    otpVerifiedMsg: 'Teleefoonka waa la xaqiijiyey.',
    supportTicketTitle: 'Tigidhka Taageerada',
    ticketSubjectPlaceholder: 'Mawduuc',
    ticketBodyPlaceholder: 'Sharax sida aan kuu caawin karno...',
    openTicketBtn: 'Fur tigidh',
    ticketSubmittedMsg: 'Tigidhka waa la diray.',

    authSignInTitle: 'Gal Maraki Gebeya',
    authCreateTitle: 'Samee akoonkaaga',
    authCreateTab: 'Samee Akoon',
    authSignInTab: 'Gal',
    authFullName: 'Magaca Buuxa',
    authPhone: 'Teleefoonka Itoobiya',
    authRole: 'Doorka Akoonka',
    authEmail: 'Iimayl',
    authPassword: 'Erayga sirta ah',
    authPasswordPlaceholder: 'Ugu yaraan 8 xaraf',
    authMarketingLabel: 'Ikhtiyaari: Hel talooyin & ogeysiisyo suuqa ah.',
    authPleaseWait: 'Fadlan sug...',
    authScryptNote: 'Erayada sirta ah waxaa lagu qariyaa scrypt.',
    authFailed: 'Gelitaanku ma guulaysan.',
    authNetworkError: 'Cilad shabakad.',

    docsModalTitle: 'Tixraaca REST API, SQL & SEO',
    policiesModalTitle: 'Siyaasadaha, Qarsoodiga & Alaabta Mamnuuca ah',
    docsIntro: 'Dhammaan endpoints waxay soo celiyaan { success, data, meta, error }.',
    docsDeliverables: 'Faylasha: /database/maraki_gebeya_schema.sql iyo /docs/ARCHITECTURE_AND_DEPLOYMENT.md.',
    viewSitemap: 'Eeg sitemap.xml',
    viewRobots: 'Eeg robots.txt',
    policyTradeTitle: 'Ganacsi Toos ah oo 0% Komishan ah',
    policyTradeBody: 'Maraki Gebeya ma hayso lacagta, kamana jarto wax komishan ah.',
    policyProhibitedTitle: 'Alaabta Mamnuuca ah',
    policyProhibitedBody: 'Alaabta sharci-darrada ah iyo khiyaanada si adag ayaa loo mamnuucay.',
    policyPrivacyTitle: 'Qarsoodiga & Oggolaanshaha',
    policyPrivacyBody: 'Lambarrada teleefoonka waa la daboolaa; waxay muuqdaan markii la riixo.',
  },
};

export function localizeLocation(
  locations: LocationNode[],
  locationId: string,
  fallbackLabel: string,
  lang: LanguageCode
): string {
  const node = locations.find((l) => l.id === locationId);
  if (!node) return fallbackLabel;
  return lang === 'am' || lang === 'ti' ? node.labelAm : node.labelEn;
}

export function localizeListingType(type: ListingType | 'all', lang: LanguageCode): string {
  const map: Record<LanguageCode, Record<ListingType | 'all', string>> = {
    am: { all: 'ሁሉም', sales: 'ሽያጭ', rentals: 'ኪራይ', services: 'አገልግሎቶች', jobs: 'ስራዎች', logistics: 'ጭነት እና ትራንስፖርት', books: 'መፅሃፍት' },
    en: { all: 'All', sales: 'Sales', rentals: 'Rentals', services: 'Services', jobs: 'Jobs', logistics: 'Freight & Logistics', books: 'Books' },
    om: { all: 'Hunda', sales: 'Gurgurtaa', rentals: 'Kiraa', services: 'Tajaajila', jobs: 'Hojii', logistics: 'Fe’umsa fi Loojistikii', books: 'Kitaabota' },
    ti: { all: 'ኩሉ', sales: 'መሸጣ', rentals: 'ክራይ', services: 'ኣገልግሎታት', jobs: 'ስራሕ', logistics: 'ጽዕነትን ትራንስፖርትን', books: 'መፃሕፍቲ' },
    so: { all: 'Dhammaan', sales: 'Iib', rentals: 'Kiro', services: 'Adeegyo', jobs: 'Shaqooyin', logistics: 'Xamuul & Gaadiid', books: 'Buugaagta' },
  };
  return map[lang][type] ?? type;
}

export function localizeStatus(status: string, ui: UiStringPack): string {
  const map: Record<string, string> = {
    active: ui.statusActive,
    draft: ui.statusDraft,
    sold: ui.statusSold,
    rented: ui.statusRented,
    closed: ui.statusClosed,
    flagged: ui.statusFlagged,
    expired: ui.statusExpired,
    pending: ui.statusPending,
    approved: ui.statusApproved,
    rejected: ui.statusRejected,
    open: ui.statusOpen,
    dismissed: ui.statusDismissed,
    actioned: ui.statusActioned,
    answered: ui.statusAnswered,
    resolved: ui.statusResolved,
    submitted: ui.statusSubmitted,
    shortlisted: ui.statusShortlisted,
    refunded: ui.statusRejected === 'ተቀባይነት አላገኘም' ? 'ተመላሽ ተደርጓል' : 'Refunded',
  };
  return map[status as ListingStatus | string] ?? status;
}

export function localizeBillingPeriod(period: string | undefined, ui: UiStringPack): string {
  if (!period) return '';
  const map: Record<string, string> = {
    hourly: ui.periodHourly,
    daily: ui.periodDaily,
    monthly: ui.periodMonthly,
    yearly: ui.periodYearly,
  };
  return map[period] ?? period;
}

export function localizeCondition(cond: string | undefined, ui: UiStringPack): string {
  if (!cond) return '';
  const map: Record<string, string> = {
    new: ui.condNew,
    like_new: ui.condLikeNew,
    used: ui.condUsed,
    refurbished: ui.condRefurbished,
  };
  return map[cond] ?? cond;
}

export function localizeEmploymentType(emp: string | undefined, ui: UiStringPack): string {
  if (!emp) return '';
  const map: Record<string, string> = {
    full_time: ui.empFullTime,
    part_time: ui.empPartTime,
    contract: ui.empContract,
    remote: ui.empRemote,
  };
  return map[emp] ?? emp;
}

export function localizeTier(tier: VerificationTier, ui: UiStringPack): string {
  if (tier === 'business_tin') return ui.tierTin;
  if (tier === 'identity') return ui.tierIdentity;
  if (tier === 'phone') return ui.tierPhone;
  return ui.tierNone;
}

export function localizeRole(role: UserRole, ui: UiStringPack): string {
  const isAm = ui.roleAdmin.includes('አስተዳዳሪ');
  const map: Record<UserRole, string> = {
    super_admin: isAm ? 'ዋና አስተዳዳሪ (Super Admin)' : 'Super Admin',
    admin: ui.roleAdmin,
    moderator: isAm ? 'ሞደሬተር (Moderator)' : 'Moderator',
    buyer: ui.roleBuyer,
    seller: ui.roleSeller,
    property_owner: isAm ? 'የንብረት ባለቤት' : 'Property Owner',
    service_provider: ui.roleServiceProvider,
    employer: ui.roleEmployer,
    bookseller: isAm ? 'መፅሃፍ ሻጭ' : 'Bookseller',
    logistics_operator: ui.roleLogistics,
    merchant: ui.roleMerchant,
    enterprise: ui.roleEnterprise,
  };
  return map[role] ?? role;
}

export function localizePaymentMethod(method: PaymentMethod, ui: UiStringPack): string {
  const isAm = ui.methodTelebirr.includes('ቴሌብር');
  const map: Record<PaymentMethod, string> = {
    telebirr: ui.methodTelebirr,
    cbe: ui.methodCbe,
    awash: ui.methodAwash,
    dashen: isAm ? 'ዳሽን ባንክ (Amole)' : 'Dashen Bank (Amole)',
    abyssinia: isAm ? 'አቢሲኒያ ባንክ (Apollo)' : 'Bank of Abyssinia (Apollo)',
    oromia: isAm ? 'ኦሮሚያ ባንክ' : 'Bank of Oromia',
    bank_transfer: ui.methodOtherBank,
  };
  return map[method] ?? method;
}

export function localizePlanName(planName: string, ui: UiStringPack): string {
  const key = planName.trim().toLowerCase();
  if (key.includes('starter')) return ui.planStarterName;
  if (key.includes('pro')) return ui.planProName;
  if (key.includes('merchant') && !key.includes('enterprise')) return ui.roleMerchant;
  if (key.includes('enterprise')) return ui.planEntName;
  return planName;
}
