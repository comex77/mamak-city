import { DISHES, INGREDIENT_LIST, STAFF_CANDIDATES, xpRequiredForLevel } from './data';
import type {
  GameState,
  IngredientId,
  OfflineSummary,
  PlacedFurniture,
  StaffMember,
  StarterPresetId,
} from './types';

const SAVE_KEY = 'mamak_city_save_v1';

let uidCounter = 1;
export function makeUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
}

function getTodayKeyLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function createFreshDailyChallenges() {
  return {
    date: getTodayKeyLocal(),
    chestClaimed: false,
    tasks: [
      {
        id: 'serve' as const,
        title: 'Serve 10 hungry customers',
        emoji: '🍛',
        target: 10,
        progress: 0,
        rewardRm: 120,
        claimed: false,
      },
      {
        id: 'wok' as const,
        title: 'Trigger 3 Wok Hei stove boosts',
        emoji: '🔥',
        target: 3,
        progress: 0,
        rewardRm: 90,
        claimed: false,
      },
      {
        id: 'clean' as const,
        title: 'Clean 2 dirty spots or swat Lalat',
        emoji: '✨',
        target: 2,
        progress: 0,
        rewardRm: 90,
        claimed: false,
      },
    ],
  };
}

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function createStaffFromCandidate(
  candidateId: string,
  tx: number,
  ty: number
): StaffMember {
  const c = STAFF_CANDIDATES.find((s) => s.id === candidateId) ?? STAFF_CANDIDATES[0];
  return {
    uid: makeUid('staff'),
    candidateId: c.id,
    name: c.name,
    role: c.defaultRole,
    skinColor: c.skinColor,
    hairColor: c.hairColor,
    shirtColor: c.shirtColor,
    speedBonus: c.speedBonus,
    level: 1,
    xp: 0,
    outfit: 'classic',
    x: tx,
    y: ty,
    tx,
    ty,
    path: [],
    state: 'idle',
    targetUid: null,
    carryingDishId: null,
    carryingForCustomerId: null,
    stamina: 100,
    boostTimer: 0,
    workTimer: 0,
    bubbleText: c.quote,
    bubbleTimer: 3.5,
    animPhase: Math.random() * Math.PI * 2,
    facing: 1,
  };
}

export function createInitialFurniture(preset: StarterPresetId = 'classic_kopitiam'): PlacedFurniture[] {
  const base: PlacedFurniture[] = [
    // Kitchen back-left
    {
      uid: makeUid('furn'),
      defId: preset === 'mamak_24jam' ? 'neon_sign' : 'bougainvillea',
      tx: 0,
      ty: 0,
      rot: 0,
    },
    { uid: makeUid('furn'), defId: 'wok_stove', tx: 1, ty: 0, rot: 0 },
    { uid: makeUid('furn'), defId: 'wok_stove', tx: 2, ty: 0, rot: 0 },
    { uid: makeUid('furn'), defId: 'stand_fan', tx: 5, ty: 0, rot: 0 },
    { uid: makeUid('furn'), defId: 'toilet', tx: 7, ty: 0, rot: 1, dirtLevel: 0 },

    // Staff rest bench
    { uid: makeUid('furn'), defId: 'staff_bench', tx: 0, ty: 5, rot: 0 },

    // Dining set 1
    { uid: makeUid('furn'), defId: 'plastic_table', tx: 2, ty: 3, rot: 0, dirty: false },
    { uid: makeUid('furn'), defId: 'plastic_chair', tx: 1, ty: 3, rot: 0 },
    { uid: makeUid('furn'), defId: 'plastic_chair', tx: 3, ty: 3, rot: 2 },

    // Dining set 2
    {
      uid: makeUid('furn'),
      defId: preset === 'mamak_24jam' ? 'plastic_table' : 'marble_table',
      tx: 5,
      ty: 3,
      rot: 0,
      dirty: false,
    },
    {
      uid: makeUid('furn'),
      defId: preset === 'mamak_24jam' ? 'plastic_chair' : 'kopitiam_chair',
      tx: 4,
      ty: 3,
      rot: 0,
    },
    {
      uid: makeUid('furn'),
      defId: preset === 'mamak_24jam' ? 'plastic_chair' : 'kopitiam_chair',
      tx: 6,
      ty: 3,
      rot: 2,
    },

    // Dining set 3
    { uid: makeUid('furn'), defId: 'plastic_table', tx: 2, ty: 5, rot: 0, dirty: false },
    { uid: makeUid('furn'), defId: 'plastic_chair', tx: 3, ty: 5, rot: 2 },
  ];

  if (preset === 'mamak_24jam') {
    base.push({ uid: makeUid('furn'), defId: 'bola_tv', tx: 4, ty: 0, rot: 0 });
  } else if (preset === 'boss_mode') {
    base.push({ uid: makeUid('furn'), defId: 'cashier_cat', tx: 3, ty: 0, rot: 0 });
  }

  return base;
}

