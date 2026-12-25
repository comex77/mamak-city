import type {
  CustomerArchetype,
  DishCategory,
  DishDef,
  EventType,
  FloorThemeId,
  FurnitureDef,
  IngredientDef,
  IngredientId,
  QuestDef,
  StaffCandidate,
} from './types';

export const INGREDIENTS: Record<IngredientId, IngredientDef> = {
  santan: {
    id: 'santan',
    name: 'Santan Segar',
    malaySub: 'Fresh Coconut Milk',
    emoji: '🥥',
    color: '#F5EFE6',
    buyPrice: 18,
  },
  sambal: {
    id: 'sambal',
    name: 'Sambal Tumis',
    malaySub: 'Spicy Chili Paste',
    emoji: '🌶️',
    color: '#D93829',
    buyPrice: 20,
  },
  tepung: {
    id: 'tepung',
    name: 'Tepung & Minyak',
    malaySub: 'Flour & Ghee',
    emoji: '🫓',
    color: '#E7C186',
    buyPrice: 15,
  },
  daun_teh: {
    id: 'daun_teh',
    name: 'Daun Teh & Kopi',
    malaySub: 'Ceylon Tea & Kopi',
    emoji: '🫖',
    color: '#A56336',
    buyPrice: 16,
  },
  gula_melaka: {
    id: 'gula_melaka',
    name: 'Gula Melaka',
    malaySub: 'Palm Sugar & Pandan',
    emoji: '🍯',
    color: '#8B4513',
    buyPrice: 22,
  },
  ayam_rempah: {
    id: 'ayam_rempah',
    name: 'Ayam & Rempah',
    malaySub: 'Spiced Chicken & Curry',
    emoji: '🍗',
    color: '#C86D2D',
    buyPrice: 28,
  },
};

export const INGREDIENT_LIST: IngredientDef[] = Object.values(INGREDIENTS);

export const CATEGORY_LABELS: Record<DishCategory, { title: string; emoji: string; sub: string }> = {
  starter: { title: 'Starter & Snack', emoji: '🫓', sub: 'Kudap-kudapan' },
  main: { title: 'Main Dish', emoji: '🍛', sub: 'Hidangan Utama' },
  dessert: { title: 'Dessert & Toast', emoji: '🍧', sub: 'Pencuci Mulut' },
  drink: { title: 'Drinks', emoji: '🧋', sub: 'Minuman Kaw' },
};

