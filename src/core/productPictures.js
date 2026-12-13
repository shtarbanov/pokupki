/* Product pictures: the generic picture a product without a photo shows, found from its name
   (PICTURES_BY_NAME), else from its subcategory and category (PICTURES_BY_CATEGORY), in English or
   Korean. Each picture is a file in img/ (Microsoft Fluent Emoji 3D, MIT licence) and a group, which
   colors the card's background. With no match, the card shows the name's first letter. */
// @ts-check
/** @import { Product } from './shelf.js' */

/** @typedef {{ file: string, group: string }} Picture */

/** Each row: a pattern (a regular expression, matched ignoring case), a file in img/ and a group.
    @type {[string, string, string][]} */
const PICTURES_BY_NAME_SOURCE = [
  ['\\btoilet|\\btissue|\\bpaper towel|키친타월|휴지|화장지|물티슈|\\bwipes', 'Scroll', 'clean'],
  ['\\bmilk|우유|두유|\\byog(h)?urt|요거트|요구르트', 'Milk', 'food'],
  ['\\begg|계란|달걀', 'Egg', 'food'],
  ['\\bbread|\\btoast|빵|식빵|\\bbagel', 'Croissant', 'food'],
  ['\\bcoffee|커피|원두|캡슐', 'Coffee', 'food'],
  ['\\btea\\b|녹차|홍차|티백', 'Leaf', 'food'],
  ['\\bjuice|주스|\\bsoda|\\bcola|콜라|사이다|탄산', 'CupSoda', 'food'],
  ['\\bwater|생수|삼다수|물\\b', 'GlassWater', 'food'],
  ['\\bbeer|맥주', 'Beer', 'food'],
  ['\\bwine|와인|\\bsoju|소주', 'Wine', 'food'],
  ['\\brice\\b|쌀|햇반|즉석밥|\\bcereal|시리얼|그래놀라|\\bflour|밀가루', 'Wheat', 'food'],
  [
    '\\bramen|\\bramyeon|\\bnoodle|라면|국수|파스타|\\bpasta|\\bspaghetti|\\bsoup|국',
    'Soup',
    'food'
  ],
  ['\\bapple|\\bpineapple|사과|\\bfruit|과일', 'Apple', 'food'],
  ['\\bbanana|바나나', 'Banana', 'food'],
  ['\\bstrawberr|딸기|\\bcherr|체리', 'Cherry', 'food'],
  ['\\borange|귤|오렌지|\\blemon|레몬', 'Citrus', 'food'],
  ['\\bgrape|포도', 'Grape', 'food'],
  [
    '\\bkimchi|김치|\\bvegetable|\\bveg|채소|야채|상추|양배추|\\btomato|토마토|\\bsalad|샐러드',
    'Salad',
    'food'
  ],
  ['\\bonion|양파|\\bgarlic|마늘|\\bpotato|감자|\\bcarrot|당근', 'Carrot', 'food'],
  ['\\bchicken|닭', 'Drumstick', 'food'],
  ['\\bbeef|\\bpork|\\bmeat|고기|소고기|돼지|\\bham|\\bbacon|햄', 'Beef', 'food'],
  ['\\bfish|\\bsalmon|\\btuna|생선|연어|참치', 'Fish', 'food'],
  ['\\bolive|\\boils?\\b|기름|식용유|참기름|들기름|\\bhoney|꿀', 'Droplet', 'food'],
  ['\\bsnack|\\bchips|\\bcookie|과자|쿠키', 'Cookie', 'food'],
  ['\\bchocolate|초콜릿|\\bcandy|사탕|\\bsugar\\b|설탕', 'Candy', 'food'],
  ['\\bnuts?\\b|\\balmond|\\bpeanut|견과|아몬드', 'Nut', 'food'],
  [
    '\\bcheese|치즈|\\bbutter|버터|\\btofu|두부|\\bsauce|\\bketchup|\\bsoy|간장|고추장|된장|소스|\\bsalt\\b|소금',
    'Utensils',
    'food'
  ],
  [
    '\\bshampoo|\\bconditioner|샴푸|린스|컨디셔너|트리트먼트|\\bbody ?wash|바디워시|\\bshower',
    'ShowerHead',
    'personal'
  ],
  ['\\bdish ?soap|\\bdish ?wash|주방세제|퐁퐁', 'Droplets', 'clean'],
  ['\\bsoap|\\bhand ?wash|비누|핸드워시', 'Droplets', 'personal'],
  ['\\blotion|\\bcream|\\bmoistur|크림|로션|수분|\\bdeodorant|데오드란트', 'Droplets', 'personal'],
  ['\\bsunscreen|\\bsunblock|선크림|선블록', 'Sun', 'personal'],
  ['\\btoothpaste|치약|\\btoothbrush|칫솔|\\bfloss|치실|가글|\\bmouthwash', 'Smile', 'personal'],
  ['\\brazor|\\bshav|면도', 'Scissors', 'personal'],
  ['\\bmakeup|\\blipstick|\\bmascara|화장품|립스틱|파운데이션', 'Brush', 'personal'],
  ['\\bperfume|향수', 'Flower2', 'personal'],
  ['\\bcotton|화장솜|면봉', 'Cloud', 'personal'],
  ['\\bcontact lens|렌즈', 'Eye', 'personal'],
  ['\\bdetergent|\\blaundry|\\bsoftener|세제|섬유유연제|유연제', 'WashingMachine', 'clean'],
  [
    '\\bsponge|\\bscrub|수세미|\\bbleach|\\bcleaner|\\bspray|락스|세정제|클리너|\\bdish|설거지',
    'SprayCan',
    'clean'
  ],
  ['\\btrash|\\bgarbage|\\bbin bag|쓰레기|종량제', 'Trash2', 'clean'],
  [
    '\\bvitamin|\\bsupplement|\\bomega|\\bprobiotic|비타민|영양제|유산균|오메가|\\bmedicine|\\bpill|\\bpainkiller|약\\b|진통제|감기약',
    'Pill',
    'health'
  ],
  ['\\bbandage|\\bplaster|밴드|반창고', 'Bandage', 'health'],
  ['\\bmasks?\\b(?! ?tape)|마스크', 'Shield', 'health'],
  ['\\bdiaper|기저귀|\\bbaby|아기|분유', 'Baby', 'home'],
  ['\\bdog|강아지|사료', 'Dog', 'home'],
  ['\\bcat\\b|고양이|모래|\\blitter', 'Cat', 'home'],
  ['\\bpets?\\b|반려', 'PawPrint', 'home'],
  ['\\bbatter[yi]|건전지|배터리', 'BatteryFull', 'home'],
  ['\\bbulb|\\blights?\\b|\\bflashlight|전구|조명', 'Lightbulb', 'home'],
  ['\\bcharger|\\bcable|\\badapter|\\bplug|충전기|케이블|어댑터', 'Plug', 'home'],
  ['\\bfilter|필터', 'Filter', 'home'],
  ['\\bcandle|캔들', 'Flame', 'home'],
  ['\\bplant|화분|식물', 'Sprout', 'home'],
  ['\\bsofa|\\bcouch|소파', 'Sofa', 'home'],
  ['\\bbeds?\\b|\\bbedding|\\bmattress|\\bpillow|\\bduvet|침대|매트리스|베개|이불', 'Bed', 'home'],
  ['\\bchair|의자', 'Armchair', 'home'],
  ['\\blamp|램프|\\bdesk|\\btable|책상|식탁', 'Lamp', 'home'],
  ['\\bcurtain|커튼|\\bblind', 'Blinds', 'home'],
  ['\\btowel|수건|\\bbath|욕조', 'Bath', 'home'],
  [
    '\\bpans?\\b|\\bpots?\\b|\\bfrying|냄비|프라이팬|\\bknife|칼|\\bplate|\\bbowl|접시|그릇',
    'CookingPot',
    'home'
  ],
  ['\\bcups?\\b|\\bmugs?\\b|컵', 'Coffee', 'home'],
  ['\\bsuitcase|\\bluggage|캐리어|여행가방', 'Luggage', 'travel'],
  ['\\bpassport|여권', 'IdCard', 'travel'],
  ['\\bsock|양말|\\bshoe|신발', 'Footprints', 'travel'],
  ['\\bshirt|\\bt-shirt|셔츠|티셔츠|\\bcloth|옷', 'Shirt', 'travel'],
  ['\\bumbrella|우산', 'Umbrella', 'travel'],
  ['\\bpens?\\b|\\bpencil|볼펜|연필', 'Pen', 'home'],
  ['\\bnotebook|\\bpaper|노트|종이|\\ba4', 'Notebook', 'home'],
  ['\\btape\\b|테이프|\\bbox|박스', 'Package', 'home']
];
/** @type {[string, string, string][]} */
const PICTURES_BY_CATEGORY_SOURCE = [
  ['food|drink|식품|음식', 'ShoppingBasket', 'food'],
  ['clean|청소', 'SprayCan', 'clean'],
  ['personal|self|hair|skin|body|mouth|teeth|미용', 'Droplets', 'personal'],
  ['health|건강', 'Pill', 'health'],
  ['kitchen|주방', 'CookingPot', 'home'],
  ['bath|욕실', 'Bath', 'home'],
  ['furniture|가구', 'Sofa', 'home'],
  ['bedroom|침실', 'Bed', 'home'],
  ['electronic|전자', 'Plug', 'home'],
  ['decor|장식', 'Lamp', 'home'],
  ['cloth|옷', 'Shirt', 'travel'],
  ['toiletr', 'ShowerHead', 'personal'],
  ['document|서류', 'IdCard', 'travel'],
  ['gear|장비|camp', 'Backpack', 'travel'],
  ['pet|반려', 'PawPrint', 'home'],
  ['baby|아기', 'Baby', 'home'],
  ['car|자동차', 'Car', 'home']
];
/** @param {[string, string, string][]} rows @returns {[RegExp, string, string][]} */
const compiled = rows =>
  rows.map(([pattern, file, group]) => [new RegExp(pattern, 'i'), file, group]);
export const PICTURES_BY_NAME = compiled(PICTURES_BY_NAME_SOURCE);
export const PICTURES_BY_CATEGORY = compiled(PICTURES_BY_CATEGORY_SOURCE);

/** The generic picture for a product, or null for none (its first letter is shown).
    @param {Product} product @returns {Picture | null} */
export function pictureFor(product) {
  const name = (product.name || '').toLowerCase(),
    category = ((product.sub || '') + ' ' + (product.cat || '')).toLowerCase();
  const hit =
    PICTURES_BY_NAME.find(([pattern]) => pattern.test(name)) ||
    PICTURES_BY_CATEGORY.find(([pattern]) => pattern.test(category));
  return hit ? { file: hit[1], group: hit[2] } : null;
}

/** The first letter of a product's name, capitalized ('?' for none). @param {Product} product */
export const initialOf = product => (product.name || '?').trim()[0]?.toUpperCase() || '?';
