import type { LanguageCode } from '../types';

export interface BusinessStringPack {
  promoteBtn: string;
  promotedBadge: string;
  boostedUntilPrefix: string;
  boost7Days: string;
  boost14Days: string;
  boost30Days: string;
  stopBoostBtn: string;
  toastBoosted: string;
  toastBoostStopped: string;
  shopsOnlyFilter: string;
  shopBadge: string;
  enterpriseBadge: string;
  branchesSuffix: string;
  boostCreditsSuffix: string;
  nativeShareBtn: string;
  whatsappShare: string;
  planMerchantName: string;
  planMerchantLimit: string;
  planMerchantFeatures: string[];
  planEnterpriseName: string;
  planEnterpriseLimit: string;
  planEnterpriseFeatures: string[];
}

export const BUSINESS_STRINGS: Record<LanguageCode, BusinessStringPack> = {
  am: {
    promoteBtn: 'አስተዋውቅ (Boost)',
    promotedBadge: 'ተመራጭ (Promoted)',
    boostedUntilPrefix: 'እስከ',
    boost7Days: '7 ቀን',
    boost14Days: '14 ቀን',
    boost30Days: '30 ቀን',
    stopBoostBtn: 'ማስተዋወቅ አቁም',
    toastBoosted: 'ማስታወቂያው በተሳካ ሁኔታ ተስተዋውቋል።',
    toastBoostStopped: 'የማስታወቂያ ማስተዋወቅ ቆሟል።',
    shopsOnlyFilter: 'ሱቆች እና ድርጅቶች ብቻ',
    shopBadge: 'የንግድ ሱቅ',
    enterpriseBadge: 'ትልቅ ድርጅት',
    branchesSuffix: 'ቅርንጫፎች',
    boostCreditsSuffix: 'የማስተዋወቂያ ክሬዲት',
    nativeShareBtn: 'በመሳሪያ አጋራ',
    whatsappShare: 'WhatsApp',
    planMerchantName: 'የንግድ ሱቅ (Merchant)',
    planMerchantLimit: '150 ንቁ ማስታወቂያዎች',
    planMerchantFeatures: [
      '10 የማስተዋወቂያ (Boost) ክሬዲቶች',
      'የተረጋገጠ የሱቅ ምልክት እና መደብር',
      'የWhatsApp እና Telegram ቀጥታ መሪዎች',
      'ለ1–2 ሱቆች የክምችት ማስጠንቀቂያ',
    ],
    planEnterpriseName: 'ትልቅ ድርጅት (Enterprise)',
    planEnterpriseLimit: 'ገደብ የለሽ ማስታወቂያዎች',
    planEnterpriseFeatures: [
      '25 የማስተዋወቂያ (Boost) ክሬዲቶች',
      'የብዙ ቅርንጫፍ አስተዳደር (Branches)',
      'የቡድን ሚናዎች (ባለቤት / ስራ አስኪያጅ / ሰራተኛ)',
      'ሙሉ SKU ክምችት፣ CSV እና API መዳረሻ',
    ],
  },
  en: {
    promoteBtn: 'Promote / Boost',
    promotedBadge: 'Promoted',
    boostedUntilPrefix: 'Until',
    boost7Days: '7 days',
    boost14Days: '14 days',
    boost30Days: '30 days',
    stopBoostBtn: 'Stop boost',
    toastBoosted: 'Listing promoted to top placement.',
    toastBoostStopped: 'Promotion ended for this listing.',
    shopsOnlyFilter: 'Shops & businesses only',
    shopBadge: 'Merchant Shop',
    enterpriseBadge: 'Enterprise',
    branchesSuffix: 'branches',
    boostCreditsSuffix: 'Boost credits',
    nativeShareBtn: 'Share via device',
    whatsappShare: 'WhatsApp',
    planMerchantName: 'Merchant Shop',
    planMerchantLimit: '150 active listings',
    planMerchantFeatures: [
      '10 Featured Boost credits / month',
      'Verified storefront shop badge',
      'WhatsApp & Telegram instant lead flow',
      'Low-stock alerts for 1–2 shops',
    ],
    planEnterpriseName: 'Enterprise',
    planEnterpriseLimit: 'Unlimited listings',
    planEnterpriseFeatures: [
      '25 Featured Boost credits / month',
      'Multi-branch outlet management',
      'Team roles (Owner / Manager / Staff)',
      'Full SKU inventory, CSV export & API',
    ],
  },
  om: {
    promoteBtn: 'Beeksisi (Boost)',
    promotedBadge: 'Filatamaa (Promoted)',
    boostedUntilPrefix: 'Hanga',
    boost7Days: 'Guyyaa 7',
    boost14Days: 'Guyyaa 14',
    boost30Days: 'Guyyaa 30',
    stopBoostBtn: 'Beeksisa dhaabi',
    toastBoosted: 'Beeksisni sadarkaa duraatti ol guddateera.',
    toastBoostStopped: 'Ol guddifni beeksisaa dhaabbateera.',
    shopsOnlyFilter: 'Suuqotaa fi dhaabbilee qofa',
    shopBadge: 'Suuqii Daldalaa',
    enterpriseBadge: 'Dhaabbata Guddaa',
    branchesSuffix: 'dameewwan',
    boostCreditsSuffix: 'kirediitii Boost',
    nativeShareBtn: 'Meeshaan qoodi',
    whatsappShare: 'WhatsApp',
    planMerchantName: 'Suuqii Daldalaa (Merchant)',
    planMerchantLimit: 'Beeksisa 150',
    planMerchantFeatures: [
      'Kirediitii Boost 10 ji’aan',
      'Mallattoo suuqii mirkanaa’e',
      'Ergaa WhatsApp & Telegram kallattii',
      'Akeekkachiisa kuusaa suuqii 1–2f',
    ],
    planEnterpriseName: 'Dhaabbata Guddaa (Enterprise)',
    planEnterpriseLimit: 'Beeksisa daangaa hin qabne',
    planEnterpriseFeatures: [
      'Kirediitii Boost 25 ji’aan',
      'Bulchiinsa dameewwan hedduu',
      'Gahee garee (Abbaa / Hoggantoota / Hojjetoota)',
      'Kuusaa SKU, CSV fi API guutuu',
    ],
  },
  ti: {
    promoteBtn: 'ኣፋልጥ (Boost)',
    promotedBadge: 'ተመራጺ (Promoted)',
    boostedUntilPrefix: 'ክሳብ',
    boost7Days: '7 መዓልቲ',
    boost14Days: '14 መዓልቲ',
    boost30Days: '30 መዓልቲ',
    stopBoostBtn: 'ምፍላጥ ኣቋርጽ',
    toastBoosted: 'ምልክታ ብዓወት ኣብ ላዕሊ ተሰቂሉ ኣሎ።',
    toastBoostStopped: 'ምፍላጥ ምልክታ ተቋሪጹ ኣሎ።',
    shopsOnlyFilter: 'ድኳናትን ትካላትን ጥራይ',
    shopBadge: 'ድኳን ንግዲ',
    enterpriseBadge: 'ዓቢ ትካል',
    branchesSuffix: 'ጨናፍር',
    boostCreditsSuffix: 'ናይ Boost ክሬዲት',
    nativeShareBtn: 'ብመሳርሒ ኣካፍል',
    whatsappShare: 'WhatsApp',
    planMerchantName: 'ድኳን ንግዲ (Merchant)',
    planMerchantLimit: '150 ንጡፋት ምልክታታት',
    planMerchantFeatures: [
      '10 ናይ Boost ክሬዲት ብወርሒ',
      'ዝተረጋገጸ ምልክት ድኳን',
      'ቀጥታ ናይ WhatsApp & Telegram መልእኽቲ',
      'ን1–2 ድኳናት መጠንቀቕታ ክምችት',
    ],
    planEnterpriseName: 'ዓቢ ትካል (Enterprise)',
    planEnterpriseLimit: 'ዘይተገደበ ምልክታታት',
    planEnterpriseFeatures: [
      '25 ናይ Boost ክሬዲት ብወርሒ',
      'ምምሕዳር ብዙሓት ጨናፍር',
      'ግደ ጉጅለ (ዋና / ኣካያዲ / ሰራሕተኛ)',
      'ምሉእ ክምችት SKU፣ CSVን APIን',
    ],
  },
  so: {
    promoteBtn: 'Xayaysii (Boost)',
    promotedBadge: 'La xushay (Promoted)',
    boostedUntilPrefix: 'Ilaa',
    boost7Days: '7 maalmood',
    boost14Days: '14 maalmood',
    boost30Days: '30 maalmood',
    stopBoostBtn: 'Jooji xayaysiinta',
    toastBoosted: 'Xayaysiinta waa la dalacsiiyey.',
    toastBoostStopped: 'Dalacsiinta xayaysiinta waa la joojiyey.',
    shopsOnlyFilter: 'Dukaamada & shirkadaha kaliya',
    shopBadge: 'Dukaan Ganacsi',
    enterpriseBadge: 'Shirkad Weyn',
    branchesSuffix: 'laamood',
    boostCreditsSuffix: 'dhibcaha Boost',
    nativeShareBtn: 'La wadaag qalabka',
    whatsappShare: 'WhatsApp',
    planMerchantName: 'Dukaan Ganacsi (Merchant)',
    planMerchantLimit: '150 xayaysiinood',
    planMerchantFeatures: [
      '10 dhibcood Boost bishii',
      'Calaamadda dukaanka la xaqiijiyey',
      'Xiriir degdeg ah WhatsApp & Telegram',
      'Digniin kaydka 1–2 dukaan',
    ],
    planEnterpriseName: 'Shirkad Weyn (Enterprise)',
    planEnterpriseLimit: 'Xayaysiino aan xad lahayn',
    planEnterpriseFeatures: [
      '25 dhibcood Boost bishii',
      'Maamulka laamo badan',
      'Doorka kooxda (Milkiile / Maamule / Shaqaale)',
      'Kaydka SKU, CSV iyo API buuxa',
    ],
  },
};