export const DISHES: DishDef[] = [
  // STARTERS
  {
    id: 'roti_canai',
    name: 'Roti Canai Banjir',
    category: 'starter',
    emoji: '🫓',
    accentColor: '#E8A84C',
    plateColor: '#FFF7E8',
    basePrice: 6,
    baseXp: 5,
    cookTime: 3.4,
    unlockLevel: 1,
    unlockCost: 0,
    flavorText: 'Flaky hand-tossed flatbread drenched in dhal & sambal.',
    ingredients: { tepung: 2, sambal: 1 },
  },
  {
    id: 'keropok_lekor',
    name: 'Keropok Lekor',
    category: 'starter',
    emoji: '🍤',
    accentColor: '#C8783A',
    plateColor: '#FDEBD0',
    basePrice: 9,
    baseXp: 7,
    cookTime: 3.8,
    unlockLevel: 2,
    unlockCost: 85,
    flavorText: 'Crispy Terengganu fish crackers with sweet chili dip.',
    ingredients: { tepung: 2, sambal: 2 },
  },
  {
    id: 'karipap_pusing',
    name: 'Karipap Pusing',
    category: 'starter',
    emoji: '🥟',
    accentColor: '#D98E32',
    plateColor: '#FFF3D6',
    basePrice: 12,
    baseXp: 9,
    cookTime: 4.1,
    unlockLevel: 4,
    unlockCost: 190,
    flavorText: 'Spiral flaky pastry stuffed with spiced curry potato.',
    ingredients: { tepung: 2, ayam_rempah: 2 },
  },
  {
    id: 'satay_ayam',
    name: 'Satay Ayam Kajang',
    category: 'starter',
    emoji: '🍢',
    accentColor: '#B84A24',
    plateColor: '#E5F2D9',
    basePrice: 18,
    baseXp: 13,
    cookTime: 4.8,
    unlockLevel: 6,
    unlockCost: 380,
    flavorText: 'Charcoal-grilled skewers with chunky peanut kuah & ketupat.',
    ingredients: { ayam_rempah: 3, gula_melaka: 2 },
  },

  // MAINS
  {
    id: 'nasi_lemak',
    name: 'Nasi Lemak Bungkus',
    category: 'main',
    emoji: '🍛',
    accentColor: '#D4382A',
    plateColor: '#5B8C4A',
    basePrice: 10,
    baseXp: 8,
    cookTime: 4.2,
    unlockLevel: 1,
    unlockCost: 0,
    flavorText: 'Fragrant santan rice wrapped in banana leaf with ikan bilis.',
    ingredients: { santan: 2, sambal: 2 },
  },
  {
    id: 'maggi_goreng',
    name: 'Maggi Goreng Mamak',
    category: 'main',
    emoji: '🍜',
    accentColor: '#D95D24',
    plateColor: '#FFF4E2',
    basePrice: 14,
    baseXp: 10,
    cookTime: 4.0,
    unlockLevel: 2,
    unlockCost: 110,
    flavorText: 'Wok-fried noodles with tauhu, sawi, egg & lime squeeze.',
    ingredients: { tepung: 2, sambal: 2, ayam_rempah: 1 },
  },
  {
    id: 'char_kway_teow',
    name: 'Char Kway Teow',
    category: 'main',
    emoji: '🥘',
    accentColor: '#8B3E22',
    plateColor: '#F3EAD8',
    basePrice: 19,
    baseXp: 14,
    cookTime: 4.6,
    unlockLevel: 3,
    unlockCost: 220,
    flavorText: 'Smoky wok-hei flat noodles with prawns, chives & cockles.',
    ingredients: { sambal: 2, ayam_rempah: 2, tepung: 2 },
  },
  {
    id: 'nasi_kandar',
    name: 'Nasi Kandar Kuah Banjir',
    category: 'main',
    emoji: '🍗',
    accentColor: '#B5421D',
    plateColor: '#FDF0D5',
    basePrice: 26,
    baseXp: 19,
    cookTime: 5.2,
    unlockLevel: 5,
    unlockCost: 420,
    flavorText: 'Ayam goreng berempah flooded with 5 legendary Penang curries.',
    ingredients: { ayam_rempah: 3, santan: 2, sambal: 2 },
  },

  // DESSERTS
  {
    id: 'cendol',
    name: 'Cendol Gula Melaka',
    category: 'dessert',
    emoji: '🍧',
    accentColor: '#4E9F58',
    plateColor: '#EBF8EE',
    basePrice: 8,
    baseXp: 6,
    cookTime: 3.1,
    unlockLevel: 1,
    unlockCost: 0,
    flavorText: 'Shaved ice, pandan jelly, creamy santan & rich gula melaka.',
    ingredients: { santan: 2, gula_melaka: 2 },
  },
  {
    id: 'kaya_toast',
    name: 'Kaya Butter Toast',
    category: 'dessert',
    emoji: '🍞',
    accentColor: '#D49A45',
    plateColor: '#F6EFE4',
    basePrice: 11,
    baseXp: 8,
    cookTime: 3.0,
    unlockLevel: 2,
    unlockCost: 95,
    flavorText: 'Charcoal-toasted roti kahwin with cold salted butter & kaya.',
    ingredients: { tepung: 2, santan: 1, gula_melaka: 1 },
  },
  {
    id: 'ais_kacang',
    name: 'Ais Kacang (ABC)',
    category: 'dessert',
    emoji: '🍨',
    accentColor: '#E55B7E',
    plateColor: '#FFEBF0',
    basePrice: 15,
    baseXp: 11,
    cookTime: 3.5,
    unlockLevel: 4,
    unlockCost: 210,
    flavorText: 'Colorful ice mountain with red beans, sweet corn & rose syrup.',
    ingredients: { gula_melaka: 2, santan: 2 },
  },
  {
    id: 'pisang_goreng',
    name: 'Pisang Goreng Cheese',
    category: 'dessert',
    emoji: '🍌',
    accentColor: '#E9B93B',
    plateColor: '#FFF7D6',
    basePrice: 19,
    baseXp: 14,
    cookTime: 3.9,
    unlockLevel: 6,
    unlockCost: 340,
    flavorText: 'Golden crunchy banana fritters topped with cheese & chocolate.',
    ingredients: { tepung: 3, gula_melaka: 2 },
  },

  // DRINKS
  {
    id: 'teh_tarik',
    name: 'Teh Tarik Kaw',
    category: 'drink',
    emoji: '🧋',
    accentColor: '#B86E35',
    plateColor: '#F5E6D3',
    basePrice: 5,
    baseXp: 4,
    cookTime: 2.4,
    unlockLevel: 1,
    unlockCost: 0,
    flavorText: 'Pulled high for maximum frothy foam. Malaysia’s national fuel.',
    ingredients: { daun_teh: 2, gula_melaka: 1 },
  },
  {
    id: 'kopi_o',
    name: 'Kopi O Kaw',
    category: 'drink',
    emoji: '☕',
    accentColor: '#4A2B1D',
    plateColor: '#ECE0D1',
    basePrice: 7,
    baseXp: 6,
    cookTime: 2.3,
    unlockLevel: 2,
    unlockCost: 75,
    flavorText: 'Bold sock-brewed Hainanese dark roast with caramelized aroma.',
    ingredients: { daun_teh: 3 },
  },
  {
    id: 'sirap_bandung',
    name: 'Sirap Bandung Cincau',
    category: 'drink',
    emoji: '🥤',
    accentColor: '#F0759A',
    plateColor: '#FFE8F0',
    basePrice: 10,
    baseXp: 8,
    cookTime: 2.6,
    unlockLevel: 3,
    unlockCost: 150,
    flavorText: 'Chilled rose milk drink packed with silky grass jelly cubes.',
    ingredients: { santan: 2, gula_melaka: 2 },
  },
  {
    id: 'milo_dinosaur',
    name: 'Milo Dinosaur',
    category: 'drink',
    emoji: '🍫',
    accentColor: '#5B3420',
    plateColor: '#EDE1D5',
    basePrice: 14,
    baseXp: 11,
    cookTime: 2.8,
    unlockLevel: 5,
    unlockCost: 260,
    flavorText: 'Iced malted chocolate topped with a shameless mountain of Milo.',
    ingredients: { daun_teh: 3, gula_melaka: 2 },
  },
];

