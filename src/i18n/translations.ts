import type { LanguageCode } from '../types';

export interface TranslationPack {
  brand: string;
  tagline: string;
  navExplore: string;
  navSaved: string;
  navMessages: string;
  navDashboard: string;
  navPlans: string;
  postListing: string;
  searchPlaceholder: string;
  allCategories: string;
  sales: string;
  rentals: string;
  services: string;
  jobs: string;
  logistics: string;
  allLocations: string;
  verifiedOnly: string;
  sortNewest: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortMostViewed: string;
  heroTitle: string;
  heroSubtitle: string;
  zeroCommissionNote: string;
  featuredLabel: string;
  verifiedSeller: string;
  negotiable: string;
  revealPhone: string;
  sendMessage: string;
  saveItem: string;
  savedItem: string;
  saveSearch: string;
  shareListing: string;
  reportListing: string;
  offlineBanner: string;
  onlineStatus: string;
  simulateOffline: string;
  goOnline: string;
  draftsTitle: string;
  syncNow: string;
  noResultsTitle: string;
  noResultsDesc: string;
  resetFilters: string;
  backToMarket: string;
  step1Title: string;
  step2Title: string;
  step3Title: string;
  nextStep: string;
  prevStep: string;
  publishNow: string;
  saveDraftOffline: string;
  relatedListings: string;
  reviewsTitle: string;
  submitReview: string;
  resultsCount: string;
  loadMore: string;
  footerDisclaimer: string;
  architectureDocs: string;
  policies: string;
  support: string;
}

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  am: 'አማ',
  en: 'EN',
  om: 'OM',
  ti: 'ትግ',
  so: 'SO',
};

export const LANGUAGE_FULL_NAMES: Record<LanguageCode, string> = {
  am: 'አማርኛ',
  en: 'English',
  om: 'Afaan Oromo',
  ti: 'ትግርኛ',
  so: 'Soomaali',
};

