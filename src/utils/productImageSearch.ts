import { PRODUCT_CONSTRAINTS } from '../firebase';

export const CUSTOM_PRODUCT_TINTS: Array<{ tint: string; borderTint: string }> = [
  { tint: '#fef3c7', borderTint: '#fde68a' },
  { tint: '#e0f2fe', borderTint: '#bae6fd' },
  { tint: '#ffedd5', borderTint: '#fed7aa' },
  { tint: '#dcfce7', borderTint: '#bbf7d0' },
  { tint: '#fce7f3', borderTint: '#fbcfe8' },
  { tint: '#ede9fe', borderTint: '#ddd6fe' },
  { tint: '#fef9c3', borderTint: '#fef08a' },
  { tint: '#ecfccb', borderTint: '#d9f99d' },
];

export function pickProductTint(seedText: string): { tint: string; borderTint: string } {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  return CUSTOM_PRODUCT_TINTS[hash % CUSTOM_PRODUCT_TINTS.length];
}

function normalizeGreek(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

const GREEK_TO_ENGLISH_GROCERY: Record<string, string> = {
  // Fruits & vegetables
  μηλο: 'red apple fruit',
  μηλα: 'red apples fruit',
  μπανανα: 'banana fruit',
  μπανανες: 'bananas fruit',
  πορτοκαλι: 'orange fruit',
  πορτοκαλια: 'oranges fruit',
  λεμονι: 'lemon fruit',
  λεμονια: 'lemons fruit',
  αχλαδι: 'pear fruit',
  αχλαδια: 'pears fruit',
  φραουλα: 'strawberry fruit',
  φραουλες: 'strawberries',
  καρπουζι: 'watermelon',
  πεπονι: 'cantaloupe melon',
  σταφυλι: 'grapes',
  σταφυλια: 'grapes',
  κερασι: 'cherries',
  κερασια: 'cherries',
  ροδακινο: 'peach fruit',
  ροδακινα: 'peaches',
  ακτινιδιο: 'kiwi fruit',
  ακτινιδια: 'kiwi fruit',
  μανταρινι: 'mandarin orange',
  μανταρινια: 'mandarin oranges',
  ντοματα: 'tomato',
  ντοματες: 'tomatoes',
  αγγουρι: 'cucumber',
  αγγουρια: 'cucumbers',
  πατατα: 'potato',
  πατατες: 'potatoes',
  κρεμμυδι: 'onion',
  κρεμμυδια: 'onions',
  καροτο: 'carrot',
  καροτα: 'carrots',
  μαρουλι: 'lettuce',
  πιπερια: 'bell pepper',
  πιπεριες: 'bell peppers',
  σκορδο: 'garlic',
  μυρτιλα: 'blueberries',
  αβοκαντο: 'avocado',
  ελιες: 'olives',

  // Dairy & breakfast
  τυρι: 'cheese',
  φετα: 'feta cheese',
  βουτυρο: 'butter',
  αυγο: 'eggs',
  αυγα: 'eggs carton',
  κρεμα: 'milk cream',
  παγωτο: 'ice cream',
  γαλα: 'milk carton',
  γιαουρτι: 'yogurt cup',
  σοκολατα: 'chocolate bar',
  μαρμελαδα: 'jam jar',
  μελι: 'honey jar',
  δημητριακα: 'cereal box',
  βρωμη: 'oatmeal',
  τσαι: 'tea box',
  καφες: 'coffee bag',
  κακαο: 'cocoa powder',

  // Bakery & pantry
  ψωμι: 'bread loaf',
  φρυγανιες: 'rusk bread',
  κρουασαν: 'croissant',
  κουλουρι: 'sesame bagel bread',
  τυροπιτα: 'cheese pie',
  σπανακοπιτα: 'spinach pie',
  πιτσα: 'pizza',
  μακαρονια: 'spaghetti pasta',
  ζυμαρικα: 'pasta package',
  ρυζι: 'rice bag',
  φακες: 'lentils',
  φασολια: 'beans',
  αλευρι: 'flour bag',
  ζαχαρη: 'sugar bag',
  αλατι: 'salt shaker',
  ελαιολαδο: 'olive oil bottle',
  λαδι: 'olive oil bottle',
  ξιδι: 'vinegar bottle',
  σαλτσα: 'tomato sauce jar',
  κετσαπ: 'ketchup bottle',
  μουσταρδα: 'mustard bottle',
  μαγιονεζα: 'mayonnaise jar',
  τονος: 'canned tuna',
  κεικ: 'cake slice',
  μπισκοτα: 'cookies',
  πατατακια: 'potato chips bag',
  κρακρες: 'crackers',
  κρακερς: 'crackers',
  ξηροι: 'mixed nuts',
  αμυγδαλα: 'almonds',
  καρυδια: 'walnuts',

  // Drinks
  νερο: 'bottled water',
  χυμος: 'orange juice carton',
  πορτοκαλαδα: 'orange soda',
  λεμοναδα: 'lemonade bottle',
  αναψυκτικο: 'soda can',
  κολα: 'cola bottle',
  μπυρα: 'beer bottle',
  κρασι: 'wine bottle',

  // Meat & fish
  κοτοπουλο: 'raw chicken',
  κιμας: 'ground beef',
  λουκανικο: 'sausages',
  λουκανικα: 'sausages',
  ζαμπον: 'sliced ham',
  γαλοπουλα: 'sliced turkey',
  ψαρι: 'fresh fish',
  σαλαμι: 'salami',

  // Household & hygiene
  σαμπουαν: 'shampoo bottle',
  σαπουνι: 'soap bar',
  αφρολουτρο: 'shower gel bottle',
  οδοντοκρεμα: 'toothpaste tube',
  οδοντοβουρτσα: 'toothbrush',
  αποσμητικο: 'deodorant stick',
  χαρτι: 'toilet paper rolls',
  χαρτοπετσετες: 'paper napkins',
  χαρτομαντηλα: 'tissue box',
  απορρυπαντικο: 'laundry detergent bottle',
  σφουγγαρι: 'kitchen sponge',
  σακουλες: 'trash bags',
  πανες: 'baby diapers',
  σερβιετες: 'sanitary pads pack',

  // School & stationery
  τετραδιο: 'notebook',
  μολυβι: 'pencil',
  μολυβια: 'pencils',
  στυλο: 'ballpoint pen',
  γομα: 'eraser',
  ξυστρα: 'pencil sharpener',
  ψαλιδι: 'scissors',
  κολλα: 'glue stick',
  μαρκαδοροι: 'markers',
  σακιδιο: 'school backpack',
};

function findDictionaryTranslation(rawGreek: string): string | null {
  const norm = normalizeGreek(rawGreek);
  if (!norm) return null;
  if (GREEK_TO_ENGLISH_GROCERY[norm]) return GREEK_TO_ENGLISH_GROCERY[norm];

  // Try matching individual words (e.g., "πράσινο μήλο" -> "apple")
  const tokens = norm.split(/\s+/).filter(Boolean);
  for (const token of tokens) {
    if (GREEK_TO_ENGLISH_GROCERY[token]) {
      return GREEK_TO_ENGLISH_GROCERY[token];
    }
  }
  return null;
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 4500): Promise<T | null> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    window.clearTimeout(timer);
  }
}