export function createInitialState(options?: {
  shopName?: string;
  preset?: StarterPresetId;
}): GameState {
  const preset: StarterPresetId = options?.preset ?? 'classic_kopitiam';
  const shopName = options?.shopName?.trim() || 'Restoran Mamak City';

  const dishLevels: Record<string, number> = {};
  for (const d of DISHES) {
    dishLevels[d.id] = 1;
  }

  const starterStaff = [
    createStaffFromCandidate('abang_ali', 1, 1),
    createStaffFromCandidate('kak_siti', 4, 4),
  ];
  if (preset === 'boss_mode') {
    starterStaff.push(createStaffFromCandidate('muthu', 5, 5));
  }

  const floorTheme =
    preset === 'mamak_24jam'
      ? 'mamak_terracotta'
      : preset === 'boss_mode'
      ? 'heritage_mosaic'
      : 'kopitiam_jade';

  const startingRm = preset === 'boss_mode' ? 500 : preset === 'mamak_24jam' ? 160 : 180;
  const startingPop = preset === 'mamak_24jam' ? 16.0 : preset === 'boss_mode' ? 15.0 : 12.0;

  const ingredients =
    preset === 'boss_mode'
      ? {
          santan: 5,
          sambal: 5,
          tepung: 5,
          daun_teh: 5,
          gula_melaka: 5,
          ayam_rempah: 5,
        }
      : preset === 'mamak_24jam'
      ? {
          santan: 3,
          sambal: 5,
          tepung: 4,
          daun_teh: 5,
          gula_melaka: 2,
          ayam_rempah: 2,
        }
      : {
          santan: 3,
          sambal: 3,
          tepung: 3,
          daun_teh: 3,
          gula_melaka: 2,
          ayam_rempah: 2,
        };

  return {
    shopName,
    rm: startingRm,
    level: 1,
    xp: 0,
    xpToNext: xpRequiredForLevel(1),
    gridSize: 8,
    floorTheme,
    popularity: startingPop,
    cleanliness: 100,
    feverMeter: preset === 'mamak_24jam' ? 45 : 20,
    feverTimer: 0,
    feverMultiplier: 2.0,
    timeOfDay: preset === 'mamak_24jam' ? 132 : 12,
    kakiLimaUnlocked: false,
    canopyUnlocked: false,
    hygieneGrade: 'none',
    oyen: null,
    nextOyenIn: 20,
    oyenAuraTimer: 0,
    oyenFeedsCount: 0,
    oyenAdopted: false,
    oyenFeedCooldown: 0,
    inspector: null,
    nextInspectionIn: 62,
    vehicles: [],
    nextVehicleIn: 2.2,
    signatureCombo: {
      foodId: 'nasi_lemak',
      drinkId: 'teh_tarik',
    },
    tapauOrder: null,
    nextTapauIn: 14,
    tapauStreak: 0,
    busker: null,
    nextBuskerIn: 25,
    blackout: null,
    nextBlackoutIn: 95,
    activeFestival: 'none',
    inventory: {},
    musicOn: false,
    autoMopTimer: 5,
    ambienceOn: false,
    activeBranch: 'kl',
    unlockedBranches: ['kl'],
    doublePark: null,
    nextDoubleParkIn: 38,
    bolaGoalTimer: 0,
    bolaGoalCooldown: 12,
    convoy: null,
    nextConvoyIn: 52,
    peddler: null,
    nextPeddlerIn: 26,
    karmaAuraTimer: 0,
    karipapStock: 0,
    flies: [],
    rotiShow: null,
    nextRotiShowIn: 24,
    kuahOrder: null,
    nextKuahOrderIn: 34,
    reviews: [
      {
        id: 'rev_init_1',
        author: 'Aiman KL',
        stars: 5,
        text: 'Roti canai garing, Teh Tarik kaw berbuih! Lepak 24 jam memang padu!',
        timeLabel: 'Just now',
      },
    ],
    language: 'en',
    dailyStreak: 1,
    lastSpinDate: null,
    rivalBattle: null,
    nextRivalIn: 75,
    rivalWins: 0,
    regulars: {
      uncle_tan: { visits: 1, level: 1 },
      kak_ros: { visits: 0, level: 1 },
      bro_amir: { visits: 0, level: 1 },
      sam_tourist: { visits: 0, level: 1 },
    },
    floor2Unlocked: false,
    activeFloor: 1,
    furnitureFloor2: [],
    floor2PassiveTimer: 8,
    weather: 'clear',
    weatherTimer: 48,
    lightningFlash: 0,
    pasarMalam: null,
    nextPasarMalamIn: 45,
    catering: null,
    nextCateringIn: 36,
    tompokAdopted: false,
    tompokX: 4,
    tompokY: 4,
    muraiAdopted: false,
    viralDish: null,
    watchParty: null,
    nextWatchPartyIn: 52,
    riderFleetLevel: 0,
    riderFleetTimer: 18,
    prestigeLevel: 0,
    buffetStock: 8,
    buffetTimer: 10,
    radioStation: 'lofi',
    dailyChallenges: createFreshDailyChallenges(),
    threadsLive: null,
    nextThreadsLiveIn: 48,
    viralQueueTimer: 0,
    activeMenu: {
      starter: 'roti_canai',
      main: 'nasi_lemak',
      dessert: 'cendol',
      drink: 'teh_tarik',
    },
    unlockedDishes: ['roti_canai', 'nasi_lemak', 'cendol', 'teh_tarik'],
    dishLevels,
    ingredients,
    furniture: createInitialFurniture(preset),
    staff: starterStaff,
    customers: [],
    floatingTexts: [],
    particles: [],
    crates: [],
    activeEvent: null,
    nextEventIn: preset === 'mamak_24jam' ? 18 : 32,
    spawnTimer: 1.0,
    stats: {
      dishes_served: 0,
      wok_boosts: 0,
      manual_cleans: 0,
      dishes_upgraded: 0,
      furniture_placed: 0,
      staff_hired: preset === 'boss_mode' ? 1 : 0,
      crates_collected: 0,
      fever_triggered: 0,
      rm_earned: 0,
    },
    claimedQuests: [],
    muted: false,
    gameSpeed: 1,
    lastSavedAt: Date.now(),
    totalTimePlayed: 0,
  };
}

