// Region names in each language (draft, like the rest). Keyed by the stable region slug, so the
// directory data does not change. Unknown slugs and English keep the server's name.
import type { Lang } from './messages'

const NAMES: Partial<Record<Lang, Record<string, string>>> = {
  am: { 'addis-ababa': 'አዲስ አበባ', afar: 'አፋር', amhara: 'አማራ', 'benishangul-gumuz': 'ቤንሻንጉል ጉምዝ', 'central-ethiopia': 'መካከለኛ ኢትዮጵያ', 'dire-dawa': 'ድሬዳዋ', gambela: 'ጋምቤላ', harari: 'ሐረሪ', oromia: 'ኦሮሚያ', sidama: 'ሲዳማ', somali: 'ሶማሊ', 'south-ethiopia': 'ደቡብ ኢትዮጵያ', 'south-west-ethiopia': 'ደቡብ ምዕራብ ኢትዮጵያ', tigray: 'ትግራይ' },
  om: { 'addis-ababa': 'Finfinnee', afar: 'Affaar', amhara: 'Amaaraa', 'benishangul-gumuz': 'Benishaangul Gumuz', 'central-ethiopia': 'Itiyoophiyaa Giddugaleessaa', 'dire-dawa': 'Dirree Dawaa', gambela: 'Gaambeellaa', harari: 'Hararii', oromia: 'Oromiyaa', sidama: 'Sidaamaa', somali: 'Somaalee', 'south-ethiopia': 'Itiyoophiyaa Kibbaa', 'south-west-ethiopia': 'Itiyoophiyaa Kibba Lixaa', tigray: 'Tigraay' },
  ti: { 'addis-ababa': 'ኣዲስ ኣበባ', afar: 'ዓፋር', amhara: 'ኣምሓራ', 'benishangul-gumuz': 'ቤንሻንጉል ጉምዝ', 'central-ethiopia': 'ማእከላይ ኢትዮጵያ', 'dire-dawa': 'ድሬዳዋ', gambela: 'ጋምቤላ', harari: 'ሓረሪ', oromia: 'ኦሮሚያ', sidama: 'ሲዳማ', somali: 'ሶማሌ', 'south-ethiopia': 'ደቡብ ኢትዮጵያ', 'south-west-ethiopia': 'ደቡብ ምዕራብ ኢትዮጵያ', tigray: 'ትግራይ' },
  ar: { 'addis-ababa': 'أديس أبابا', afar: 'عفر', amhara: 'أمهرة', 'benishangul-gumuz': 'بني شنقول-قمز', 'central-ethiopia': 'وسط إثيوبيا', 'dire-dawa': 'ديري داوا', gambela: 'غامبيلا', harari: 'هرري', oromia: 'أوروميا', sidama: 'سيدامو', somali: 'الصومال', 'south-ethiopia': 'جنوب إثيوبيا', 'south-west-ethiopia': 'جنوب غرب إثيوبيا', tigray: 'تيغراي' },
}
export const regionName = (lang: Lang, slug: string, fallback: string): string => NAMES[lang]?.[slug] ?? fallback
export const regionNamesFor = (lang: Lang) => NAMES[lang] ?? {}