async function translateGreekTermToEnglish(rawTitle: string): Promise<string> {
  const dictMatch = findDictionaryTranslation(rawTitle);
  if (dictMatch) return dictMatch;

  // If mostly ASCII already, use directly
  const trimmed = rawTitle.trim();
  if (/^[a-zA-Z0-9\s\-_.,]+$/.test(trimmed)) return trimmed;

  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(trimmed)}&langpair=el|en`;
  const data = await fetchJsonWithTimeout<{
    responseStatus?: number;
    responseData?: { translatedText?: string };
  }>(url, 2600);

  const translated = data?.responseData?.translatedText?.trim();
  if (translated && translated.length > 0 && translated.length <= 60) {
    return translated;
  }
  return trimmed;
}

function isUsablePhotoUrl(url: string | undefined): url is string {
  if (!url) return false;
  if (!url.startsWith('https://')) return false;
  if (url.length > PRODUCT_CONSTRAINTS.imageMaxLength) return false;
  const lower = url.toLowerCase();
  if (
    lower.endsWith('.svg') ||
    lower.includes('.svg/') ||
    lower.endsWith('.pdf') ||
    lower.includes('flag_of_') ||
    lower.includes('map_of_') ||
    lower.includes('commons-logo') ||
    lower.includes('icon')
  ) {
    return false;
  }
  return true;
}

async function searchWikipediaPhotos(term: string, lang: 'en' | 'el'): Promise<string[]> {
  const url =
    `https://${lang}.wikipedia.org/w/api.php?action=query` +
    `&generator=search&gsrsearch=${encodeURIComponent(term)}&gsrlimit=6` +
    `&prop=pageimages&pithumbsize=480&pilicense=any&format=json&origin=*`;

  const data = await fetchJsonWithTimeout<{
    query?: { pages?: Record<string, { index?: number; thumbnail?: { source?: string } }> };
  }>(url, 4200);

  const pages = Object.values(data?.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );
  return pages
    .map((p) => p.thumbnail?.source)
    .filter(isUsablePhotoUrl);
}

