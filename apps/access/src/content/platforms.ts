// Shared with the mobile app (apps/mobile). Keep this file free of imports.
// Official help pages of each service (checked 2026-12-04). Menu names change: the help page is the authority.
export const PLATFORMS = [
  { name: 'Facebook', url: 'https://www.facebook.com/help', how: 'wMeta' },
  { name: 'Instagram', url: 'https://help.instagram.com/', how: 'wMeta' },
  { name: 'WhatsApp', url: 'https://faq.whatsapp.com/1142481766359885/', how: 'wWhatsapp' },
  { name: 'Telegram', url: 'https://telegram.org/faq', how: 'wTelegram' },
  { name: 'TikTok', url: 'https://support.tiktok.com/en/safety-hc', how: 'wOther' },
  { name: 'X', url: 'https://help.x.com/en/safety-and-security/report-abusive-behavior', how: 'wOther' },
] as const
export const IMAGE_SERVICES = [
  { name: 'StopNCII.org', url: 'https://stopncii.org/', who: 'adult' },
  { name: 'Take It Down (NCMEC)', url: 'https://takeitdown.ncmec.org/', who: 'child' },
] as const