export function saveGameState(state: GameState): void {
  try {
    const cleanFurniture = state.furniture.map((f) => ({
      uid: f.uid,
      defId: f.defId,
      tx: f.tx,
      ty: f.ty,
      rot: f.rot,
      dirty: Boolean(f.dirty),
      dirtLevel: f.dirtLevel ?? 0,
    }));

    const cleanStaff = state.staff.map((s) => ({
      ...s,
      path: [],
      state: 'idle' as const,
      targetUid: null,
      carryingDishId: null,
      carryingForCustomerId: null,
      bubbleText: null,
      bubbleTimer: 0,
    }));

    const payload = {
      ...state,
      furniture: cleanFurniture,
      staff: cleanStaff,
      customers: [],
      floatingTexts: [],
      particles: [],
      crates: [],
      oyen: null,
      inspector: null,
      vehicles: [],
      tapauOrder: null,
      busker: null,
      blackout: null,
      doublePark: null,
      convoy: null,
      peddler: null,
      flies: [],
      rotiShow: null,
      kuahOrder: null,
      rivalBattle: null,
      pasarMalam: null,
      catering: null,
      watchParty: null,
      threadsLive: null,
      viralQueueTimer: 0,
      lightningFlash: 0,
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // ignore quota errors
  }
}

export function loadGameState(): { state: GameState; offline: OfflineSummary | null } {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { state: createInitialState(), offline: null };
    const parsed = JSON.parse(raw) as Partial<GameState>;
    const base = createInitialState();

    const merged: GameState = {
      ...base,
      ...parsed,
      activeMenu: { ...base.activeMenu, ...(parsed.activeMenu ?? {}) },
      signatureCombo: { ...base.signatureCombo, ...(parsed.signatureCombo ?? {}) },
      dishLevels: { ...base.dishLevels, ...(parsed.dishLevels ?? {}) },
      ingredients: { ...base.ingredients, ...(parsed.ingredients ?? {}) },
      inventory: { ...(parsed.inventory ?? {}) },
      unlockedBranches: parsed.unlockedBranches?.length ? parsed.unlockedBranches : ['kl'],
      activeBranch: parsed.activeBranch ?? 'kl',
      reviews: parsed.reviews?.length ? parsed.reviews : base.reviews,
      language: parsed.language ?? 'en',
      regulars: { ...base.regulars, ...(parsed.regulars ?? {}) },
      furnitureFloor2: parsed.furnitureFloor2 ?? [],
      activeFloor: 1,
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      staff: (parsed.staff ?? base.staff).map((s) => ({
        ...s,
        state: 'idle' as const,
        path: [],
        targetUid: null,
        carryingDishId: null,
        carryingForCustomerId: null,
        bubbleText: null,
        bubbleTimer: 0,
        level: s.level ?? 1,
        xp: s.xp ?? 0,
        outfit: s.outfit ?? 'classic',
      })),
      customers: [],
      floatingTexts: [],
      particles: [],
      crates: [],
      oyen: null,
      inspector: null,
      vehicles: [],
      tapauOrder: null,
      busker: null,
      blackout: null,
      doublePark: null,
      convoy: null,
      peddler: null,
      flies: [],
      rotiShow: null,
      kuahOrder: null,
      rivalBattle: null,
      pasarMalam: null,
      catering: null,
      watchParty: null,
      threadsLive: null,
      viralQueueTimer: 0,
      rm: Number.isFinite(parsed.rm) ? Math.max(0, Math.round(parsed.rm!)) : base.rm,
      level: Number.isFinite(parsed.level) ? Math.max(1, Math.floor(parsed.level!)) : base.level,
      xp: Number.isFinite(parsed.xp) ? Math.max(0, Math.round(parsed.xp!)) : base.xp,
      popularity: Number.isFinite(parsed.popularity)
        ? Math.max(1, Math.min(50, parsed.popularity!))
        : base.popularity,
      cleanliness: Number.isFinite(parsed.cleanliness)
        ? Math.max(0, Math.min(100, parsed.cleanliness!))
        : base.cleanliness,
      gridSize: Number.isFinite(parsed.gridSize)
        ? Math.max(6, Math.min(14, Math.floor(parsed.gridSize!)))
        : base.gridSize,
      prestigeLevel: Number.isFinite(parsed.prestigeLevel)
        ? Math.max(0, Math.min(5, Math.floor(parsed.prestigeLevel!)))
        : 0,
      buffetStock: Number.isFinite(parsed.buffetStock)
        ? Math.max(0, Math.min(8, Math.floor(parsed.buffetStock!)))
        : 8,
      buffetTimer: 10,
      radioStation:
        parsed.radioStation === 'rock_kapak' || parsed.radioStation === 'festive'
          ? parsed.radioStation
          : 'lofi',
      dailyChallenges:
        parsed.dailyChallenges &&
        parsed.dailyChallenges.date === getTodayKeyLocal() &&
        Array.isArray(parsed.dailyChallenges.tasks) &&
        parsed.dailyChallenges.tasks.length === 3
          ? parsed.dailyChallenges
          : createFreshDailyChallenges(),
      weather: 'clear',
      weatherTimer: 55,
      lightningFlash: 0,
      nextPasarMalamIn: 45,
      nextCateringIn: 60,
      nextWatchPartyIn: 52,
      nextThreadsLiveIn: 48,
      nextOyenIn: parsed.oyenAdopted ? 2 : 24,
      nextInspectionIn: 68,
      nextVehicleIn: 2.0,
      nextTapauIn: 14,
      nextBuskerIn: 25,
      nextBlackoutIn: 90,
      nextDoubleParkIn: 35,
      nextConvoyIn: 48,
      nextPeddlerIn: 24,
      nextRotiShowIn: 22,
      nextKuahOrderIn: 32,
      spawnTimer: 1.0,
    };

    // Reset transient reservations on furniture
    merged.furniture = (merged.furniture ?? base.furniture).map((f) => ({
      ...f,
      occupiedBy: null,
      reservedBy: null,
      cookingOrderId: null,
      cookProgress: 0,
      readyDishId: null,
      readyForCustomerId: null,
      servedDishId: null,
      billReady: false,
      billAmount: 0,
      billTimer: 0,
    }));

    // Calculate offline idle earnings if away > 60 seconds
    let offline: OfflineSummary | null = null;
    const now = Date.now();
    const lastSaved = parsed.lastSavedAt ?? now;
    const secondsAway = Math.floor((now - lastSaved) / 1000);

    if (secondsAway >= 60) {
      const cappedSeconds = Math.min(secondsAway, 8 * 3600); // cap at 8 hours
      const staffCount = Math.max(1, merged.staff.length);
      const popFactor = Math.max(1, merged.popularity / 10);
      const customersServed = Math.max(
        2,
        Math.floor((cappedSeconds / 24) * popFactor * Math.min(2.5, staffCount * 0.6))
      );
      const avgDishValue = 10 + merged.level * 2.5;
      const rmEarned = Math.round(customersServed * avgDishValue * 0.65);
      const xpEarned = Math.round(customersServed * 3.5);
      const randomIng = INGREDIENT_LIST[Math.floor(Math.random() * INGREDIENT_LIST.length)]
        .id as IngredientId;
      const bonusAmount = Math.max(1, Math.min(6, Math.floor(cappedSeconds / 900) + 1));

      offline = {
        secondsAway: cappedSeconds,
        customersServed,
        rmEarned,
        xpEarned,
        bonusIngredient: randomIng,
        bonusAmount,
      };
    }

    return { state: merged, offline };
  } catch {
    return { state: createInitialState(), offline: null };
  }
}