export const DISH_MAP: Record<string, DishDef> = Object.fromEntries(
  DISHES.map((d) => [d.id, d])
);

export function getDishPrice(dishId: string, level: number): number {
  const dish = DISH_MAP[dishId];
  if (!dish) return 5;
  return Math.round(dish.basePrice * (1 + (level - 1) * 0.28));
}

export function getDishXp(dishId: string, level: number): number {
  const dish = DISH_MAP[dishId];
  if (!dish) return 4;
  return Math.round(dish.baseXp * (1 + (level - 1) * 0.2));
}

export function getDishUpgradeCost(dishId: string, currentLevel: number): {
  rm: number;
  ingredients: Partial<Record<IngredientId, number>>;
} {
  const dish = DISH_MAP[dishId];
  const rm = Math.round((dish ? dish.basePrice : 8) * (4 + currentLevel * 3));
  const scaled: Partial<Record<IngredientId, number>> = {};
  if (dish) {
    for (const [key, qty] of Object.entries(dish.ingredients)) {
      scaled[key as IngredientId] = Math.max(1, Math.round((qty ?? 1) * (1 + (currentLevel - 1) * 0.45)));
    }
  }
  return { rm, ingredients: scaled };
}

export const FURNITURE: FurnitureDef[] = [
  // KITCHEN
  {
    id: 'wok_stove',
    name: 'Dapur Kuali',
    malaySub: 'Classic Wok Stove',
    category: 'kitchen',
    cost: 65,
    unlockLevel: 1,
    popularity: 0.4,
    walkable: false,
    cookSpeedBonus: 1.0,
    description: 'Reliable cast-iron wok station. Tap while cooking for Wok Hei boost!',
  },
  {
    id: 'roti_griddle',
    name: 'Kuali Roti Canai',
    malaySub: 'Flat Tawa Griddle',
    category: 'kitchen',
    cost: 175,
    unlockLevel: 2,
    popularity: 1.2,
    walkable: false,
    cookSpeedBonus: 1.35,
    description: 'Cooks 35% faster with sizzling roti-flipping speed.',
    badge: '+35% Speed',
  },
  {
    id: 'teh_station',
    name: 'Stesen Teh Tarik Pro',
    malaySub: 'Master Mamak Counter',
    category: 'kitchen',
    cost: 360,
    unlockLevel: 4,
    popularity: 2.5,
    walkable: false,
    cookSpeedBonus: 1.7,
    description: 'Twin brass boilers & wok burner. Cooks 70% faster!',
    badge: '+70% Speed',
  },

  // DINING
  {
    id: 'plastic_table',
    name: 'Meja Plastik Mamak',
    malaySub: 'Classic Mamak Table',
    category: 'dining',
    cost: 35,
    unlockLevel: 1,
    popularity: 0.3,
    walkable: false,
    description: 'Place chairs next to this table so customers can dine.',
  },
  {
    id: 'marble_table',
    name: 'Meja Marmar Kopitiam',
    malaySub: 'Heritage Marble Table',
    category: 'dining',
    cost: 95,
    unlockLevel: 2,
    popularity: 1.6,
    walkable: false,
    description: 'Vintage round white marble table with dark teak legs. +Popularity!',
    badge: '+1.6★ Pop',
  },
  {
    id: 'plastic_chair',
    name: 'Kerusi Plastik Merah',
    malaySub: 'Classic Red Chair',
    category: 'dining',
    cost: 20,
    unlockLevel: 1,
    popularity: 0.2,
    walkable: true,
    description: 'Put adjacent to any table to add a customer seat.',
  },
  {
    id: 'kopitiam_chair',
    name: 'Kerusi Kayu Kopitiam',
    malaySub: 'Bentwood Heritage Chair',
    category: 'dining',
    cost: 55,
    unlockLevel: 2,
    popularity: 0.9,
    walkable: true,
    description: 'Cozy vintage wooden chair that customers adore.',
    badge: '+0.9★ Pop',
  },

  // UTILITY
  {
    id: 'toilet',
    name: 'Tandas Pelanggan',
    malaySub: 'Customer Restroom',
    category: 'utility',
    cost: 90,
    unlockLevel: 1,
    popularity: 0.8,
    walkable: false,
    description: 'Customers need a clean toilet! Keep it sparkling to protect Popularity.',
  },
  {
    id: 'staff_bench',
    name: 'Bangku Staf',
    malaySub: 'Staff Rest Bench',
    category: 'utility',
    cost: 60,
    unlockLevel: 1,
    popularity: 0.3,
    walkable: true,
    description: 'Tired staff automatically sit here to recharge stamina.',
  },

  // DECOR
  {
    id: 'stand_fan',
    name: 'Kipas Angin',
    malaySub: 'Spinning Stand Fan',
    category: 'decor',
    cost: 65,
    unlockLevel: 1,
    popularity: 1.5,
    walkable: false,
    description: 'Keeps the shop breezy during hot Malaysian afternoons.',
    badge: '+1.5★ Pop',
  },
  {
    id: 'bougainvillea',
    name: 'Pokok Bunga Kertas',
    malaySub: 'Potted Bougainvillea',
    category: 'decor',
    cost: 80,
    unlockLevel: 1,
    popularity: 1.9,
    walkable: false,
    description: 'Vibrant magenta Malaysian blooms in a terracotta pot.',
    badge: '+1.9★ Pop',
  },
  {
    id: 'bola_tv',
    name: 'TV Skrin Besar (Bola)',
    malaySub: 'Big Screen Match TV',
    category: 'decor',
    cost: 220,
    unlockLevel: 2,
    popularity: 4.2,
    walkable: false,
    description: 'Essential Mamak centerpiece! Huge crowd boost during Late-Night Bola!',
    badge: '+4.2★ Pop',
  },
  {
    id: 'neon_sign',
    name: 'Lampu Neon "24 JAM"',
    malaySub: 'Retro Mamak Sign',
    category: 'decor',
    cost: 165,
    unlockLevel: 3,
    popularity: 3.4,
    walkable: false,
    description: 'Warm glowing signage that pulls in supper crowds from down the street.',
    badge: '+3.4★ Pop',
  },
  {
    id: 'cashier_cat',
    name: 'Kaunter & Kucing Ong',
    malaySub: 'Lucky Cat Cashier',
    category: 'decor',
    cost: 290,
    unlockLevel: 3,
    popularity: 5.0,
    walkable: false,
    description: 'Waving golden lucky cat at a classic wooden kopitiam cashier counter.',
    badge: '+5.0★ Pop',
  },
];

