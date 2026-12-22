import type { PaymentMethod } from '../src/types.ts';

export interface PaymentMethodMeta {
  id: PaymentMethod;
  labelEn: string;
  labelAm: string;
  kind: 'mobile_money' | 'bank';
  instructionsEn: string;
  instructionsAm: string;
}

export const ETHIOPIAN_PAYMENT_METHODS: readonly PaymentMethodMeta[] = [
  {
    id: 'telebirr',
    labelEn: 'Telebirr',
    labelAm: 'ቴሌብር (Telebirr)',
    kind: 'mobile_money',
    instructionsEn: 'Transfer to the official Maraki Gebeya merchant number and paste the Telebirr SMS reference.',
    instructionsAm: 'ወደ ማራኪ ገበያ ኦፊሴላዊ የቴሌብር ቁጥር አስተላልፈው የማረጋገጫ ቁጥሩን (Reference) ያስገቡ።',
  },
  {
    id: 'cbe',
    labelEn: 'Commercial Bank of Ethiopia (CBE)',
    labelAm: 'የኢትዮጵያ ንግድ ባንክ (CBE)',
    kind: 'bank',
    instructionsEn: 'Transfer via CBE Mobile / Branch and enter the FT transaction reference.',
    instructionsAm: 'በንግድ ባንክ ሞባይል ወይም ቅርንጫፍ አስተላልፈው የ FT ማረጋገጫ ቁጥር ያስገቡ።',
  },
  {
    id: 'awash',
    labelEn: 'Awash Bank',
    labelAm: 'አዋሽ ባንክ',
    kind: 'bank',
    instructionsEn: 'Transfer via AwashBirr or branch and submit the transaction reference.',
    instructionsAm: 'በአዋሽ ብር ወይም ቅርንጫፍ አስተላልፈው የግብይት መለያ ቁጥር ያስገቡ።',
  },
  {
    id: 'dashen',
    labelEn: 'Dashen Bank',
    labelAm: 'ዳሽን ባንክ',
    kind: 'bank',
    instructionsEn: 'Transfer via Amole / Dashen Bank and enter the receipt reference.',
    instructionsAm: 'በአሞሌ ወይም ዳሽን ባንክ አስተላልፈው የደረሰኝ ቁጥሩን ያስገቡ።',
  },
  {
    id: 'abyssinia',
    labelEn: 'Bank of Abyssinia',
    labelAm: 'አቢሲኒያ ባንክ',
    kind: 'bank',
    instructionsEn: 'Transfer via Apollo / BoA Mobile and provide the transfer reference.',
    instructionsAm: 'በአፖሎ ወይም አቢሲኒያ ሞባይል አስተላልፈው የማረጋገጫ ቁጥር ያስገቡ።',
  },
  {
    id: 'oromia',
    labelEn: 'Cooperative / Bank of Oromia',
    labelAm: 'ኦሮሚያ ባንክ',
    kind: 'bank',
    instructionsEn: 'Transfer via Oro-Cash / Bank of Oromia and submit the reference number.',
    instructionsAm: 'በኦሮሚያ ባንክ አስተላልፈው የማረጋገጫ ቁጥሩን ያስገቡ።',
  },
  {
    id: 'bank_transfer',
    labelEn: 'Other Ethiopian Bank',
    labelAm: 'ሌላ የኢትዮጵያ ባንክ',
    kind: 'bank',
    instructionsEn: 'Use RTGS / EthSwitch / bank transfer and submit the reference with a receipt photo.',
    instructionsAm: 'በሌላ ባንክ (EthSwitch/RTGS) አስተላልፈው የደረሰኝ ፎቶ እና ቁጥር ያስገቡ።',
  },
];

export const VALID_PAYMENT_METHODS: readonly PaymentMethod[] = ETHIOPIAN_PAYMENT_METHODS.map((m) => m.id);

export function isValidPaymentMethod(value: string): value is PaymentMethod {
  return (VALID_PAYMENT_METHODS as readonly string[]).includes(value);
}

export interface GatewayStatus {
  provider: string;
  mode: 'manual_verified' | 'live_api_configured';
  status: 'active_manual_queue' | 'configuration_required' | 'configured';
  note: string;
}

export function getPaymentGatewayStatuses(): GatewayStatus[] {
  const telebirrConfigured = Boolean(
    process.env.TELEBIRR_APP_ID?.trim() &&
      process.env.TELEBIRR_APP_KEY?.trim() &&
      process.env.TELEBIRR_SHORT_CODE?.trim()
  );
  const cbeConfigured = Boolean(
    process.env.CBE_MERCHANT_ID?.trim() && process.env.CBE_API_KEY?.trim()
  );
  const smtpConfigured = Boolean(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim());
  const smsConfigured = Boolean(
    process.env.ETHIO_SMS_ENDPOINT?.trim() && process.env.ETHIO_SMS_API_KEY?.trim()
  );

  return [
    {
      provider: 'manual_bank_verification',
      mode: 'manual_verified',
      status: 'active_manual_queue',
      note: 'Manual reference + private screenshot upload reviewed by authorized admins. Never auto-approved.',
    },
    {
      provider: 'telebirr_api',
      mode: telebirrConfigured ? 'live_api_configured' : 'manual_verified',
      status: telebirrConfigured ? 'configured' : 'configuration_required',
      note: telebirrConfigured
        ? 'Environment credentials detected (adapter hook ready).'
        : 'Requires TELEBIRR_APP_ID, TELEBIRR_APP_KEY, and TELEBIRR_SHORT_CODE.',
    },
    {
      provider: 'cbe_birr_api',
      mode: cbeConfigured ? 'live_api_configured' : 'manual_verified',
      status: cbeConfigured ? 'configured' : 'configuration_required',
      note: cbeConfigured
        ? 'Environment credentials detected (adapter hook ready).'
        : 'Requires CBE_MERCHANT_ID and CBE_API_KEY.',
    },
    {
      provider: 'sms_otp_gateway',
      mode: smsConfigured ? 'live_api_configured' : 'manual_verified',
      status: smsConfigured ? 'configured' : 'configuration_required',
      note: smsConfigured ? 'SMS gateway credentials detected.' : 'Using sandbox LogSmsDriver until ETHIO_SMS_* is set.',
    },
    {
      provider: 'smtp_email',
      mode: smtpConfigured ? 'live_api_configured' : 'manual_verified',
      status: smtpConfigured ? 'configured' : 'configuration_required',
      note: smtpConfigured ? 'SMTP credentials detected.' : 'Using sandbox LogEmailDriver until SMTP_* is set.',
    },
  ];
}
