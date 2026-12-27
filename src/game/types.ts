export type DishCategory = 'starter' | 'main' | 'dessert' | 'drink';

export type IngredientId =
  | 'santan'
  | 'sambal'
  | 'tepung'
  | 'daun_teh'
  | 'gula_melaka'
  | 'ayam_rempah';

export type StaffRole = 'chef' | 'waiter' | 'cleaner';

export type FurnitureCategory = 'kitchen' | 'dining' | 'utility' | 'decor';

export type FloorThemeId = 'kopitiam_jade' | 'mamak_terracotta' | 'heritage_mosaic' | 'night_bistro';

export type StarterPresetId = 'classic_kopitiam' | 'mamak_24jam' | 'boss_mode';

export type Direction = 0 | 1 | 2 | 3; // 0: SE, 1: SW, 2: NW, 3: NE

export interface IngredientDef {
  id: IngredientId;
  name: string;
  malaySub: string;
  emoji: string;
  color: string;
  buyPrice: number;
}

export interface DishDef {
  id: string;
  name: string;
  category: DishCategory;
  emoji: string;
  accentColor: string;
  plateColor: string;
  basePrice: number;
  baseXp: number;
  cookTime: number; // seconds at level 1
  unlockLevel: number;
  unlockCost: number;
  flavorText: string;
  ingredients: Partial<Record<IngredientId, number>>; // base upgrade ingredients
}

export interface FurnitureDef {
  id: string;
  name: string;
  malaySub: string;
  category: FurnitureCategory;
  cost: number;
  unlockLevel: number;
  popularity: number;
  walkable: boolean;
  cookSpeedBonus?: number; // e.g., 1.0, 1.35, 1.65
  description: string;
  badge?: string;
}

export interface PlacedFurniture {
  uid: string;
  defId: string;
  tx: number;
  ty: number;
  rot: Direction;
  // Runtime state (stoves, tables, toilets, benches)
  dirty?: boolean;
  dirtLevel?: number; // 0-100 for toilets
  occupiedBy?: string | null; // customer or staff uid
  reservedBy?: string | null;
  cookingOrderId?: string | null;
  cookProgress?: number; // 0..1
  cookDuration?: number;
  readyDishId?: string | null;
  readyForCustomerId?: string | null;
  servedDishId?: string | null;
  lastWokBoostAt?: number;
  billReady?: boolean;
  billAmount?: number;
  billTimer?: number;
}

export interface StaffCandidate {
  id: string;
  name: string;
  nickname: string;
  hireCost: number;
  unlockLevel: number;
  defaultRole: StaffRole;
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  speedBonus: number;
  quote: string;
}

export type FestivalId = 'none' | 'ramadan' | 'cny' | 'deepavali' | 'merdeka';

export type StaffOutfitId = 'classic' | 'batik' | 'harimau' | 'kopitiam';

export interface StaffMember {
  uid: string;
  candidateId: string;
  name: string;
  role: StaffRole;
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  speedBonus: number;
  level: number; // 1..5
  xp: number;
  outfit: StaffOutfitId;
  x: number; // continuous tile coords
  y: number;
  tx: number;
  ty: number;
  path: Array<{ tx: number; ty: number }>;
  state:
    | 'idle'
    | 'walking_to_stove'
    | 'cooking'
    | 'walking_to_pickup'
    | 'carrying_food'
    | 'walking_to_clean'
    | 'cleaning'
    | 'walking_to_rest'
    | 'resting';
  targetUid: string | null;
  carryingDishId: string | null;
  carryingForCustomerId: string | null;
  stamina: number; // 0..100
  boostTimer: number; // Milo turbo seconds remaining
  workTimer: number;
  bubbleText: string | null;
  bubbleTimer: number;
  animPhase: number;
  facing: number; // -1 left, 1 right
}

export type CustomerArchetype =
  | 'uncle'
  | 'aunty'
  | 'rider'
  | 'student'
  | 'office'
  | 'bola_fan'
  | 'blogger'
  | 'mak_cik_bawang';