export const TRANSLATIONS: Record<LanguageCode, TranslationPack> = {
  am: {
    brand: 'ማራኪ ገበያ',
    tagline: 'ይግዙ • ይሽጡ • ይከራዩ • ያግኙ',
    navExplore: 'ገበያ',
    navSaved: 'የተቀመጡ',
    navMessages: 'መልዕክቶች',
    navDashboard: 'ዳሽቦርድ',
    navPlans: 'እቅዶች',
    postListing: 'ማስታወቂያ ይልጠፉ',
    searchPlaceholder: 'ስልክ፣ መኪና፣ ቤት፣ ስራ ወይም አገልግሎት ይፈልጉ...',
    allCategories: 'ሁሉም',
    sales: 'ሽያጭ',
    rentals: 'ኪራይ',
    services: 'አገልግሎቶች',
    jobs: 'ስራዎች',
    logistics: 'ጭነት እና ትራንስፖርት',
    allLocations: 'ሁሉም አካባቢዎች',
    verifiedOnly: 'የተረጋገጡ ብቻ',
    sortNewest: 'አዲስ',
    sortPriceAsc: 'ዋጋ፡ ዝቅተኛ',
    sortPriceDesc: 'ዋጋ፡ ከፍተኛ',
    sortMostViewed: 'ብዙ የታዩ',
    heroTitle: 'የኢትዮጵያ ታማኝ የመገበያያ መድረክ',
    heroSubtitle: 'ያለ ምንም ኮሚሽን በቀጥታ ከተረጋገጡ ሻጮች፣ አከራዮች፣ ባለሙያዎች እና የጭነት አገልግሎት ሰጪዎች ጋር ይገናኙ።',
    zeroCommissionNote: '0% የሽያጭ ኮሚሽን — ክፍያ በቀጥታ በገዥ እና ሻጭ መካከል',
    featuredLabel: 'ተመራጭ',
    verifiedSeller: 'የተረጋገጠ',
    negotiable: 'ድርድር አለው',
    revealPhone: 'ስልክ ቁጥር አሳይ',
    sendMessage: 'መልዕክት ላክ',
    saveItem: 'አስቀምጥ',
    savedItem: 'ተቀምጧል',
    saveSearch: 'ፍለጋውን አስቀምጥ',
    shareListing: 'አጋራ',
    reportListing: 'ሪፖርት አድርግ',
    offlineBanner: 'ኢንተርኔት የለም — ረቂቅ ማስታወቂያዎ በስልክዎ ላይ ተቀምጧል።',
    onlineStatus: 'መስመር ላይ',
    simulateOffline: 'ያለ ኢንተርኔት ሞክር',
    goOnline: 'ወደ መስመር ተመለስ',
    draftsTitle: 'ከመስመር ውጭ የተቀመጡ ረቂቆች',
    syncNow: 'አሁን አስምር',
    noResultsTitle: 'ምንም ውጤት አልተገኘም',
    noResultsDesc: 'ሌላ ቃል ይሞክሩ ወይም ማጣሪያዎችን ያፅዱ።',
    resetFilters: 'ማጣሪያዎችን አፅዳ',
    backToMarket: 'ወደ ገበያ ተመለስ',
    step1Title: 'ምድብ እና አይነት ይምረጡ',
    step2Title: 'ዝርዝር መረጃ እና ዋጋ',
    step3Title: 'ቅድመ እይታ እና ማተም',
    nextStep: 'ቀጥል',
    prevStep: 'ተመለስ',
    publishNow: 'አሁን አትም',
    saveDraftOffline: 'እንደ ረቂቅ አስቀምጥ',
    relatedListings: 'ተዛማጅ ማስታወቂያዎች',
    reviewsTitle: 'ግምገማዎች እና አስተያየቶች',
    submitReview: 'ግምገማ ላክ',
    resultsCount: 'ውጤቶች',
    loadMore: 'ተጨማሪ አሳይ',
    footerDisclaimer: 'ማራኪ ገበያ በገዥ እና ሻጭ መካከል የሚደረግን ክፍያ አያስተናግድም። 0% የግብይት ኮሚሽን።',
    architectureDocs: 'API እና ሰነድ',
    policies: 'ደንቦች እና ግላዊነት',
    support: 'ድጋፍ',
  },
  en: {
    brand: 'Maraki Gebeya',
    tagline: 'Buy • Sell • Rent • Discover',
    navExplore: 'Explore',
    navSaved: 'Saved',
    navMessages: 'Messages',
    navDashboard: 'Dashboard',
    navPlans: 'Plans',
    postListing: 'Post Listing',
    searchPlaceholder: 'Search phones, cars, apartments, jobs, freight...',
    allCategories: 'All',
    sales: 'Sales',
    rentals: 'Rentals',
    services: 'Services',
    jobs: 'Jobs',
    logistics: 'Freight & Logistics',
    allLocations: 'All locations',
    verifiedOnly: 'Verified only',
    sortNewest: 'Newest',
    sortPriceAsc: 'Price: Low to High',
    sortPriceDesc: 'Price: High to Low',
    sortMostViewed: 'Most viewed',
    heroTitle: 'Trusted trade across Ethiopia',
    heroSubtitle: 'Connect directly with verified sellers, landlords, professionals, employers, and freight operators with zero transaction commission.',
    zeroCommissionNote: '0% transaction commission — buyers and sellers settle directly',
    featuredLabel: 'Featured',
    verifiedSeller: 'Verified',
    negotiable: 'Negotiable',
    revealPhone: 'Reveal phone',
    sendMessage: 'Send message',
    saveItem: 'Save',
    savedItem: 'Saved',
    saveSearch: 'Save search',
    shareListing: 'Share',
    reportListing: 'Report',
    offlineBanner: 'You are offline — your draft is saved locally.',
    onlineStatus: 'Online',
    simulateOffline: 'Test offline mode',
    goOnline: 'Reconnect',
    draftsTitle: 'Offline Saved Drafts',
    syncNow: 'Sync now',
    noResultsTitle: 'No matching listings found',
    noResultsDesc: 'Try a broader keyword or clear your active filters.',
    resetFilters: 'Reset filters',
    backToMarket: 'Back to marketplace',
    step1Title: 'Choose category & type',
    step2Title: 'Listing details & ETB price',
    step3Title: 'Preview & publish',
    nextStep: 'Continue',
    prevStep: 'Back',
    publishNow: 'Publish listing',
    saveDraftOffline: 'Save local draft',
    relatedListings: 'Related listings',
    reviewsTitle: 'Reviews & reputation',
    submitReview: 'Post review',
    resultsCount: 'results',
    loadMore: 'Load more',
    footerDisclaimer: 'Maraki Gebeya does not process buyer-to-seller escrow or deduct transaction commissions.',
    architectureDocs: 'API & Schema',
    policies: 'Policies & Privacy',
    support: 'Support',
  },
  om: {
    brand: 'Maraakii Gabayaa',
    tagline: 'Bitaa • Gurguraa • Kireeffadhaa • Argadhaa',
    navExplore: 'Gabaa',
    navSaved: 'Qusatame',
    navMessages: 'Ergaa',
    navDashboard: 'Daashboordii',
    navPlans: 'Karoora',
    postListing: 'Beeksisa Maxxansi',
    searchPlaceholder: 'Bilbila, konkolaataa, mana, hojii ykn fe’umsa barbaadi...',
    allCategories: 'Hunda',
    sales: 'Gurgurtaa',
    rentals: 'Kiraa',
    services: 'Tajaajila',
    jobs: 'Hojii',
    logistics: 'Fe’umsa fi Loojistikii',
    allLocations: 'Iddoowwan hunda',
    verifiedOnly: 'Mirkanaa’e qofa',
    sortNewest: 'Haaraa',
    sortPriceAsc: 'Gatii: Xiqqaa',
    sortPriceDesc: 'Gatii: Guddaa',
    sortMostViewed: 'Baay’ee ilaallame',
    heroTitle: 'Gabaa amansiisaa Itoophiyaa',
    heroSubtitle: 'Komishinii malee kallattiin gurgurtoota, kiraa kennitootaa fi ogeeyyii mirkanaa’an waliin quunnamaa.',
    zeroCommissionNote: 'Komishinii 0% — kaffaltiin kallattiin bitaa fi gurguraa gidduutti',
    featuredLabel: 'Filatamaa',
    verifiedSeller: 'Mirkanaa’e',
    negotiable: 'Mari’atamaa',
    revealPhone: 'Lakkoofsa bilbilaa mul’isi',
    sendMessage: 'Ergaa ergi',
    saveItem: 'Olkaa’i',
    savedItem: 'Olkaa’ameera',
    saveSearch: 'Barbaacha olkaa’i',
    shareListing: 'Qoodi',
    reportListing: 'Gabaasi',
    offlineBanner: 'Interneetii irra hin jirtan — wixineen keessan naannootti olkaa’ameera.',
    onlineStatus: 'Interneetii irra',
    simulateOffline: 'Offline yaali',
    goOnline: 'Deebi’i walqabsiisi',
    draftsTitle: 'Wixineewwan Offline',
    syncNow: 'Amma wal-simsiisi',
    noResultsTitle: 'Bu’aan hin argamne',
    noResultsDesc: 'Jecha biraa yaalaa ykn calallii haqaa.',
    resetFilters: 'Calallii haqi',
    backToMarket: 'Gara gabaatti deebi’i',
    step1Title: 'Ramaddii fi gosa filadhu',
    step2Title: 'Odeeffannoo fi gatii ETB',
    step3Title: 'Dursee ilaali fi maxxansi',
    nextStep: 'Itti fufi',
    prevStep: 'Duuba',
    publishNow: 'Amma maxxansi',
    saveDraftOffline: 'Akka wixineetti olkaa’i',
    relatedListings: 'Beeksisa walfakkaatu',
    reviewsTitle: 'Madaallii fi yaada',
    submitReview: 'Yaada ergi',
    resultsCount: 'bu’aawwan',
    loadMore: 'Dabalata agarsiisi',
    footerDisclaimer: 'Maraakii Gabayaa kaffaltii bitaa fi gurguraa gidduutti hin raawwatu.',
    architectureDocs: 'API fi Sanada',
    policies: 'Seeraa fi Iccitii',
    support: 'Deeggarsa',
  },
  ti: {
    brand: 'ማራኪ ገበያ',
    tagline: 'ዕድጉ • ሽጡ • ተኻረዩ • ርኸቡ',
    navExplore: 'ዕዳጋ',
    navSaved: 'ዝተዓቀቡ',
    navMessages: 'መልእኽቲ',
    navDashboard: 'ዳሽቦርድ',
    navPlans: 'መደባት',
    postListing: 'ምልክታ ለጥፉ',
    searchPlaceholder: 'ስልኪ፣ መኪና፣ ገዛ፣ ስራሕ ወይ ጽዕነት ድለዩ...',
    allCategories: 'ኩሉ',
    sales: 'መሸጣ',
    rentals: 'ክራይ',
    services: 'ኣገልግሎታት',
    jobs: 'ስራሕ',
    logistics: 'ጽዕነትን ትራንስፖርትን',
    allLocations: 'ኩሉ ቦታታት',
    verifiedOnly: 'ዝተረጋገጹ ጥራይ',
    sortNewest: 'ሓዲሽ',
    sortPriceAsc: 'ዋጋ፡ ዝተሓተ',
    sortPriceDesc: 'ዋጋ፡ ዝለዓለ',
    sortMostViewed: 'ብዙሕ ዝተራእዩ',
    heroTitle: 'እሙን ዕዳጋ ኢትዮጵያ',
    heroSubtitle: 'ብዘይ ኮሚሽን ብቐጥታ ምስ ዝተረጋገጹ ሸየጥትን ኣካረይትን ተራኸቡ።',
    zeroCommissionNote: '0% ኮሚሽን — ክፍሊት ብቐጥታ ኣብ መንጎ ዓዳግን ሸያጥን',
    featuredLabel: 'ተመራጺ',
    verifiedSeller: 'ዝተረጋገጸ',
    negotiable: 'ዝመያየጥ',
    revealPhone: 'ቁጽሪ ስልኪ ኣርኢ',
    sendMessage: 'መልእኽቲ ስደድ',
    saveItem: 'ዓቅብ',
    savedItem: 'ተዓቂቡ',
    saveSearch: 'ድሌት ዓቅብ',
    shareListing: 'ኣካፍል',
    reportListing: 'ሪፖርት ግበር',
    offlineBanner: 'ኢንተርኔት የለን — ረቂቕካ ኣብዚ ተዓቂቡ ኣሎ።',
    onlineStatus: 'ኣብ መስመር',
    simulateOffline: 'ብዘይ ኢንተርኔት ፈትን',
    goOnline: 'ናብ መስመር ተመለስ',
    draftsTitle: 'ብዘይ ኢንተርኔት ዝተዓቀቡ ረቂቓት',
    syncNow: 'ሕጂ ኣወሃህድ',
    noResultsTitle: 'ውጽኢት ኣይተረኽበን',
    noResultsDesc: 'ካልእ ቃል ፈትኑ ወይ መጽረዪ ኣጽርዩ።',
    resetFilters: 'መጽረዪ ኣጽሪ',
    backToMarket: 'ናብ ዕዳጋ ተመለስ',
    step1Title: 'ምድብን ዓይነትን ምረጽ',
    step2Title: 'ዝርዝር ሓበሬታን ዋጋን',
    step3Title: 'ቅድመ-ርኢቶን ምሕታምን',
    nextStep: 'ቀጽል',
    prevStep: 'ተመለስ',
    publishNow: 'ሕጂ ኣሕትም',
    saveDraftOffline: 'ከም ረቂቕ ዓቅብ',
    relatedListings: 'ተዛማዲ ምልክታታት',
    reviewsTitle: 'ግምገማን ርኢቶን',
    submitReview: 'ግምገማ ስደድ',
    resultsCount: 'ውጽኢታት',
    loadMore: 'ተወሳኺ ኣርኢ',
    footerDisclaimer: 'ማራኪ ገበያ ኣብ መንጎ ዓዳግን ሸያጥን ክፍሊት ኣይፍጽምን።',
    architectureDocs: 'API ን ሰነድን',
    policies: 'ሕግታትን ብሕትውናን',
    support: 'ደገፍ',
  },
  so: {
    brand: 'Maraki Gebeya',
    tagline: 'Iibso • Iibi • Kiree • Hel',
    navExplore: 'Suuqa',
    navSaved: 'Keydsan',
    navMessages: 'Farriimaha',
    navDashboard: 'Maamulka',
    navPlans: 'Qorshayaal',
    postListing: 'Geli Xayeysiis',
    searchPlaceholder: 'Raadi teleefoon, baabuur, guri, shaqo ama xamuul...',
    allCategories: 'Dhammaan',
    sales: 'Iib',
    rentals: 'Kiro',
    services: 'Adeegyo',
    jobs: 'Shaqooyin',
    logistics: 'Xamuul & Gaadiid',
    allLocations: 'Goobaha oo dhan',
    verifiedOnly: 'Kuwa la xaqiijiyey kaliya',
    sortNewest: 'Ugu cusub',
    sortPriceAsc: 'Qiime: Hoose',
    sortPriceDesc: 'Qiime: Sare',
    sortMostViewed: 'Ugu daawasho badan',
    heroTitle: 'Suuq lagu kalsoon yahay oo Itoobiya ah',
    heroSubtitle: 'Si toos ah ula xiriir iibiyeyaal, kireeyeyaal, iyo xirfadlayaal la xaqiijiyey — komishan eber ah.',
    zeroCommissionNote: '0% komishan — lacag bixintu waa si toos ah iibsadaha iyo iibiyaha',
    featuredLabel: 'La xushay',
    verifiedSeller: 'La xaqiijiyey',
    negotiable: 'Laga wada hadli karo',
    revealPhone: 'Muuji lambarka',
    sendMessage: 'Dir farriin',
    saveItem: 'Keydi',
    savedItem: 'La keydiyey',
    saveSearch: 'Keydi raadinta',
    shareListing: 'La wadaag',
    reportListing: 'Ka warbixi',
    offlineBanner: 'Waxaad tahay offline — qabyadaadu si maxalli ah ayaa loo keydiyey.',
    onlineStatus: 'Online',
    simulateOffline: 'Tijaabi offline',
    goOnline: 'Ku noqo online',
    draftsTitle: 'Qabyooyinka Offline',
    syncNow: 'Hadda isku xir',
    noResultsTitle: 'Natiijo lama helin',
    noResultsDesc: 'Isku day eray kale ama nadiifi shaandheynta.',
    resetFilters: 'Nadiifi shaandheynta',
    backToMarket: 'Ku noqo suuqa',
    step1Title: 'Dooro qaybta & nooca',
    step2Title: 'Faahfaahinta & qiimaha ETB',
    step3Title: 'Eeg & daabac',
    nextStep: 'Sii wad',
    prevStep: 'Dib',
    publishNow: 'Hadda daabac',
    saveDraftOffline: 'Keydi qabyo',
    relatedListings: 'Kuwo la xiriira',
    reviewsTitle: 'Qiimeyn & faallooyin',
    submitReview: 'Dir qiimeyn',
    resultsCount: 'natiijooyin',
    loadMore: 'Muuji dheeraad',
    footerDisclaimer: 'Maraki Gebeya ma maamusho lacagta u dhaxeysa iibsadaha iyo iibiyaha.',
    architectureDocs: 'API & Dukumiinti',
    policies: 'Siyaasadaha',
    support: 'Taageero',
  },
};
