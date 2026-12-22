import type { LanguageCode } from '../types';

export interface CatalogStringPack {
  booksTabLabel: string;
  booksPrintOnlyTitle: string;
  booksPrintOnlyNote: string;
  typeDescBooks: string;
  allBooksChip: string;
  authorLabel: string;
  authorPlaceholder: string;
  publisherLabel: string;
  publisherPlaceholder: string;
  bookLangLabel: string;
  bookLangPlaceholder: string;
  bindingLabel: string;
  bindingHardcover: string;
  bindingPaperback: string;
  isbnLabel: string;
  publishYearLabel: string;
  pagesLabel: string;
  bookSafetyNote: string;
  visBooks: string;
  bookSubcategories: Record<string, string>;
  // Merchants & Organizations directories
  directoryNavLabel: string;
  directoryTitle: string;
  directorySubtitle: string;
  tabMerchants: string;
  tabOrganizations: string;
  viewListingsBtn: string;
  activeListingsLabel: string;
  totalViewsLabel: string;
  callShopBtn: string;
  branchesSectionTitle: string;
  branchManagerLabel: string;
  noMerchantsTitle: string;
  noOrganizationsTitle: string;
  filteringBySellerPrefix: string;
  clearSellerFilter: string;
  joinAsBusinessCta: string;
  quickBrowseMerchants: string;
  quickBrowseOrgs: string;
  quickBrowseBooks: string;
  digitalNotAllowedError: string;
}