export interface Customer {
  uid: string;
  archetype: CustomerArchetype;
  name: string;
  isVip: boolean;
  isCombo?: boolean;
  skinColor: string;
  hairColor: string;
  shirtColor: string;
  x: number;
  y: number;
  path: Array<{ tx: number; ty: number }>;
  state:
    | 'entering'
    | 'seated_ordering'
    | 'waiting_food'
    | 'eating'
    | 'walking_toilet'
    | 'using_toilet'
    | 'leaving';
  seatUid: string | null;
  tableUid: string | null;
  toiletUid: string | null;
  dishId: string;
  orderTaken: boolean;
  patience: number; // 0..100
  maxPatience: number;
  eatTimer: number;
  eatDuration: number;
  wantsToilet: boolean;
  bubbleText: string | null;
  bubbleEmoji: string | null;
  bubbleTimer: number;
  animPhase: number;
  facing: number;
  satisfied: boolean;
}

export interface FloatingText {
  id: string;
  x: number; // tile coords
  y: number;
  z: number; // vertical lift px
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale?: number;
}

export interface Particle {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  kind: 'flame' | 'sparkle' | 'steam' | 'coin' | 'heart' | 'water';
}

export interface DroppedCrate {
  id: string;
  x: number;
  y: number;
  ingredientId: IngredientId;
  amount: number;
  life: number;
  bobPhase: number;
}

export type EventType = 'lunch_rush' | 'bola_match' | 'hujan_lebat' | 'food_blogger';

export interface ActiveEvent {
  type: EventType;
  title: string;
  subtitle: string;
  emoji: string;
  remaining: number;
  duration: number;
  accentColor: string;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  metric:
    | 'dishes_served'
    | 'wok_boosts'
    | 'manual_cleans'
    | 'dishes_upgraded'
    | 'furniture_placed'
    | 'staff_hired'
    | 'crates_collected'
    | 'fever_triggered'
    | 'rm_earned';
  rewardRm: number;
  rewardXp: number;
  rewardIngredients?: Partial<Record<IngredientId, number>>;
}

export interface GameStats {
  dishes_served: number;
  wok_boosts: number;
  manual_cleans: number;
  dishes_upgraded: number;
  furniture_placed: number;
  staff_hired: number;
  crates_collected: number;
  fever_triggered: number;
  rm_earned: number;
}

export interface BuildModeState {
  active: boolean;
  selectedDefId: string | null;
  movingUid: string | null;
  rotation: Direction;
  hoverTile: { tx: number; ty: number } | null;
}

export interface OfflineSummary {
  secondsAway: number;
  customersServed: number;
  rmEarned: number;
  xpEarned: number;
  bonusIngredient: IngredientId;
  bonusAmount: number;
}

export type DayPhase = 'pagi' | 'tengah_hari' | 'malam' | 'supper';

export type HygieneGrade = 'none' | 'A' | 'B' | 'C';

export interface OyenCatState {
  x: number;
  y: number;
  path: Array<{ tx: number; ty: number }>;
  state: 'entering' | 'hanging_out' | 'leaving';
  stayTimer: number;
  petted: boolean;
  fed: boolean;
  bubbleText: string | null;
  bubbleTimer: number;
  animPhase: number;
  facing: number;
}

export interface InspectorState {
  phase: 'warning' | 'entering' | 'inspecting' | 'leaving';
  countdown: number;
  x: number;
  y: number;
  path: Array<{ tx: number; ty: number }>;
  inspectTimer: number;
  bubbleText: string | null;
  animPhase: number;
  facing: number;
}

export interface StreetVehicle {
  id: string;
  kind: 'kapcai' | 'myvi' | 'teksi' | 'lori_milo';
  lane: 0 | 1;
  pos: number; // along tx axis (-3 .. gridSize + 3)
  speed: number;
  color: string;
  dir: 1 | -1;
}

export interface TapauOrder {
  id: string;
  riderName: string;
  platform: 'GrabMakan' | 'PandaMakan' | 'ShopeeFood';
  color: string;
  dishIds: string[];
  packsDone: number;
  packsNeeded: number;
  remaining: number;
  duration: number;
  rewardRm: number;
}

export interface BuskerState {
  x: number;
  y: number;
  tipped: boolean;
  musicTimer: number;
  stayTimer: number;
  bubbleText: string | null;
  animPhase: number;
}

