import { DISHES, INGREDIENT_LIST, STAFF_CANDIDATES, xpRequiredForLevel } from './data';
import type { GameState, IngredientId, OfflineSummary, PlacedFurniture, StaffMember } from './types';

const SAVE_KEY = 'mamak_city_save_v1';

let uidCounter = 1;
export function makeUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter.toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 6)}`;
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

export function createInitialFurniture(): PlacedFurniture[] {
  return [
    // Kitchen back-left
    { uid: makeUid('furn'), defId: 'bougainvillea', tx: 0, ty: 0, rot: 0 },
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
    { uid: makeUid('furn'), defId: 'marble_table', tx: 5, ty: 3, rot: 0, dirty: false },
    { uid: makeUid('furn'), defId: 'kopitiam_chair', tx: 4, ty: 3, rot: 0 },
    { uid: makeUid('furn'), defId: 'kopitiam_chair', tx: 6, ty: 3, rot: 2 },

    // Dining set 3
    { uid: makeUid('furn'), defId: 'plastic_table', tx: 2, ty: 5, rot: 0, dirty: false },
    { uid: makeUid('furn'), defId: 'plastic_chair', tx: 3, ty: 5, rot: 2 },
  ];
}

export function createInitialState(): GameState {
  const dishLevels: Record<string, number> = {};
  for (const d of DISHES) {
    dishLevels[d.id] = 1;
  }

  return {
    shopName: 'Restoran Mamak City',
    rm: 180,
    level: 1,
    xp: 0,
    xpToNext: xpRequiredForLevel(1),
    gridSize: 8,
    floorTheme: 'kopitiam_jade',
    popularity: 12.0,
    cleanliness: 100,
    feverMeter: 20,
    feverTimer: 0,
    activeMenu: {
      starter: 'roti_canai',
      main: 'nasi_lemak',
      dessert: 'cendol',
      drink: 'teh_tarik',
    },
    unlockedDishes: ['roti_canai', 'nasi_lemak', 'cendol', 'teh_tarik'],
    dishLevels,
    ingredients: {
      santan: 3,
      sambal: 3,
      tepung: 3,
      daun_teh: 3,
      gula_melaka: 2,
      ayam_rempah: 2,
    },
    furniture: createInitialFurniture(),
    staff: [
      createStaffFromCandidate('abang_ali', 1, 1),
      createStaffFromCandidate('kak_siti', 4, 4),
    ],
    customers: [],
    floatingTexts: [],
    particles: [],
    crates: [],
    activeEvent: null,
    nextEventIn: 32,
    spawnTimer: 1.2,
    stats: {
      dishes_served: 0,
      wok_boosts: 0,
      manual_cleans: 0,
      dishes_upgraded: 0,
      furniture_placed: 0,
      staff_hired: 0,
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
      dishLevels: { ...base.dishLevels, ...(parsed.dishLevels ?? {}) },
      ingredients: { ...base.ingredients, ...(parsed.ingredients ?? {}) },
      stats: { ...base.stats, ...(parsed.stats ?? {}) },
      customers: [],
      floatingTexts: [],
      particles: [],
      crates: [],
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
      const customersServed = Math.max(2, Math.floor((cappedSeconds / 24) * popFactor * Math.min(2.5, staffCount * 0.6)));
      const avgDishValue = 10 + merged.level * 2.5;
      const rmEarned = Math.round(customersServed * avgDishValue * 0.65);
      const xpEarned = Math.round(customersServed * 3.5);
      const randomIng = INGREDIENT_LIST[Math.floor(Math.random() * INGREDIENT_LIST.length)].id as IngredientId;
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

export function resetSavedGame(): GameState {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // ignore
  }
  return createInitialState();
}