async function searchWikimediaCommonsPhotos(term: string): Promise<string[]> {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query` +
    `&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(`${term} filetype:bitmap`)}&gsrlimit=10` +
    `&prop=imageinfo&iiprop=url|mime|size&iiurlwidth=480&format=json&origin=*`;

  const data = await fetchJsonWithTimeout<{
    query?: {
      pages?: Record<
        string,
        {
          index?: number;
          imageinfo?: Array<{ thumburl?: string; url?: string; mime?: string }>;
        }
      >;
    };
  }>(url, 4500);

  const pages = Object.values(data?.query?.pages ?? {}).sort(
    (a, b) => (a.index ?? 99) - (b.index ?? 99)
  );
  const urls: string[] = [];
  for (const page of pages) {
    const info = page.imageinfo?.[0];
    if (!info) continue;
    const mime = info.mime || '';
    if (!mime.startsWith('image/') || mime === 'image/svg+xml' || mime === 'image/tiff') continue;
    const candidate = info.thumburl || info.url;
    if (isUsablePhotoUrl(candidate)) {
      urls.push(candidate);
    }
  }
  return urls;
}

async function searchOpenFoodFactsPhotos(term: string): Promise<string[]> {
  const url =
    `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(term)}` +
    `&search_simple=1&action=process&json=1&page_size=6&fields=image_front_small_url,image_small_url`;

  const data = await fetchJsonWithTimeout<{
    products?: Array<{ image_front_small_url?: string; image_small_url?: string }>;
  }>(url, 4200);

  const urls: string[] = [];
  for (const item of data?.products ?? []) {
    const candidate = item.image_front_small_url || item.image_small_url;
    if (isUsablePhotoUrl(candidate)) {
      urls.push(candidate);
    }
  }
  return urls;
}

export async function findProductPhotosForTitle(rawTitle: string): Promise<string[]> {
  const trimmed = rawTitle.trim();
  if (trimmed.length < 2) return [];

  const englishTerm = await translateGreekTermToEnglish(trimmed);
  const [wikiEn, wikiEl, commons, off] = await Promise.all([
    searchWikipediaPhotos(englishTerm, 'en'),
    englishTerm !== trimmed ? searchWikipediaPhotos(trimmed, 'el') : Promise.resolve([]),
    searchWikimediaCommonsPhotos(englishTerm),
    searchOpenFoodFactsPhotos(englishTerm),
  ]);

  const seen = new Set<string>();
  const combined: string[] = [];
  for (const url of [...wikiEn, ...wikiEl, ...off, ...commons]) {
    if (!seen.has(url)) {
      seen.add(url);
      combined.push(url);
    }
    if (combined.length >= 8) break;
  }
  return combined;
}