export interface BlackoutState {
  remaining: number;
  duration: number;
}

export interface SignatureCombo {
  foodId: string;
  drinkId: string;
}

export type BranchId = 'kl' | 'penang' | 'johor' | 'sarawak';

export interface DoubleParkState {
  plate: string;
  carColor: string;
  remaining: number;
  duration: number;
  honkPulse: number;
}

export interface ConvoyState {
  bikes: number;
  served: number;
  target: number;
  remaining: number;
  duration: number;
  rewardRm: number;
}

export interface PeddlerState {
  kind: 'abang_tisu' | 'mak_cik_karipap';
  x: number;
  y: number;
  stayTimer: number;
  bought: boolean;
  bubbleText: string;
  animPhase: number;
}

export interface FlyEntity {
  id: string;
  tableUid: string;
  tx: number;
  ty: number;
  angle: number;
  life: number;
}

export interface CustomerReview {
  id: string;
  author: string;
  stars: number;
  text: string;
  timeLabel: string;
}

export interface RotiShowPrompt {
  customerName: string;
  remaining: number;
  duration: number;
}

export interface KuahOrderPrompt {
  customerName: string;
  curries: string[];
  remaining: number;
  duration: number;
}

export type LanguageId = 'en' | 'ms' | 'manglish';

export interface RivalBattleState {
  rivalName: string;
  playerServed: number;
  rivalServed: number;
  target: number;
  remaining: number;
  duration: number;
  rivalTickTimer: number;
}

export interface RegularProgress {
  visits: number;
  level: number; // 1..5 hearts
}

export type WeatherType = 'clear' | 'panas_terik' | 'ribut_petir';

export interface PasarMalamState {
  remaining: number;
  duration: number;
  combo: number;
  served: number;
  earnedRm: number;
}

export interface CateringContract {
  id: string;
  client: string;
  emoji: string;
  target: number;
  served: number;
  remaining: number;
  duration: number;
  rewardRm: number;
}