export const FURNITURE_MAP: Record<string, FurnitureDef> = Object.fromEntries(
  FURNITURE.map((f) => [f.id, f])
);

export const FLOOR_THEMES: Array<{
  id: FloorThemeId;
  name: string;
  cost: number;
  tileA: string;
  tileB: string;
  wallTop: string;
  wallBottom: string;
}> = [
  {
    id: 'kopitiam_jade',
    name: 'Kopitiam Jade & Cream',
    cost: 0,
    tileA: '#F4ECDC',
    tileB: '#DFECDD',
    wallTop: '#FAF0D7',
    wallBottom: '#5B9A8B',
  },
  {
    id: 'mamak_terracotta',
    name: 'Mamak Terracotta',
    cost: 120,
    tileA: '#F5E5CF',
    tileB: '#E7C5A8',
    wallTop: '#FFF2DC',
    wallBottom: '#C05A3F',
  },
  {
    id: 'heritage_mosaic',
    name: 'Penang Peranakan',
    cost: 240,
    tileA: '#F6EEDF',
    tileB: '#D1E7EA',
    wallTop: '#FCEFD8',
    wallBottom: '#2F7D87',
  },
  {
    id: 'night_bistro',
    name: 'Bangsar Late-Night',
    cost: 380,
    tileA: '#E9DFCE',
    tileB: '#D2C2AE',
    wallTop: '#F3DFC1',
    wallBottom: '#3D5A52',
  },
];