export function resetSavedGame(options?: {
  shopName?: string;
  preset?: StarterPresetId;
}): GameState {
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(CLOUD_CODE_KEY);
  } catch {
    // ignore
  }
  return createInitialState(options);
}

const CLOUD_CODE_KEY = 'mamak_city_cloud_code';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToUtf8(b64: string): string {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function exportSaveCode(state: GameState): string {
  saveGameState(state);
  const raw = localStorage.getItem(SAVE_KEY) ?? JSON.stringify(state);
  return `MC6-${utf8ToBase64(raw)}`;
}

export function importSaveCode(
  input: string
): { ok: true; state: GameState } | { ok: false; error: string } {
  try {
    const trimmed = input.trim();
    if (!trimmed) return { ok: false, error: 'Please paste a save code first!' };
    const jsonStr = trimmed.startsWith('MC6-')
      ? base64ToUtf8(trimmed.slice(4))
      : trimmed;
    const parsed = JSON.parse(jsonStr) as Partial<GameState>;
    if (!parsed || typeof parsed !== 'object' || typeof parsed.shopName !== 'string') {
      return { ok: false, error: 'Invalid Mamak City save code!' };
    }
    parsed.lastSavedAt = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(parsed));
    const loaded = loadGameState();
    return { ok: true, state: loaded.state };
  } catch {
    return { ok: false, error: 'Could not read save code. Make sure you copied the full code!' };
  }
}