export const CATALOG_STRINGS: Record<LanguageCode, CatalogStringPack> = {
  am: {
    booksTabLabel: 'መፅሃፍት',
    booksPrintOnlyTitle: 'የታተሙ መፅሃፍት ብቻ (ዲጂታል አይደለም)',
    booksPrintOnlyNote: 'በዚህ ክፍል የወረቀት/የታተሙ መፅሃፍት ብቻ ይሸጣሉ። PDF ወይም ዲጂታል ፋይል መለጠፍ አይፈቀድም።',
    typeDescBooks: 'የታተሙ ልብ ወለድ፣ የትምህርት፣ የታሪክ፣ ሃይማኖታዊ እና የልጆች መፅሃፍት (ዲጂታል አይደለም)',
    allBooksChip: 'ሁሉም መፅሃፍት',
    authorLabel: 'ደራሲ / ጸሐፊ',
    authorPlaceholder: 'ምሳሌ፡ ሐዲስ ዓለማየሁ',
    publisherLabel: 'አሳታሚ',
    publisherPlaceholder: 'ምሳሌ፡ ሜጋ አሳታሚ',
    bookLangLabel: 'የመፅሃፉ ቋንቋ',
    bookLangPlaceholder: 'ምሳሌ፡ አማርኛ / English',
    bindingLabel: 'የሽፋን ዓይነት',
    bindingHardcover: 'ጠንካራ ሽፋን (Hardcover)',
    bindingPaperback: 'ለስላሳ ሽፋን (Paperback)',
    isbnLabel: 'ISBN (አማራጭ)',
    publishYearLabel: 'የታተመበት ዓመት',
    pagesLabel: 'የገጽ ብዛት',
    bookSafetyNote: 'መፅሃፉን በአካል አይተው ገጾቹ እና ሽፋኑ ንጹህ መሆናቸውን ካረጋገጡ በኋላ ይክፈሉ። የታተመ መፅሃፍ ብቻ — ዲጂታል/PDF አይደለም።',
    visBooks: 'የታተመ መፅሃፍ',
    bookSubcategories: {
      'sub-book-literature': 'ሥነ ጽሑፍ እና ልብ ወለድ',
      'sub-book-academic': 'የትምህርት እና ዩኒቨርሲቲ',
      'sub-book-history': 'ታሪክ፣ ባህል እና ፖለቲካ',
      'sub-book-religious': 'ሃይማኖታዊ መፅሃፍት',
      'sub-book-children': 'የልጆች እና ወጣቶች',
      'sub-book-business': 'ንግድ እና የግል እድገት',
      'sub-book-dictionary': 'መዝገበ ቃላት እና ቋንቋ',
    },
    directoryNavLabel: 'መርቸንት እና ድርጅቶች',
    directoryTitle: 'መርቸንቶች እና ትልልቅ ድርጅቶች',
    directorySubtitle: 'የተረጋገጡ የንግድ ሱቆችን እና ባለብዙ ቅርንጫፍ ድርጅቶችን በቀጥታ ያግኙ፣ ቅርንጫፎቻቸውን እና ማስታወቂያዎቻቸውን ይመልከቱ።',
    tabMerchants: 'መርቸንት (ሱቆች)',
    tabOrganizations: 'ድርጅቶች (Enterprises)',
    viewListingsBtn: 'ማስታወቂያዎችን እይ',
    activeListingsLabel: 'ንቁ ማስታወቂያዎች',
    totalViewsLabel: 'ጠቅላላ እይታዎች',
    callShopBtn: 'ይደውሉ',
    branchesSectionTitle: 'የቅርንጫፎች ዝርዝር',
    branchManagerLabel: 'ኃላፊ፡',
    noMerchantsTitle: 'ገና የተመዘገቡ መርቸንት ሱቆች የሉም።',
    noOrganizationsTitle: 'ገና የተመዘገቡ ትልልቅ ድርጅቶች የሉም።',
    filteringBySellerPrefix: 'የተመረጠ ሱቅ/ድርጅት፡',
    clearSellerFilter: 'አጽዳ',
    joinAsBusinessCta: 'እንደ መርቸንት ወይም ድርጅት ይቀላቀሉ',
    quickBrowseMerchants: 'መርቸንት ሱቆች',
    quickBrowseOrgs: 'ድርጅቶች',
    quickBrowseBooks: 'የታተሙ መፅሃፍት',
    digitalNotAllowedError: 'ዲጂታል / PDF / eBook መፅሃፍት አይፈቀዱም። የታተመ መፅሃፍ ብቻ ይለጥፉ።',
  },
  en: {
    booksTabLabel: 'Books',
    booksPrintOnlyTitle: 'Printed Books Only (Not Digital)',
    booksPrintOnlyNote: 'This category is strictly for physical printed books. PDFs, eBooks, and digital downloads are not allowed.',
    typeDescBooks: 'Physical literature, textbooks, history, religious & children’s print books (no eBooks)',
    allBooksChip: 'All books',
    authorLabel: 'Author',
    authorPlaceholder: 'e.g. Haddis Alemayehu',
    publisherLabel: 'Publisher',
    publisherPlaceholder: 'e.g. Mega Publishing',
    bookLangLabel: 'Language',
    bookLangPlaceholder: 'e.g. Amharic / English',
    bindingLabel: 'Binding / Cover',
    bindingHardcover: 'Hardcover',
    bindingPaperback: 'Paperback',
    isbnLabel: 'ISBN (optional)',
    publishYearLabel: 'Edition / Year',
    pagesLabel: 'Pages',
    bookSafetyNote: 'Inspect the printed pages and cover binding in person before paying. Physical print editions only — no digital files.',
    visBooks: 'Printed Book',
    bookSubcategories: {
      'sub-book-literature': 'Literature & Novels',
      'sub-book-academic': 'Academic & Textbooks',
      'sub-book-history': 'History & Culture',
      'sub-book-religious': 'Religious & Spiritual',
      'sub-book-children': 'Children & Youth',
      'sub-book-business': 'Business & Self-Help',
      'sub-book-dictionary': 'Dictionaries & Language',
    },
    directoryNavLabel: 'Merchants & Orgs',
    directoryTitle: 'Merchants & Organizations',
    directorySubtitle: 'Discover verified retail shops and multi-branch Ethiopian organizations, compare branches, and browse their active listings.',
    tabMerchants: 'Merchants (Shops)',
    tabOrganizations: 'Organizations (Enterprise)',
    viewListingsBtn: 'View listings',
    activeListingsLabel: 'active listings',
    totalViewsLabel: 'total views',
    callShopBtn: 'Call',
    branchesSectionTitle: 'Registered Branches',
    branchManagerLabel: 'Manager:',
    noMerchantsTitle: 'No merchant shops registered yet.',
    noOrganizationsTitle: 'No enterprise organizations registered yet.',
    filteringBySellerPrefix: 'Selected shop / org:',
    clearSellerFilter: 'Clear',
    joinAsBusinessCta: 'Register your shop or organization',
    quickBrowseMerchants: 'Merchants',
    quickBrowseOrgs: 'Organizations',
    quickBrowseBooks: 'Printed Books',
    digitalNotAllowedError: 'Digital / PDF / eBook listings are not allowed here. Physical printed books only.',
  },
  om: {
    booksTabLabel: 'Kitaabota',
    booksPrintOnlyTitle: 'Kitaabota Maxxanfaman Qofa (Dijitaala Miti)',
    booksPrintOnlyNote: 'Kutaan kun kitaabota waraqaa maxxanfaman qofaaf. PDF ykn eBook hin eeyyamamu.',
    typeDescBooks: 'Kitaabota og-barruu, barnootaa, seenaa, amantii fi daa’immanii (maxxanfaman qofa)',
    allBooksChip: 'Kitaabota hunda',
    authorLabel: 'Barreessaa',
    authorPlaceholder: 'Fkn: Haddis Alemayehu',
    publisherLabel: 'Maxxansaa',
    publisherPlaceholder: 'Fkn: Mega Publishing',
    bookLangLabel: 'Afaan kitaabaa',
    bookLangPlaceholder: 'Fkn: Afaan Oromo / Amaariffa',
    bindingLabel: 'Gosa qolaa',
    bindingHardcover: 'Qola jabaa (Hardcover)',
    bindingPaperback: 'Qola laafaa (Paperback)',
    isbnLabel: 'ISBN (dirqama miti)',
    publishYearLabel: 'Bara maxxansaa',
    pagesLabel: 'Baay’ina fuulaa',
    bookSafetyNote: 'Fuulota fi qola kitaaba maxxanfamee qaamaan ilaalaatii kaffalaa. Kitaaba waraqaa qofa — dijitaala miti.',
    visBooks: 'Kitaaba Maxxanfame',
    bookSubcategories: {
      'sub-book-literature': 'Og-barruu fi Asoosama',
      'sub-book-academic': 'Barnootaa fi Yuunivarsiitii',
      'sub-book-history': 'Seenaa fi Aadaa',
      'sub-book-religious': 'Kitaabota Amantii',
      'sub-book-children': 'Daa’immanii fi Dargaggoo',
      'sub-book-business': 'Daldalaa fi Guddina Dhuunfaa',
      'sub-book-dictionary': 'Galmee Jechootaa & Afaanii',
    },
    directoryNavLabel: 'Daldaltoota & Dhaabbilee',
    directoryTitle: 'Daldaltootaa fi Dhaabbilee Gurguddoo',
    directorySubtitle: 'Suuqota daldalaa fi dhaabbilee damee hedduu qaban mirkanaa’an kallattiin barbaadaa.',
    tabMerchants: 'Daldaltoota (Merchants)',
    tabOrganizations: 'Dhaabbilee (Enterprise)',
    viewListingsBtn: 'Beeksisa ilaali',
    activeListingsLabel: 'beeksisa jiran',
    totalViewsLabel: 'ilaalcha waliigalaa',
    callShopBtn: 'Bilbili',
    branchesSectionTitle: 'Dameewwan Galmaa’an',
    branchManagerLabel: 'Hogganticha:',
    noMerchantsTitle: 'Suuqonni daldalaa hin galmoofne.',
    noOrganizationsTitle: 'Dhaabbileen gurguddoon hin galmoofne.',
    filteringBySellerPrefix: 'Suuqii / dhaabbata filatame:',
    clearSellerFilter: 'Haqi',
    joinAsBusinessCta: 'Akka suuqii ykn dhaabbataatti galmaa’i',
    quickBrowseMerchants: 'Daldaltoota',
    quickBrowseOrgs: 'Dhaabbilee',
    quickBrowseBooks: 'Kitaabota',
    digitalNotAllowedError: 'Kitaabonni dijitaalaa/PDF hin eeyyamaman. Kitaaba maxxanfame qofa maxxansaa.',
  },
  ti: {
    booksTabLabel: 'መፃሕፍቲ',
    booksPrintOnlyTitle: 'ዝተሓትሙ መፃሕፍቲ ጥራይ (ዲጂታል ኣይኮነን)',
    booksPrintOnlyNote: 'እዚ ክፍሊ ንዝተሓትሙ ወረቐት መፃሕፍቲ ጥራይ እዩ። PDF ወይ eBook ኣይፍቀድን።',
    typeDescBooks: 'ዝተሓትሙ ልቢ ወለድ፣ ትምህርታዊ፣ ታሪኽ፣ ሃይማኖታዊን ናይ ቆልዑን መፃሕፍቲ',
    allBooksChip: 'ኩሉ መፃሕፍቲ',
    authorLabel: 'ደራሲ',
    authorPlaceholder: 'ንኣብነት፡ ሐዲስ ዓለማየሁ',
    publisherLabel: 'ኣሕታሚ',
    publisherPlaceholder: 'ንኣብነት፡ ሜጋ',
    bookLangLabel: 'ቋንቋ መፅሓፍ',
    bookLangPlaceholder: 'ንኣብነት፡ ትግርኛ / ኣማርኛ',
    bindingLabel: 'ዓይነት ሽፋን',
    bindingHardcover: 'ተሪር ሽፋን (Hardcover)',
    bindingPaperback: 'ልስሉስ ሽፋን (Paperback)',
    isbnLabel: 'ISBN (ኣማራጺ)',
    publishYearLabel: 'ዓመተ ሕትመት',
    pagesLabel: 'ብዝሒ ገጽ',
    bookSafetyNote: 'ገጻትን ሽፋንን እቲ ዝተሓትመ መፅሓፍ ብኣካል ርኢኹም ክፈሉ። ዲጂታል ኣይኮነን።',
    visBooks: 'ዝተሓትመ መፅሓፍ',
    bookSubcategories: {
      'sub-book-literature': 'ስነ-ጽሑፍን ልቢ ወለድን',
      'sub-book-academic': 'ትምህርትን ዩኒቨርሲቲን',
      'sub-book-history': 'ታሪኽን ባህልን',
      'sub-book-religious': 'ሃይማኖታዊ መፃሕፍቲ',
      'sub-book-children': 'ቆልዑን መንእሰያትን',
      'sub-book-business': 'ንግድን ዕብየትን',
      'sub-book-dictionary': 'መዝገበ ቃላትን ቋንቋን',
    },
    directoryNavLabel: 'ነጋዶን ትካላትን',
    directoryTitle: 'መርቸንታትን ዓበይቲ ትካላትን',
    directorySubtitle: 'ዝተረጋገጹ ድኳናትን ብዙሓት ጨናፍር ዘለዎም ትካላትን ብቀጥታ ርኸቡ።',
    tabMerchants: 'መርቸንት (ድኳናት)',
    tabOrganizations: 'ትካላት (Enterprise)',
    viewListingsBtn: 'ምልክታታት ርኣዩ',
    activeListingsLabel: 'ንጡፋት ምልክታታት',
    totalViewsLabel: 'ጠቕላላ ርእየታት',
    callShopBtn: 'ደውሉ',
    branchesSectionTitle: 'ዝተመዝገቡ ጨናፍር',
    branchManagerLabel: 'ሓላፊ፡',
    noMerchantsTitle: 'ዝተመዝገቡ ድኳናት የለዉን።',
    noOrganizationsTitle: 'ዝተመዝገቡ ትካላት የለዉን።',
    filteringBySellerPrefix: 'ዝተመርጸ ድኳን/ትካል፡',
    clearSellerFilter: 'ኣጽሪ',
    joinAsBusinessCta: 'ከም ድኳን ወይ ትካል ተመዝገብ',
    quickBrowseMerchants: 'መርቸንት',
    quickBrowseOrgs: 'ትካላት',
    quickBrowseBooks: 'መፃሕፍቲ',
    digitalNotAllowedError: 'ዲጂታል / PDF መፃሕፍቲ ኣይፍቀዱን። ዝተሓትመ መፅሓፍ ጥራይ ለጥፉ።',
  },
  so: {
    booksTabLabel: 'Buugaagta',
    booksPrintOnlyTitle: 'Buugaagta Daabacan Kaliya (Dijitaal Maaha)',
    booksPrintOnlyNote: 'Qaybtani waxay u gaar tahay buugaagta waraaqaha daabacan kaliya. PDF ama eBook lama oggola.',
    typeDescBooks: 'Buugaag suugaan, waxbarasho, taariikh, diini iyo carruur (daabacan kaliya)',
    allBooksChip: 'Dhammaan buugaagta',
    authorLabel: 'Qoraaga',
    authorPlaceholder: 'tusaale: Haddis Alemayehu',
    publisherLabel: 'Daabacaha',
    publisherPlaceholder: 'tusaale: Mega Publishing',
    bookLangLabel: 'Luqadda buugga',
    bookLangPlaceholder: 'tusaale: Af-Soomaali / Amxaari',
    bindingLabel: 'Nooca jaldiyga',
    bindingHardcover: 'Jaldi adag (Hardcover)',
    bindingPaperback: 'Jaldi jilicsan (Paperback)',
    isbnLabel: 'ISBN (ikhtiyaari)',
    publishYearLabel: 'Sannadka daabacaadda',
    pagesLabel: 'Tirada bogagga',
    bookSafetyNote: 'Gacanta ku eeg bogagga iyo jaldiyga buugga daabacan ka hor bixinta lacagta.',
    visBooks: 'Buug Daabacan',
    bookSubcategories: {
      'sub-book-literature': 'Suugaanta & Sheekooyinka',
      'sub-book-academic': 'Waxbarashada & Jaamacadda',
      'sub-book-history': 'Taariikhda & Dhaqanka',
      'sub-book-religious': 'Buugaagta Diinta',
      'sub-book-children': 'Carruurta & Dhalinyarada',
      'sub-book-business': 'Ganacsiga & Horumarka',
      'sub-book-dictionary': 'Qaamuusyada & Luqadda',
    },
    directoryNavLabel: 'Ganacsato & Shirkado',
    directoryTitle: 'Ganacsato & Shirkado Weyn',
    directorySubtitle: 'Hel dukaamada ganacsiga iyo shirkadaha laamo badan leh ee la xaqiijiyey.',
    tabMerchants: 'Ganacsato (Merchants)',
    tabOrganizations: 'Shirkado (Enterprise)',
    viewListingsBtn: 'Eeg xayaysiinaha',
    activeListingsLabel: 'xayaysiinood firfircoon',
    totalViewsLabel: 'daawasho guud',
    callShopBtn: 'Wac',
    branchesSectionTitle: 'Laamaha Diiwaangashan',
    branchManagerLabel: 'Maamule:',
    noMerchantsTitle: 'Weli dukaamo lama diiwaangelin.',
    noOrganizationsTitle: 'Weli shirkado weyn lama diiwaangelin.',
    filteringBySellerPrefix: 'Dukaanka / shirkadda la xushay:',
    clearSellerFilter: 'Nadiifi',
    joinAsBusinessCta: 'Ku biir dukaan ama shirkad ahaan',
    quickBrowseMerchants: 'Ganacsato',
    quickBrowseOrgs: 'Shirkado',
    quickBrowseBooks: 'Buugaagta',
    digitalNotAllowedError: 'Buugaagta dijitaalka/PDF lama oggola. Buugaag daabacan kaliya soo geli.',
  },
};

export function localizeBookSubcategory(
  sub: { id: string; labelEn: string; labelAm: string },
  lang: LanguageCode
): string {
  const mapped = CATALOG_STRINGS[lang].bookSubcategories[sub.id];
  if (mapped) return mapped;
  return lang === 'am' || lang === 'ti' ? sub.labelAm : sub.labelEn;
}