export const FLOOR_THEME_MAP = Object.fromEntries(FLOOR_THEMES.map((t) => [t.id, t]));

export const STAFF_CANDIDATES: StaffCandidate[] = [
  {
    id: 'abang_ali',
    name: 'Abang Ali',
    nickname: 'Wok Master',
    hireCost: 0,
    unlockLevel: 1,
    defaultRole: 'chef',
    skinColor: '#C68B59',
    hairColor: '#1E1A18',
    shirtColor: '#C83E2B',
    speedBonus: 1.05,
    quote: 'Api besar sikit, baru ada wok hei!',
  },
  {
    id: 'kak_siti',
    name: 'Kak Siti',
    nickname: 'Speedy Server',
    hireCost: 0,
    unlockLevel: 1,
    defaultRole: 'waiter',
    skinColor: '#D49A6A',
    hairColor: '#2A1D18',
    shirtColor: '#2E7D6F',
    speedBonus: 1.08,
    quote: 'Order datang boss! Jangan risau!',
  },
  {
    id: 'muthu',
    name: 'Bro Muthu',
    nickname: 'Sparkle Crew',
    hireCost: 95,
    unlockLevel: 1,
    defaultRole: 'cleaner',
    skinColor: '#8D5524',
    hairColor: '#171515',
    shirtColor: '#D9822B',
    speedBonus: 1.12,
    quote: 'Meja kilat, tandas wangi, boss happy!',
  },
  {
    id: 'ah_chong',
    name: 'Uncle Ah Chong',
    nickname: 'Kopi Legend',
    hireCost: 185,
    unlockLevel: 2,
    defaultRole: 'chef',
    skinColor: '#F0C8A0',
    hairColor: '#5B5B5B',
    shirtColor: '#3B6E8C',
    speedBonus: 1.18,
    quote: '30 tahun bancuh kopi, semua orang puji!',
  },
  {
    id: 'mei_ling',
    name: 'Mei Ling',
    nickname: 'Tray Acrobat',
    hireCost: 260,
    unlockLevel: 3,
    defaultRole: 'waiter',
    skinColor: '#F4CEAB',
    hairColor: '#241B17',
    shirtColor: '#C94B6D',
    speedBonus: 1.22,
    quote: 'Can carry 4 Teh Tarik without spilling a drop!',
  },
  {
    id: 'raju',
    name: 'Raju Roti',
    nickname: 'Tebal & Nipis Pro',
    hireCost: 390,
    unlockLevel: 4,
    defaultRole: 'chef',
    skinColor: '#7A4924',
    hairColor: '#141414',
    shirtColor: '#A63D40',
    speedBonus: 1.28,
    quote: 'Tebar roti sampai terbang ke siling!',
  },
  {
    id: 'fatin',
    name: 'Fatin',
    nickname: 'Hospitality Star',
    hireCost: 520,
    unlockLevel: 5,
    defaultRole: 'waiter',
    skinColor: '#D8A274',
    hairColor: '#2B1F1B',
    shirtColor: '#4E8B63',
    speedBonus: 1.32,
    quote: 'Senyum dulu, tip pun naik!',
  },
  {
    id: 'daniel',
    name: 'Daniel',
    nickname: 'Turbo Cleaner',
    hireCost: 680,
    unlockLevel: 6,
    defaultRole: 'cleaner',
    skinColor: '#E5B88B',
    hairColor: '#2B221D',
    shirtColor: '#35667B',
    speedBonus: 1.35,
    quote: 'Zero dirty plates on my watch, lah!',
  },
];