export function getSavedCloudCode(): string | null {
  try {
    return localStorage.getItem(CLOUD_CODE_KEY);
  } catch {
    return null;
  }
}

export async function uploadCloudSave(
  state: GameState
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  try {
    const code = exportSaveCode(state);
    const existingCode = getSavedCloudCode();
    const res = await fetch('/api/cloud-save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: existingCode, payload: code }),
    });
    const data = (await res.json()) as { ok?: boolean; code?: string; error?: string };
    if (!res.ok || !data.ok || !data.code) {
      return {
        ok: false,
        error:
          data.error ??
          'Cloud Code KV is not connected yet — use the Offline Save Code below (works anywhere)!',
      };
    }
    localStorage.setItem(CLOUD_CODE_KEY, data.code);
    return { ok: true, code: data.code };
  } catch {
    return {
      ok: false,
      error: 'Cloud Code requires Cloudflare KV — use the Offline Save Code below (works anywhere)!',
    };
  }
}

export async function downloadCloudSave(
  shortCode: string
): Promise<{ ok: true; state: GameState } | { ok: false; error: string }> {
  try {
    const clean = shortCode.trim().toUpperCase();
    const res = await fetch(`/api/cloud-save/${encodeURIComponent(clean)}`);
    const data = (await res.json()) as { ok?: boolean; payload?: string; error?: string };
    if (!res.ok || !data.ok || !data.payload) {
      return { ok: false, error: data.error ?? 'Cloud save code not found!' };
    }
    const restored = importSaveCode(data.payload);
    if (restored.ok) {
      localStorage.setItem(CLOUD_CODE_KEY, clean);
    }
    return restored;
  } catch {
    return { ok: false, error: 'Could not reach Cloud Save server.' };
  }
}