export interface GameState {
  shopName: string;
  rm: number;
  level: number;
  xp: number;
  xpToNext: number;
  gridSize: number; // 8, 10, 12, 14
  floorTheme: FloorThemeId;
  popularity: number; // 1.0 .. 50.0
  cleanliness: number; // 0 .. 100
  feverMeter: number; // 0 .. 100
  feverTimer: number; // > 0 when Teh Tarik Fever is active
  feverMultiplier: number; // 2.0, 2.5, or 3.0 based on Teh Tarik Pull challenge!
  // v2 Malaysian Atmosphere & Life
  timeOfDay: number; // 0..240 seconds (4-minute Malaysian day)
  kakiLimaUnlocked: boolean;
  canopyUnlocked: boolean;
  hygieneGrade: HygieneGrade;
  oyen: OyenCatState | null;
  nextOyenIn: number;
  oyenAuraTimer: number;
  oyenFeedsCount: number;
  oyenAdopted: boolean;
  oyenFeedCooldown: number;
  inspector: InspectorState | null;
  nextInspectionIn: number;
  vehicles: StreetVehicle[];
  nextVehicleIn: number;
  // v3 Mini-Games, Combos & Street Life
  signatureCombo: SignatureCombo;
  tapauOrder: TapauOrder | null;
  nextTapauIn: number;
  tapauStreak: number;
  busker: BuskerState | null;
  nextBuskerIn: number;
  blackout: BlackoutState | null;
  nextBlackoutIn: number;
  // v4 Endgame, Festivals & Storeroom QoL
  activeFestival: FestivalId;
  inventory: Record<string, number>; // defId -> count stored
  musicOn: boolean;
  autoMopTimer: number;
  // v5 Ultimate Malaysian Interactions & Ambience
  ambienceOn: boolean;
  activeBranch: BranchId;
  unlockedBranches: BranchId[];
  doublePark: DoubleParkState | null;
  nextDoubleParkIn: number;
  bolaGoalTimer: number;
  bolaGoalCooldown: number;
  convoy: ConvoyState | null;
  nextConvoyIn: number;
  peddler: PeddlerState | null;
  nextPeddlerIn: number;
  karmaAuraTimer: number;
  karipapStock: number;
  flies: FlyEntity[];
  rotiShow: RotiShowPrompt | null;
  nextRotiShowIn: number;
  kuahOrder: KuahOrderPrompt | null;
  nextKuahOrderIn: number;
  reviews: CustomerReview[];
  // v6 Neighbourhood, Roda Spin, Rival Battle, Codex, Regulars, 2nd Floor & i18n
  language: LanguageId;
  dailyStreak: number;
  lastSpinDate: string | null; // YYYY-MM-DD
  rivalBattle: RivalBattleState | null;
  nextRivalIn: number;
  rivalWins: number;
  regulars: Record<string, RegularProgress>;
  floor2Unlocked: boolean;
  activeFloor: 1 | 2;
  furnitureFloor2: PlacedFurniture[];
  floor2PassiveTimer: number;
  // v7 Pasar Malam, Catering, Mascot Squad & Dynamic Malaysian Weather
  weather: WeatherType;
  weatherTimer: number;
  lightningFlash: number;
  pasarMalam: PasarMalamState | null;
  nextPasarMalamIn: number;
  catering: CateringContract | null;
  nextCateringIn: number;
  tompokAdopted: boolean;
  tompokX: number;
  tompokY: number;
  muraiAdopted: boolean;
  // v8 Viral Menu Lab, Watch Party, Rider Fleet & Prestige Empayar Mamak
  viralDish: ViralDish | null;
  watchParty: WatchPartyState | null;
  nextWatchPartyIn: number;
  riderFleetLevel: 0 | 1 | 2 | 3;
  riderFleetTimer: number;
  prestigeLevel: number;
  // v9 Kaunter Lauk Campur Buffet, Cabaran Harian, Radio Mamak & Viral Kat Threads!
  buffetStock: number;
  buffetTimer: number;
  radioStation: RadioStationId;
  dailyChallenges: DailyChallengesState;
  threadsLive: ThreadsLiveState | null;
  nextThreadsLiveIn: number;
  viralQueueTimer: number;
  activeMenu: Record<DishCategory, string>;
  unlockedDishes: string[];
  dishLevels: Record<string, number>; // dishId -> 1..10
  ingredients: Record<IngredientId, number>;
  furniture: PlacedFurniture[];
  staff: StaffMember[];
  customers: Customer[];
  floatingTexts: FloatingText[];
  particles: Particle[];
  crates: DroppedCrate[];
  activeEvent: ActiveEvent | null;
  nextEventIn: number;
  spawnTimer: number;
  stats: GameStats;
  claimedQuests: string[];
  muted: boolean;
  gameSpeed: 1 | 2;
  lastSavedAt: number;
  totalTimePlayed: number;
}

export type ActiveModal =
  | 'none'
  | 'menu'
  | 'staff'
  | 'pasar'
  | 'quests'
  | 'settings'
  | 'photo'
  | 'roda'
  | 'codex'
  | 'leaderboard';

export type SelectedEntity =
  | { kind: 'furniture'; uid: string }
  | { kind: 'staff'; uid: string }
  | { kind: 'customer'; uid: string }
  | { kind: 'oyen' }
  | { kind: 'busker' }
  | { kind: 'peddler' }
  | null;

export interface ViralDish {
  name: string;
  baseDishId: string;
  toppingId: string;
  emoji: string;
  bonusMult: number;
}

export interface WatchPartyState {
  matchTitle: string;
  emoji: string;
  cheers: number;
  targetCheers: number;
  remaining: number;
  duration: number;
  rewardRm: number;
}

export type RadioStationId = 'lofi' | 'rock_kapak' | 'festive';

export interface DailyChallengeTask {
  id: 'serve' | 'wok' | 'clean';
  title: string;
  emoji: string;
  target: number;
  progress: number;
  rewardRm: number;
  claimed: boolean;
}

export interface DailyChallengesState {
  date: string;
  tasks: DailyChallengeTask[];
  chestClaimed: boolean;
}

export interface ThreadsLiveState {
  hostName: string;
  served: number;
  target: number;
  remaining: number;
  duration: number;
}