export const CUSTOMER_ARCHETYPES: Record<
  CustomerArchetype,
  {
    names: string[];
    skinColors: string[];
    hairColors: string[];
    shirtColors: string[];
    orderLines: string[];
    happyLines: string[];
    impatientLines: string[];
    tipBonus: number;
    isVip?: boolean;
  }
> = {
  uncle: {
    names: ['Uncle Tan', 'Pak Mat', 'Uncle Bala', 'Pak Cik Hamid'],
    skinColors: ['#E8BA92', '#C48A5A', '#8D5524'],
    hairColors: ['#6F6F6F', '#2C2826', '#9A9A9A'],
    shirtColors: ['#E6D5B8', '#7FA99B', '#98B4D4', '#C9B393'],
    orderLines: ['Boss, satu cepat ya!', 'Kasi kaw sikit boss!', 'Lama tak makan sini!'],
    happyLines: ['Sedap gila lah!', 'Mantap boss!', 'Confirm datang lagi!'],
    impatientLines: ['Aiyo, lama lagi ka?', 'Perut sudah bunyi ni...'],
    tipBonus: 1.1,
  },
  aunty: {
    names: ['Aunty Lim', 'Mak Cik Timah', 'Aunty Devi', 'Kak Ros'],
    skinColors: ['#F0C49E', '#C98F60', '#965D32'],
    hairColors: ['#26201D', '#5E534D'],
    shirtColors: ['#D97A8B', '#E59A5C', '#5CA4A9', '#8E7AB5'],
    orderLines: ['Kurang manis ya dik!', 'Tambah kuah sikit!', 'Boleh cepat sikit?'],
    happyLines: ['Wah, sangat sedap!', 'Best in town!', 'Murah & berbaloi!'],
    impatientLines: ['Haiya, so slow today!', 'Where is my food?'],
    tipBonus: 1.15,
  },
  rider: {
    names: ['Abang Hakim', 'Bro Faizal', 'Zul Rider', 'Aiman'],
    skinColors: ['#C58B5B', '#AE7345', '#D8A275'],
    hairColors: ['#1C1918'],
    shirtColors: ['#2CA048', '#E04F5F', '#F29F05'],
    orderLines: ['Boss, tapau makan cepat!', 'Lapar teruk ni boss!', 'Satu kaw, settle!'],
    happyLines: ['Padu beb!', 'Steady bossku!', 'Cukup power!'],
    impatientLines: ['Ada order masuk ni boss...', 'Cepat sikit bro!'],
    tipBonus: 1.05,
  },
  student: {
    names: ['Aina', 'Jason', 'Priya', 'Syafiq', 'Chloe'],
    skinColors: ['#F2CA9F', '#D49A6A', '#9A6136'],
    hairColors: ['#1D1A19', '#4A3123'],
    shirtColors: ['#4F86C6', '#E58A4E', '#57A773', '#E06D7A'],
    orderLines: ['Boss, wifi password apa?', 'Satu order pls!', 'Lepak kejap boss!'],
    happyLines: ['10/10 would lepak again!', 'Layan habis!', 'Syoknya!'],
    impatientLines: ['Class starting soon...', 'Lapar gila weh!'],
    tipBonus: 1.0,
  },
  office: {
    names: ['Farah', 'Marcus', 'Kavita', 'Hafiz'],
    skinColors: ['#EFC49B', '#C98E5E', '#8F592C'],
    hairColors: ['#1E1B1A', '#3B2820'],
    shirtColors: ['#3D5A80', '#5E7C88', '#8D5B4C', '#4A6FA5'],
    orderLines: ['Lunch break ni boss!', 'Order satu ya!', 'Cepat sikit ya boss!'],
    happyLines: ['Worth the lunch rush!', 'Memang terbaik!', 'Awesome service!'],
    impatientLines: ['Got meeting at 2pm!', 'Aduh, still waiting...'],
    tipBonus: 1.25,
  },
  bola_fan: {
    names: ['Mat Bola', 'Arif', 'Suresh', 'Kev'],
    skinColors: ['#C98D5E', '#8D5524', '#EBBE96'],
    hairColors: ['#1B1817'],
    shirtColors: ['#F4C430', '#C82333', '#1D4ED8'],
    orderLines: ['GOL!! Boss tambah order!', 'Mamak + Bola = Syurga!', 'Tarik satu tinggi!'],
    happyLines: ['PENALTY! Eh sedapnya!', 'Atmosphere padu!', 'Champione!'],
    impatientLines: ['Dah nak half-time ni!', 'Cepat boss nak tengok bola!'],
    tipBonus: 1.35,
  },
  blogger: {
    names: ['KL Foodie VIP', 'Chef Viral', 'Makan Hunter'],
    skinColors: ['#EBBF98', '#D39766'],
    hairColors: ['#2B1B17', '#6E3B2E'],
    shirtColors: ['#D4AF37', '#B8336A'],
    orderLines: ['Camera ready! Best dish pls!', 'Let’s review this viral Mamak!'],
    happyLines: ['CONFIRM VIRAL! 5 STARS! 📸', 'Wok hei level dewa!'],
    impatientLines: ['My followers are watching...'],
    tipBonus: 2.4,
    isVip: true,
  },
  mak_cik_bawang: {
    names: ['Mak Cik Bawang', 'Kak Kiah Gossip', 'Mak Cik Tipah'],
    skinColors: ['#D9A072', '#C58B5B'],
    hairColors: ['#7E22CE', '#9D174D'],
    shirtColors: ['#9333EA', '#BE185D'],
    orderLines: ['Eh jiran cakap sedap, betul ke?', 'Cepat sikit, nak update group!'],
    happyLines: ['SEDAP!! Share kat group WhatsApp! 📱', 'Confirm kecoh satu taman!'],
    impatientLines: ['Hmm lambat betul, nanti viral kang!'],
    tipBonus: 1.75,
    isVip: true,
  },
};

export const EVENTS_DATA: Record<
  EventType,
  {
    title: string;
    subtitle: string;
    emoji: string;
    duration: number;
    accentColor: string;
  }
> = {
  lunch_rush: {
    title: 'Lunch Hour Rush!',
    subtitle: 'Office & rider crowd! Customers arrive 2x faster & +25% RM.',
    emoji: '☀️',
    duration: 45,
    accentColor: '#E07A2F',
  },
  bola_match: {
    title: 'Late-Night Bola Match!',
    subtitle: 'Football fans pack the Mamak! +50% Tips (extra if you own a Big TV!).',
    emoji: '⚽',
    duration: 50,
    accentColor: '#2E8B57',
  },
  hujan_lebat: {
    title: 'Hujan Lebat!',
    subtitle: 'Rainy Malaysian evening — hot drinks & comfort food give +40% RM & XP!',
    emoji: '🌧️',
    duration: 45,
    accentColor: '#3B7EA1',
  },
  food_blogger: {
    title: 'Food Blogger Visit!',
    subtitle: 'KL Foodie VIPs spotted! Serve them fast for massive Popularity & RM!',
    emoji: '📸',
    duration: 40,
    accentColor: '#C84B5B',
  },
};

export const EXPANSION_TIERS = [
  { size: 8, cost: 0, unlockLevel: 1, label: 'Starter Corner Lot (8×8)' },
  { size: 10, cost: 350, unlockLevel: 2, label: 'Double Shoplot (10×10)' },
  { size: 12, cost: 850, unlockLevel: 4, label: 'Corner Mamak Bistro (12×12)' },
  { size: 14, cost: 1800, unlockLevel: 6, label: 'Grand Kopitiam Hall (14×14)' },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q_serve_5',
    title: 'First Customers!',
    description: 'Serve 5 hungry customers in your Mamak.',
    target: 5,
    metric: 'dishes_served',
    rewardRm: 80,
    rewardXp: 35,
    rewardIngredients: { santan: 2, daun_teh: 2 },
  },
  {
    id: 'q_wok_3',
    title: 'Master of Wok Hei',
    description: 'Tap cooking stoves 3 times to trigger Wok Hei speed boosts.',
    target: 3,
    metric: 'wok_boosts',
    rewardRm: 70,
    rewardXp: 30,
    rewardIngredients: { sambal: 2, tepung: 2 },
  },
  {
    id: 'q_clean_2',
    title: 'Hands-On Boss',
    description: 'Tap 2 dirty tables or toilets to help clean up fast.',
    target: 2,
    metric: 'manual_cleans',
    rewardRm: 65,
    rewardXp: 25,
    rewardIngredients: { gula_melaka: 2 },
  },
  {
    id: 'q_upgrade_1',
    title: 'Resepi Rahsia',
    description: 'Upgrade any Malaysian dish to Lv.2 in the Menu panel.',
    target: 1,
    metric: 'dishes_upgraded',
    rewardRm: 110,
    rewardXp: 45,
    rewardIngredients: { ayam_rempah: 2, santan: 2 },
  },
  {
    id: 'q_decor_2',
    title: 'Kopitiam Makeover',
    description: 'Buy and place 2 furniture or decor items from Shop & Build.',
    target: 2,
    metric: 'furniture_placed',
    rewardRm: 120,
    rewardXp: 50,
    rewardIngredients: { tepung: 3, sambal: 2 },
  },
  {
    id: 'q_hire_1',
    title: 'Expand the Crew',
    description: 'Hire 1 new staff member (like Bro Muthu the Cleaner!).',
    target: 1,
    metric: 'staff_hired',
    rewardRm: 150,
    rewardXp: 60,
    rewardIngredients: { daun_teh: 3, gula_melaka: 2 },
  },
  {
    id: 'q_fever_1',
    title: 'Teh Tarik Fever!',
    description: 'Fill the Fever bar and activate Teh Tarik Fever once.',
    target: 1,
    metric: 'fever_triggered',
    rewardRm: 180,
    rewardXp: 75,
    rewardIngredients: { ayam_rempah: 3, santan: 3 },
  },
  {
    id: 'q_serve_25',
    title: 'Neighborhood Favorite',
    description: 'Serve 25 dishes total across your Mamak.',
    target: 25,
    metric: 'dishes_served',
    rewardRm: 300,
    rewardXp: 120,
    rewardIngredients: { santan: 3, sambal: 3, ayam_rempah: 3 },
  },
  {
    id: 'q_rm_1000',
    title: 'Tauke Besar',
    description: 'Earn RM 1,000 in total restaurant revenue.',
    target: 1000,
    metric: 'rm_earned',
    rewardRm: 450,
    rewardXp: 180,
    rewardIngredients: { gula_melaka: 4, daun_teh: 4, tepung: 4 },
  },
];

export function xpRequiredForLevel(level: number): number {
  return Math.round(75 * Math.pow(level, 1.45));
}
