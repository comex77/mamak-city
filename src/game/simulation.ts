import { sound } from './audio';
import {
  CATERING_CONTRACTS,
  CUSTOMER_ARCHETYPES,
  DISH_MAP,
  EVENTS_DATA,
  FUNNY_REVIEWS,
  FURNITURE_MAP,
  INGREDIENT_LIST,
  KUAH_CURRIES,
  MY_PLATES,
  REGULAR_CUSTOMERS,
  RIDER_FLEET_TIERS,
  THREADS_VLOGGERS,
  VIRAL_TOPPINGS,
  WATCH_PARTY_MATCHES,
  getDishPrice,
  getDishXp,
  staffXpRequired,
  xpRequiredForLevel,
} from './data';
import {
  buildBlockedSet,
  findPath,
  getAdjacentTable,
  getEntranceTile,
  getSidewalkEntranceTile,
  isAllowedOnKakiLima,
  isChair,
  isStove,
  isTable,
} from './pathfinding';
import { createFreshDailyChallenges, makeUid } from './storage';
import type {
  Customer,
  CustomerArchetype,
  DayPhase,
  DishCategory,
  EventType,
  GameState,
  PlacedFurniture,
  StaffMember,
} from './types';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function incrementDailyChallenge(state: GameState, id: 'serve' | 'wok' | 'clean', delta = 1) {
  const today = getLocalDateKey();
  if (!state.dailyChallenges || state.dailyChallenges.date !== today) {
    state.dailyChallenges = createFreshDailyChallenges();
  }
  const task = state.dailyChallenges.tasks.find((t) => t.id === id);
  if (task && !task.claimed) {
    task.progress = Math.min(task.target, task.progress + delta);
  }
}

export const DAY_CYCLE_SECONDS = 240; // 4-minute full Malaysian day

export function getDayPhaseInfo(timeOfDay: number): {
  phase: DayPhase;
  label: string;
  emoji: string;
  bonusText: string;
  isNight: boolean;
} {
  const t = ((timeOfDay % DAY_CYCLE_SECONDS) + DAY_CYCLE_SECONDS) % DAY_CYCLE_SECONDS;
  if (t < 60) {
    return {
      phase: 'pagi',
      label: 'Pagi',
      emoji: '🌅',
      bonusText: '+20% Starter & Drinks',
      isNight: false,
    };
  }
  if (t < 120) {
    return {
      phase: 'tengah_hari',
      label: 'Tengah Hari',
      emoji: '☀️',
      bonusText: '+20% Main Dishes',
      isNight: false,
    };
  }
  if (t < 180) {
    return {
      phase: 'malam',
      label: 'Malam',
      emoji: '🌆',
      bonusText: '+25% Dessert & Drinks · +30% Kaki Lima',
      isNight: true,
    };
  }
  return {
    phase: 'supper',
    label: 'Supper 2AM',
    emoji: '🌙',
    bonusText: '+25% All Dishes · +30% Kaki Lima',
    isNight: true,
  };
}

export function spawnFloatingText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color = '#FFF4D6',
  scale = 1
) {
  if (state.floatingTexts.length >= 6) {
    state.floatingTexts.shift();
  }
  state.floatingTexts.push({
    id: makeUid('ft'),
    x,
    y,
    z: 36,
    text,
    color,
    life: 1.35,
    maxLife: 1.35,
    scale,
  });
}

export function spawnParticles(
  state: GameState,
  x: number,
  y: number,
  kind: 'flame' | 'sparkle' | 'steam' | 'coin' | 'heart' | 'water',
  count = 6
) {
  const colors: Record<typeof kind, string[]> = {
    flame: ['#FF6B2B', '#FFB338', '#FFE169'],
    sparkle: ['#FFE97D', '#FFFFFF', '#7CE8C8'],
    steam: ['rgba(255,255,255,0.75)', 'rgba(255,248,235,0.6)'],
    coin: ['#FFD147', '#F59E0B', '#FFF0A5'],
    heart: ['#FF6B81', '#FF9AA2'],
    water: ['#7AD7F0', '#C4F1FE'],
  };
  for (let i = 0; i < count; i++) {
    state.particles.push({
      id: makeUid('pt'),
      x: x + (Math.random() - 0.5) * 0.35,
      y: y + (Math.random() - 0.5) * 0.35,
      z: 18 + Math.random() * 14,
      vx: (Math.random() - 0.5) * 0.9,
      vy: (Math.random() - 0.5) * 0.9,
      vz: 24 + Math.random() * 34,
      color: pick(colors[kind]),
      size: kind === 'steam' ? 5 + Math.random() * 4 : 3 + Math.random() * 3.5,
      life: 0.65 + Math.random() * 0.45,
      maxLife: 1.1,
      kind,
    });
  }
}

export function grantXp(state: GameState, amount: number) {
  state.xp += amount;
  while (state.xp >= state.xpToNext) {
    state.xp -= state.xpToNext;
    state.level += 1;
    state.xpToNext = xpRequiredForLevel(state.level);
    const bonusRm = 60 + state.level * 35;
    state.rm += bonusRm;
    state.stats.rm_earned += bonusRm;

    const ingA = pick(INGREDIENT_LIST).id;
    const ingB = pick(INGREDIENT_LIST).id;
    state.ingredients[ingA] = (state.ingredients[ingA] ?? 0) + 2;
    state.ingredients[ingB] = (state.ingredients[ingB] ?? 0) + 2;

    const mid = Math.floor(state.gridSize / 2);
    spawnFloatingText(state, mid, mid, `🎉 LEVEL ${state.level}! +RM ${bonusRm}`, '#FFE36E', 1.3);
    spawnParticles(state, mid, mid, 'coin', 14);
    sound.playLevelUp();
  }
}

function grantStaffXp(state: GameState, s: StaffMember, amount: number) {
  if (s.level >= 5) return;
  s.xp = (s.xp ?? 0) + amount;
  const req = staffXpRequired(s.level);
  if (s.xp >= req) {
    s.xp -= req;
    s.level += 1;
    s.speedBonus = Math.round((s.speedBonus + 0.08) * 100) / 100;
    s.bubbleText = `Naik pangkat Lv.${s.level}! 🌟`;
    s.bubbleTimer = 3.2;
    spawnFloatingText(state, s.x, s.y, `⭐ ${s.name} LV.${s.level}!`, '#FFE066', 1.15);
    spawnParticles(state, s.x, s.y, 'sparkle', 10);
    sound.playOrderPop();
  }
}

export function computeMetrics(state: GameState) {
  let penalty = 0;
  let decorPop = 0;
  for (const item of state.furniture) {
    const def = FURNITURE_MAP[item.defId];
    if (def) decorPop += def.popularity;
    if (item.dirty) penalty += 14;
    if (item.defId === 'toilet' && (item.dirtLevel ?? 0) > 40) {
      penalty += ((item.dirtLevel ?? 0) - 40) * 0.45;
    }
  }
  for (const item of state.furnitureFloor2 ?? []) {
    const def = FURNITURE_MAP[item.defId];
    if (def) decorPop += def.popularity * 0.85;
  }
  if (state.kakiLimaUnlocked) decorPop += 2.2;
  if (state.canopyUnlocked) decorPop += 1.8;
  if (state.tompokAdopted) decorPop += 1.5;
  if (state.muraiAdopted) decorPop += 1.5;

  const targetClean = Math.max(15, Math.min(100, Math.round(100 - penalty)));
  state.cleanliness += (targetClean - state.cleanliness) * 0.08;

  const menuLevels = Object.values(state.activeMenu).map((id) => state.dishLevels[id] ?? 1);
  const avgDishLv = menuLevels.reduce((a, b) => a + b, 0) / Math.max(1, menuLevels.length);
  const basePop = 8 + Math.min(28, decorPop * 0.72) + (avgDishLv - 1) * 1.4;
  const hygieneMod = state.cleanliness < 55 ? -((55 - state.cleanliness) * 0.14) : 1.5;
  const gradeBonus = state.hygieneGrade === 'A' ? 2.0 : state.hygieneGrade === 'C' ? -1.5 : 0;
  const oyenBonus = state.oyenAuraTimer > 0 ? 2.5 : 0;
  const festivalPop = state.activeFestival === 'merdeka' ? 2.5 : state.activeFestival !== 'none' ? 1.0 : 0;
  const targetPop = Math.max(3, Math.min(50, basePop + hygieneMod + gradeBonus + oyenBonus + festivalPop));

  state.popularity += (targetPop - state.popularity) * 0.002;
  state.popularity = Math.max(1.0, Math.min(50.0, state.popularity));
}

function getAvailableSeats(state: GameState): Array<{ chair: PlacedFurniture; table: PlacedFurniture }> {
  const isRaining = state.activeEvent?.type === 'hujan_lebat' || state.weather === 'ribut_petir';
  const seats: Array<{ chair: PlacedFurniture; table: PlacedFurniture }> = [];
  for (const item of state.furniture) {
    if (!isChair(item.defId)) continue;
    if (item.occupiedBy || item.reservedBy) continue;
    // Pause outdoor Kaki Lima seating during Hujan Lebat unless Khemah Kanopi is unlocked!
    if (item.ty >= state.gridSize && isRaining && !state.canopyUnlocked) continue;
    const table = getAdjacentTable(item, state.furniture);
    if (!table || table.dirty) continue;
    seats.push({ chair: item, table });
  }
  return seats;
}

function pickCustomerArchetype(state: GameState): CustomerArchetype {
  const day = getDayPhaseInfo(state.timeOfDay);
  if (Math.random() < 0.085 && !state.customers.some((c) => c.archetype === 'mak_cik_bawang')) {
    return 'mak_cik_bawang';
  }
  if (state.activeEvent?.type === 'bola_match' && Math.random() < 0.55) {
    return 'bola_fan';
  }
  if (state.activeEvent?.type === 'food_blogger' && Math.random() < 0.42) {
    return 'blogger';
  }
  if (state.activeEvent?.type === 'lunch_rush' && Math.random() < 0.55) {
    return Math.random() < 0.5 ? 'office' : 'rider';
  }
  if (day.phase === 'supper' && Math.random() < 0.45) {
    return Math.random() < 0.5 ? 'bola_fan' : 'student';
  }
  if (day.phase === 'pagi' && Math.random() < 0.45) {
    return Math.random() < 0.5 ? 'uncle' : 'aunty';
  }
  const pool: CustomerArchetype[] = ['uncle', 'aunty', 'rider', 'student', 'office', 'bola_fan'];
  if (state.popularity >= 18 && Math.random() < 0.07) return 'blogger';
  return pick(pool);
}

function spawnCustomer(state: GameState, blocked: Set<string>) {
  const seats = getAvailableSeats(state);
  if (seats.length === 0) return;

  const allowKL = state.kakiLimaUnlocked;
  const startTile = allowKL ? getSidewalkEntranceTile(state.gridSize) : getEntranceTile(state.gridSize);
  const day = getDayPhaseInfo(state.timeOfDay);

  let chosen = pick(seats);
  if (day.isNight) {
    const outdoor = seats.filter((s) => s.chair.ty >= state.gridSize);
    if (outdoor.length > 0 && Math.random() < 0.65) {
      chosen = pick(outdoor);
    }
  }

  const path = findPath(
    startTile,
    { tx: chosen.chair.tx, ty: chosen.chair.ty },
    state.gridSize,
    blocked,
    false,
    allowKL
  );
  if (path.length === 0 && !(startTile.tx === chosen.chair.tx && startTile.ty === chosen.chair.ty)) {
    return;
  }

  const archetype = pickCustomerArchetype(state);
  const info = CUSTOMER_ARCHETYPES[archetype];

  // 34% chance customer orders the shop's Signature Set Jimat Combo!
  const activeValues = Object.values(state.activeMenu);
  const comboReady =
    activeValues.includes(state.signatureCombo.foodId) &&
    activeValues.includes(state.signatureCombo.drinkId);
  const isCombo = comboReady && Math.random() < 0.34;

  let dishId = state.signatureCombo.foodId;
  if (!isCombo) {
    const categories: DishCategory[] = ['starter', 'main', 'dessert', 'drink'];
    let chosenCat = pick(categories);
    if (state.activeEvent?.type === 'hujan_lebat' && Math.random() < 0.5) {
      chosenCat = Math.random() < 0.6 ? 'drink' : 'main';
    } else if (day.phase === 'pagi' && Math.random() < 0.5) {
      chosenCat = Math.random() < 0.5 ? 'starter' : 'drink';
    } else if (day.phase === 'tengah_hari' && Math.random() < 0.5) {
      chosenCat = 'main';
    }
    dishId = state.activeMenu[chosenCat] ?? 'nasi_lemak';
  }

  const uid = makeUid('cust');
  chosen.chair.reservedBy = uid;

  const customer: Customer = {
    uid,
    archetype,
    name: pick(info.names),
    isVip: Boolean(info.isVip),
    isCombo,
    skinColor: pick(info.skinColors),
    hairColor: pick(info.hairColors),
    shirtColor: pick(info.shirtColors),
    x: startTile.tx,
    y: startTile.ty + 0.65,
    path: [{ tx: startTile.tx, ty: startTile.ty }, ...path],
    state: 'entering',
    seatUid: chosen.chair.uid,
    tableUid: chosen.table.uid,
    toiletUid: null,
    dishId,
    orderTaken: false,
    patience: 100,
    maxPatience: archetype === 'mak_cik_bawang' ? 36 : info.isVip ? 38 : 52,
    eatTimer: 0,
    eatDuration: 5.5 + Math.random() * 2.0,
    wantsToilet: Math.random() < 0.28,
    bubbleText:
      archetype === 'mak_cik_bawang'
        ? 'Eh jiran cakap viral ke? 🗣️'
        : info.isVip
        ? 'VIP Review time! 📸'
        : null,
    bubbleEmoji: archetype === 'mak_cik_bawang' ? '🗣️' : info.isVip ? '⭐' : null,
    bubbleTimer: archetype === 'mak_cik_bawang' || info.isVip ? 3.5 : 0,
    animPhase: Math.random() * Math.PI * 2,
    facing: 1,
    satisfied: false,
  };

  state.customers.push(customer);
}

function moveAlongPath(
  entity: { x: number; y: number; path: Array<{ tx: number; ty: number }>; facing: number; animPhase: number },
  speed: number,
  dt: number
): boolean {
  if (entity.path.length === 0) return true;
  const next = entity.path[0];
  const dx = next.tx - entity.x;
  const dy = next.ty - entity.y;
  const dist = Math.hypot(dx, dy);
  const step = speed * dt;

  entity.animPhase += dt * speed * 4.5;
  if (Math.abs(dx - dy) > 0.01) {
    entity.facing = dx - dy >= 0 ? 1 : -1;
  }

  if (dist <= step) {
    entity.x = next.tx;
    entity.y = next.ty;
    entity.path.shift();
    return entity.path.length === 0;
  } else {
    entity.x += (dx / dist) * step;
    entity.y += (dy / dist) * step;
    return false;
  }
}

function updateCustomers(state: GameState, dt: number, blocked: Set<string>) {
  const allowKL = state.kakiLimaUnlocked;
  const exitTile = allowKL ? getSidewalkEntranceTile(state.gridSize) : getEntranceTile(state.gridSize);
  const day = getDayPhaseInfo(state.timeOfDay);

  for (let i = state.customers.length - 1; i >= 0; i--) {
    const c = state.customers[i];
    if (c.bubbleTimer > 0) {
      c.bubbleTimer -= dt;
      if (c.bubbleTimer <= 0) {
        c.bubbleText = null;
        c.bubbleEmoji = null;
      }
    }

    const seat = state.furniture.find((f) => f.uid === c.seatUid);
    const table = state.furniture.find((f) => f.uid === c.tableUid);

    if (c.state === 'entering') {
      if (!seat || !table) {
        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, exitTile, state.gridSize, blocked, false, allowKL);
        continue;
      }
      const arrived = moveAlongPath(c, 2.35, dt);
      if (arrived) {
        c.state = 'seated_ordering';
        seat.occupiedBy = c.uid;
        seat.reservedBy = null;
        const dish = DISH_MAP[c.dishId];
        const info = CUSTOMER_ARCHETYPES[c.archetype];
        c.bubbleText =
          seat.ty >= state.gridSize && day.isNight
            ? 'Angin malam syok! Order satu!'
            : pick(info.orderLines);
        c.bubbleEmoji = dish?.emoji ?? '🍛';
        c.bubbleTimer = 3.6;
        sound.playOrderPop();
      }
    } else if (c.state === 'seated_ordering' || c.state === 'waiting_food') {
      if (!seat || !table) {
        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, exitTile, state.gridSize, blocked, false, allowKL);
        continue;
      }
      const buskerCalm = state.busker && state.busker.musicTimer > 0 ? 0.5 : 1.0;
      const radioCalm = state.radioStation === 'lofi' ? 0.85 : 1.0;
      const drainRate =
        (100 / c.maxPatience) * (state.feverTimer > 0 ? 0.5 : 1) * buskerCalm * radioCalm;
      c.patience = Math.max(0, c.patience - drainRate * dt);

      if (c.patience < 38 && !c.bubbleText) {
        const info = CUSTOMER_ARCHETYPES[c.archetype];
        c.bubbleText = pick(info.impatientLines);
        c.bubbleEmoji = '😤';
        c.bubbleTimer = 2.8;
      }

      if (c.patience <= 0) {
        seat.occupiedBy = null;
        seat.reservedBy = null;
        c.seatUid = null;
        c.state = 'leaving';
        c.satisfied = false;
        const isBawang = c.archetype === 'mak_cik_bawang';
        c.bubbleText = isBawang ? 'Nanti saya cerita kat group!' : 'Lama sangat lah!';
        c.bubbleEmoji = isBawang ? '🗣️' : '😠';
        c.bubbleTimer = 3.2;
        const popLoss = isBawang ? 1.2 : 0.45;
        state.popularity = Math.max(1, state.popularity - popLoss);
        spawnFloatingText(
          state,
          c.x,
          c.y,
          isBawang ? '-1.2★ Mak Cik Complain!' : '-0.5★ Slow!',
          '#FF6B6B',
          1.0
        );
        c.path = findPath({ tx: c.x, ty: c.y }, exitTile, state.gridSize, blocked, false, allowKL);
      }
    } else if (c.state === 'eating') {
      c.eatTimer += dt;
      if (Math.random() < dt * 1.4) {
        spawnParticles(state, table ? table.tx : c.x, table ? table.ty : c.y, 'steam', 1);
      }
      if (c.eatTimer >= c.eatDuration) {
        const dish = DISH_MAP[c.dishId];
        const dishLv = state.dishLevels[c.dishId] ?? 1;
        let earnings = getDishPrice(c.dishId, dishLv);
        let xpGain = getDishXp(c.dishId, dishLv);
        const info = CUSTOMER_ARCHETYPES[c.archetype];

        // Signature Combo (Set Jimat) adds drink value + 35% bundle bonus!
        if (c.isCombo) {
          const drinkLv = state.dishLevels[state.signatureCombo.drinkId] ?? 1;
          earnings = Math.round((earnings + getDishPrice(state.signatureCombo.drinkId, drinkLv)) * 1.35);
          xpGain += 5;
        }

        const patienceMult = 0.9 + (c.patience / 100) * 0.4;
        const popMult = 1 + state.popularity * 0.012;
        let eventMult = 1.0;

        if (state.activeEvent?.type === 'lunch_rush') eventMult = 1.25;
        if (state.activeEvent?.type === 'hujan_lebat') {
          eventMult = 1.4;
          xpGain = Math.round(xpGain * 1.35);
        }
        if (state.activeEvent?.type === 'bola_match') {
          const hasTv = state.furniture.some((f) => f.defId === 'bola_tv');
          eventMult = hasTv ? 1.8 : 1.45;
        }
        if (state.activeEvent?.type === 'food_blogger' && c.isVip) {
          eventMult = 2.0;
          state.popularity = Math.min(50, state.popularity + 1.5);
        }

        // Day/Night dish phase multiplier
        let phaseMult = 1.0;
        if (day.phase === 'pagi' && (dish?.category === 'starter' || dish?.category === 'drink')) {
          phaseMult = 1.2;
        } else if (day.phase === 'tengah_hari' && dish?.category === 'main') {
          phaseMult = 1.2;
        } else if (day.phase === 'malam' && (dish?.category === 'dessert' || dish?.category === 'drink')) {
          phaseMult = 1.25;
        } else if (day.phase === 'supper') {
          phaseMult = 1.25;
        }

        // Kaki Lima Malam/Supper outdoor tip bonus (+30%)
        const isOutdoorSeat = seat ? seat.ty >= state.gridSize : false;
        const kakiLimaMult = isOutdoorSeat && day.isNight ? 1.3 : 1.0;

        // DBKL Gred A (+15%), Oyen Purr Aura (+20%) / Adopted Mascot (+10%), Festival bonus, Teh Tarik Fever (2x..3x)
        const gradeMult = state.hygieneGrade === 'A' ? 1.15 : 1.0;
        const oyenMult =
          state.oyenAuraTimer > 0 ? 1.2 : state.oyenAdopted ? 1.1 : 1.0;
        let festivalMult = 1.0;
        if (
          state.activeFestival === 'ramadan' &&
          (dish?.category === 'main' || dish?.category === 'drink')
        ) {
          festivalMult = 1.25;
        } else if (state.activeFestival === 'cny') {
          festivalMult = 1.25;
        } else if (state.activeFestival === 'merdeka') {
          festivalMult = 1.2;
        } else if (state.activeFestival === 'deepavali') {
          xpGain = Math.round(xpGain * 1.25);
        }
        const feverMult = state.feverTimer > 0 ? state.feverMultiplier : 1.0;
        const prestigeMult = 1 + (state.prestigeLevel ?? 0) * 0.25;
        const isViralOrder =
          Boolean(state.viralDish) &&
          c.dishId === state.viralDish?.baseDishId &&
          Math.random() < 0.35;
        const viralMult = isViralOrder ? (state.viralDish?.bonusMult ?? 1.5) : 1.0;

        earnings = Math.max(
          3,
          Math.round(
            earnings *
              patienceMult *
              info.tipBonus *
              popMult *
              eventMult *
              phaseMult *
              kakiLimaMult *
              gradeMult *
              oyenMult *
              festivalMult *
              feverMult *
              prestigeMult *
              viralMult
          )
        );

        if (isViralOrder && state.viralDish) {
          spawnFloatingText(
            state,
            c.x,
            c.y,
            `🔥 VIRAL ${state.viralDish.emoji}!`,
            '#FDE047',
            1.05
          );
        }

        // Mak Cik Bawang Happy Viral WhatsApp Blast!
        if (c.archetype === 'mak_cik_bawang') {
          earnings += 35;
          state.popularity = Math.min(50, state.popularity + 3.0);
          spawnFloatingText(state, c.x, c.y + 0.25, '📱 VIRAL WHATSAPP! +3.0★', '#E879F9', 1.22);
          spawnParticles(state, c.x, c.y, 'sparkle', 10);
        }

        // v5 Regional Branch + Karma Aura + v7 Weather bonuses
        const branchRmMult =
          state.activeBranch === 'penang' ? 1.12 : state.activeBranch === 'johor' ? 1.15 : 1.0;
        const karmaMult = (state.karmaAuraTimer ?? 0) > 0 ? 1.15 : 1.0;
        const dishCat = DISH_MAP[c.dishId]?.category;
        const weatherMult =
          state.weather === 'panas_terik' && (dishCat === 'drink' || dishCat === 'dessert')
            ? 2.0
            : state.weather === 'ribut_petir' && (dishCat === 'starter' || dishCat === 'main')
              ? 1.35
              : 1.0;
        const radioTipMult = state.radioStation === 'festive' ? 1.1 : 1.0;
        const viralThreadsMult = (state.viralQueueTimer ?? 0) > 0 ? 1.5 : 1.0;
        const finalEarnings = Math.round(
          earnings * branchRmMult * karmaMult * weatherMult * radioTipMult * viralThreadsMult
        );
        const finalXp = Math.round(xpGain * (state.activeBranch === 'sarawak' ? 1.2 : 1.0));

        state.rm += finalEarnings;
        state.stats.rm_earned += finalEarnings;
        state.stats.dishes_served += 1;
        state.popularity = Math.min(50, state.popularity + (c.isVip ? 0.8 : 0.18));
        incrementDailyChallenge(state, 'serve', 1);

        // v9 Livestream "Viral Kat Threads!" progress
        if (state.threadsLive) {
          state.threadsLive.served += 1;
          if (state.threadsLive.served >= state.threadsLive.target) {
            state.threadsLive = null;
            state.viralQueueTimer = 45;
            state.nextThreadsLiveIn = 95;
            const viralBonus = Math.round(220 * (1 + (state.prestigeLevel ?? 0) * 0.25));
            state.rm += viralBonus;
            state.stats.rm_earned += viralBonus;
            state.popularity = Math.min(50, state.popularity + 2.0);
            const mid = Math.floor(state.gridSize / 2);
            spawnFloatingText(
              state,
              mid,
              state.gridSize,
              `🔥 VIRAL KAT THREADS!! 2× CROWD +RM ${viralBonus}!`,
              '#F472B6',
              1.35
            );
            spawnParticles(state, mid, state.gridSize, 'coin', 16);
            spawnParticles(state, mid, state.gridSize, 'sparkle', 14);
            sound.playLevelUp();
          }
        }

        // Tempahan Kenduri / Office Catering progress!
        if (state.catering) {
          state.catering.served += 1;
          if (state.catering.served >= state.catering.target) {
            const cReward = state.catering.rewardRm;
            const cClient = state.catering.client;
            state.rm += cReward;
            state.stats.rm_earned += cReward;
            state.popularity = Math.min(50, state.popularity + 2.0);
            const mid = Math.floor(state.gridSize / 2);
            spawnFloatingText(
              state,
              mid,
              state.gridSize,
              `📦 ${cClient} SIAP! +RM ${cReward}!`,
              '#4ADE80',
              1.35
            );
            spawnParticles(state, mid, state.gridSize, 'coin', 18);
            sound.playLevelUp();
            state.catering = null;
            state.nextCateringIn = 75;
          }
        }

        // Grab-and-go Mak Cik Karipap instant bonus!
        if ((state.karipapStock ?? 0) > 0) {
          state.karipapStock -= 1;
          state.rm += 9;
          state.stats.rm_earned += 9;
          spawnFloatingText(state, c.x, c.y - 0.35, '🥟 +RM 9 Karipap!', '#FBBF24', 0.95);
        }

        // Midnight Geng Konvoi Motor progress!
        if (state.convoy) {
          state.convoy.served += 1;
          if (state.convoy.served >= state.convoy.target) {
            const bonus = state.convoy.rewardRm;
            state.rm += bonus;
            state.stats.rm_earned += bonus;
            state.popularity = Math.min(50, state.popularity + 1.5);
            spawnFloatingText(
              state,
              Math.floor(state.gridSize / 2),
              state.gridSize,
              `🏍️ KONVOI PUAS HATI! +RM ${bonus}!`,
              '#FFE169',
              1.35
            );
            spawnParticles(state, Math.floor(state.gridSize / 2), state.gridSize, 'coin', 16);
            sound.playLevelUp();
            state.convoy = null;
          }
        }

        // Perang Mamak (Rival Shoplot Showdown) progress!
        if (state.rivalBattle) {
          state.rivalBattle.playerServed += 1;
          if (state.rivalBattle.playerServed >= state.rivalBattle.target) {
            state.rm += 450;
            state.stats.rm_earned += 450;
            state.popularity = Math.min(50, state.popularity + 2.5);
            state.rivalWins = (state.rivalWins ?? 0) + 1;
            if (!state.inventory) state.inventory = {};
            state.inventory['golden_trophy'] = (state.inventory['golden_trophy'] ?? 0) + 1;
            const mid = Math.floor(state.gridSize / 2);
            spawnFloatingText(
              state,
              mid,
              mid,
              '🏆 MENANG PERANG MAMAK! +RM 450 & PIALA!',
              '#FACC15',
              1.4
            );
            spawnParticles(state, mid, mid, 'coin', 20);
            sound.playLevelUp();
            state.rivalBattle = null;
            state.nextRivalIn = 110;
          }
        }

        // Named Regular Customers Friendship Hearts (♥ Lv.1..Lv.5)
        if (Math.random() < 0.35) {
          const reg = pick(REGULAR_CUSTOMERS);
          if (!state.regulars) state.regulars = {};
          const cur = state.regulars[reg.id] ?? { visits: 0, level: 1 };
          cur.visits += 1;
          const nextLv = Math.min(5, 1 + Math.floor(cur.visits / 3));
          if (nextLv > cur.level) {
            cur.level = nextLv;
            spawnFloatingText(state, c.x, c.y - 0.5, `❤️ ${reg.name} ♥ Lv.${cur.level}!`, '#F472B6', 1.12);
          } else if (cur.level >= 5) {
            const loyalTip = Math.max(8, Math.round(finalEarnings * 0.5));
            state.rm += loyalTip;
            state.stats.rm_earned += loyalTip;
            spawnFloatingText(state, c.x, c.y - 0.45, `❤️ ${reg.name} 2× Tip +RM ${loyalTip}`, '#F472B6', 1.0);
          }
          state.regulars[reg.id] = cur;
        }

        if (state.feverTimer <= 0) {
          state.feverMeter = Math.min(100, state.feverMeter + (c.isVip ? 20 : 11));
        }

        grantXp(state, finalXp);

        const suffix =
          state.feverTimer > 0
            ? ` 🔥${state.feverMultiplier}×`
            : c.isCombo
            ? ' 🍱COMBO'
            : isOutdoorSeat && day.isNight
            ? ' 🌙'
            : state.oyenAuraTimer > 0
            ? ' 🐈'
            : '';

        spawnFloatingText(
          state,
          c.x,
          c.y,
          `+RM ${finalEarnings}${suffix}`,
          c.isCombo ? '#FDE047' : c.isVip ? '#FFE066' : '#A7F3A0',
          c.isVip || c.isCombo ? 1.22 : 1.05
        );
        spawnParticles(state, c.x, c.y, 'coin', c.isVip || c.isCombo ? 8 : 4);
        sound.playCash();

        // Occasional funny Malaysian customer review!
        if (Math.random() < (c.isVip ? 0.55 : 0.16)) {
          if (!state.reviews) state.reviews = [];
          state.reviews.unshift({
            id: makeUid('rev'),
            author: c.name,
            stars: state.cleanliness >= 75 ? 5 : 4,
            text: pick(FUNNY_REVIEWS),
            timeLabel: day.label,
          });
          if (state.reviews.length > 14) state.reviews.length = 14;
        }

        if (Math.random() < (c.isVip ? 0.85 : 0.28) && state.crates.length < 5) {
          const dropIng = pick(INGREDIENT_LIST).id;
          state.crates.push({
            id: makeUid('crate'),
            x: c.x + (Math.random() - 0.5) * 0.3,
            y: c.y + (Math.random() - 0.5) * 0.3,
            ingredientId: dropIng,
            amount: c.isVip ? 2 : 1,
            life: 24,
            bobPhase: Math.random() * Math.PI * 2,
          });
        }

        if (table) {
          table.servedDishId = null;
          if (Math.random() < 0.6) {
            table.dirty = true;
          }
          // "Boss, Kira!" quick-tap bill tip opportunity!
          if (!table.billReady && Math.random() < 0.52) {
            table.billReady = true;
            table.billAmount = Math.max(5, Math.round(finalEarnings * 0.35));
            table.billTimer = 9;
          }
        }
        if (seat) {
          seat.occupiedBy = null;
          seat.reservedBy = null;
        }
        c.seatUid = null;
        c.satisfied = true;
        c.bubbleText = pick(info.happyLines);
        c.bubbleEmoji = '😋';
        c.bubbleTimer = 2.8;

        const freeToilet = state.furniture.find(
          (f) => f.defId === 'toilet' && !f.occupiedBy && !f.reservedBy
        );
        if (c.wantsToilet && freeToilet) {
          const tPath = findPath(
            { tx: c.x, ty: c.y },
            { tx: freeToilet.tx, ty: freeToilet.ty },
            state.gridSize,
            blocked,
            true,
            allowKL
          );
          if (tPath.length > 0) {
            freeToilet.reservedBy = c.uid;
            c.toiletUid = freeToilet.uid;
            c.state = 'walking_toilet';
            c.path = tPath;
            c.bubbleText = 'Tandas kejap ya!';
            c.bubbleEmoji = '🚻';
            c.bubbleTimer = 2.2;
            continue;
          }
        }

        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, exitTile, state.gridSize, blocked, false, allowKL);
      }
    } else if (c.state === 'walking_toilet') {
      const toilet = state.furniture.find((f) => f.uid === c.toiletUid);
      if (!toilet) {
        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, exitTile, state.gridSize, blocked, false, allowKL);
        continue;
      }
      const arrived = moveAlongPath(c, 2.5, dt);
      if (arrived) {
        toilet.occupiedBy = c.uid;
        toilet.reservedBy = null;
        c.state = 'using_toilet';
        c.eatTimer = 0;
      }
    } else if (c.state === 'using_toilet') {
      const toilet = state.furniture.find((f) => f.uid === c.toiletUid);
      c.eatTimer += dt;
      if (c.eatTimer >= 3.0) {
        if (toilet) {
          toilet.occupiedBy = null;
          toilet.dirtLevel = Math.min(100, (toilet.dirtLevel ?? 0) + 28);
          if (toilet.dirtLevel >= 75) {
            c.bubbleText = 'Aiyo, tandas kotor lah!';
            c.bubbleEmoji = '🤢';
            c.bubbleTimer = 2.5;
            state.popularity = Math.max(1, state.popularity - 0.35);
          }
        }
        c.toiletUid = null;
        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, exitTile, state.gridSize, blocked, false, allowKL);
      }
    } else if (c.state === 'leaving') {
      const arrived = moveAlongPath(c, 2.5, dt);
      if (arrived) {
        state.customers.splice(i, 1);
      }
    }
  }
}

function updateStaff(state: GameState, dt: number, blocked: Set<string>) {
  // Auto-clear orphaned ready dishes whose customer already left so stoves never clog
  for (const f of state.furniture) {
    if (isStove(f.defId) && f.readyDishId && f.readyForCustomerId && !f.reservedBy) {
      const cust = state.customers.find((c) => c.uid === f.readyForCustomerId);
      if (!cust || cust.state === 'leaving') {
        f.readyDishId = null;
        f.readyForCustomerId = null;
      }
    }
  }

  const allowKL = state.kakiLimaUnlocked;

  for (const s of state.staff) {
    if (s.bubbleTimer > 0) {
      s.bubbleTimer -= dt;
      if (s.bubbleTimer <= 0) s.bubbleText = null;
    }
    if (s.boostTimer > 0) {
      s.boostTimer = Math.max(0, s.boostTimer - dt);
    }

    const feverSpeed = state.feverTimer > 0 ? 1.4 : 1.0;
    const turboSpeed = s.boostTimer > 0 ? 1.45 : 1.0;
    const prestigeSpeed = 1 + (state.prestigeLevel ?? 0) * 0.15;
    const radioSpeed = state.radioStation === 'rock_kapak' ? 1.1 : 1.0;
    const fatigueFactor = s.stamina < 15 ? 0.55 : s.stamina < 35 ? 0.8 : 1.0;
    const moveSpeed =
      2.6 * s.speedBonus * feverSpeed * turboSpeed * prestigeSpeed * radioSpeed * fatigueFactor;

    if (s.state === 'idle' && s.stamina < 24) {
      const freeBench = state.furniture.find(
        (f) => f.defId === 'staff_bench' && !f.occupiedBy && !f.reservedBy
      );
      if (freeBench) {
        const path = findPath(
          { tx: s.x, ty: s.y },
          { tx: freeBench.tx, ty: freeBench.ty },
          state.gridSize,
          blocked,
          false,
          allowKL
        );
        if (path.length > 0 || (Math.round(s.x) === freeBench.tx && Math.round(s.y) === freeBench.ty)) {
          freeBench.reservedBy = s.uid;
          s.targetUid = freeBench.uid;
          s.path = path;
          s.state = 'walking_to_rest';
          s.bubbleText = 'Penat lah, rehat kejap...';
          s.bubbleTimer = 2.6;
          continue;
        }
      } else {
        s.stamina = Math.min(100, s.stamina + dt * 5);
      }
    }

    if (s.state === 'walking_to_rest') {
      const bench = state.furniture.find((f) => f.uid === s.targetUid);
      if (!bench) {
        s.state = 'idle';
        continue;
      }
      if (moveAlongPath(s, moveSpeed, dt)) {
        bench.occupiedBy = s.uid;
        bench.reservedBy = null;
        s.state = 'resting';
        s.bubbleText = 'Kopi break ☕';
        s.bubbleTimer = 3.0;
      }
      continue;
    }

    if (s.state === 'resting') {
      const bench = state.furniture.find((f) => f.uid === s.targetUid);
      s.stamina = Math.min(100, s.stamina + dt * 22);
      if (s.stamina >= 92 || !bench) {
        if (bench) bench.occupiedBy = null;
        s.targetUid = null;
        s.state = 'idle';
        s.bubbleText = 'Ready balik boss! 💪';
        s.bubbleTimer = 2.2;
      }
      continue;
    }

    // CHEF AI
    if (s.role === 'chef') {
      if (s.state === 'idle') {
        const orderedCustomerIds = new Set<string>();
        for (const f of state.furniture) {
          if (f.cookingOrderId) orderedCustomerIds.add(f.cookingOrderId);
          if (f.readyForCustomerId) orderedCustomerIds.add(f.readyForCustomerId);
        }
        for (const other of state.staff) {
          if (other.carryingForCustomerId) orderedCustomerIds.add(other.carryingForCustomerId);
        }

        const waitingCustomer = state.customers.find(
          (c) =>
            (c.state === 'seated_ordering' || c.state === 'waiting_food') &&
            !orderedCustomerIds.has(c.uid)
        );

        const freeStove = state.furniture.find(
          (f) =>
            isStove(f.defId) &&
            !f.occupiedBy &&
            !f.reservedBy &&
            !f.cookingOrderId &&
            !f.readyDishId
        );

        if (waitingCustomer && freeStove) {
          const path = findPath(
            { tx: s.x, ty: s.y },
            { tx: freeStove.tx, ty: freeStove.ty },
            state.gridSize,
            blocked,
            true,
            allowKL
          );
          const alreadyAdjacent =
            Math.abs(Math.round(s.x) - freeStove.tx) + Math.abs(Math.round(s.y) - freeStove.ty) === 1;
          if (path.length > 0 || alreadyAdjacent) {
            freeStove.reservedBy = s.uid;
            freeStove.cookingOrderId = waitingCustomer.uid;
            waitingCustomer.state = 'waiting_food';
            s.targetUid = freeStove.uid;
            s.path = path;
            s.state = 'walking_to_stove';
          }
        } else {
          s.stamina = Math.min(100, s.stamina + dt * 3.5);
        }
      } else if (s.state === 'walking_to_stove') {
        const stove = state.furniture.find((f) => f.uid === s.targetUid);
        if (!stove || !stove.cookingOrderId) {
          if (stove) stove.reservedBy = null;
          s.targetUid = null;
          s.state = 'idle';
          continue;
        }
        if (moveAlongPath(s, moveSpeed, dt)) {
          stove.occupiedBy = s.uid;
          stove.reservedBy = null;
          const cust = state.customers.find((c) => c.uid === stove.cookingOrderId);
          const dish = cust ? DISH_MAP[cust.dishId] : null;
          const stoveDef = FURNITURE_MAP[stove.defId];
          const stoveMult = stoveDef?.cookSpeedBonus ?? 1.0;
          stove.cookProgress = 0;
          stove.cookDuration = (dish?.cookTime ?? 3.6) / (stoveMult * s.speedBonus);
          s.state = 'cooking';
          s.facing = stove.tx - stove.ty >= s.x - s.y ? 1 : -1;
        }
      } else if (s.state === 'cooking') {
        const stove = state.furniture.find((f) => f.uid === s.targetUid);
        if (!stove || !stove.cookingOrderId) {
          if (stove) {
            stove.occupiedBy = null;
            stove.cookProgress = 0;
          }
          s.targetUid = null;
          s.state = 'idle';
          continue;
        }
        const cust = state.customers.find((c) => c.uid === stove.cookingOrderId);
        if (!cust || cust.state === 'leaving') {
          stove.occupiedBy = null;
          stove.cookingOrderId = null;
          stove.cookProgress = 0;
          s.targetUid = null;
          s.state = 'idle';
          continue;
        }

        const speedMult = feverSpeed * turboSpeed * fatigueFactor;
        stove.cookProgress =
          (stove.cookProgress ?? 0) + (dt * speedMult) / Math.max(0.6, stove.cookDuration ?? 3.5);
        s.stamina = Math.max(0, s.stamina - dt * 2.2);
        s.animPhase += dt * 10;

        if (Math.random() < dt * 4.5) {
          spawnParticles(state, stove.tx, stove.ty, 'flame', 1);
        }

        if (stove.cookProgress >= 1) {
          stove.cookProgress = 0;
          stove.occupiedBy = null;
          stove.readyDishId = cust.dishId;
          stove.readyForCustomerId = cust.uid;
          stove.cookingOrderId = null;
          s.targetUid = null;
          s.state = 'idle';
          grantStaffXp(state, s, 4);
          spawnParticles(state, stove.tx, stove.ty, 'steam', 3);
        }
      }
    }

    // WAITER AI
    if (s.role === 'waiter') {
      if (s.state === 'idle') {
        const readyStove = state.furniture.find(
          (f) => isStove(f.defId) && f.readyDishId && f.readyForCustomerId && !f.reservedBy
        );
        if (readyStove) {
          const path = findPath(
            { tx: s.x, ty: s.y },
            { tx: readyStove.tx, ty: readyStove.ty },
            state.gridSize,
            blocked,
            true,
            allowKL
          );
          const adj =
            Math.abs(Math.round(s.x) - readyStove.tx) + Math.abs(Math.round(s.y) - readyStove.ty) === 1;
          if (path.length > 0 || adj) {
            readyStove.reservedBy = s.uid;
            s.targetUid = readyStove.uid;
            s.path = path;
            s.state = 'walking_to_pickup';
          }
        } else {
          const hasCleaner = state.staff.some((st) => st.role === 'cleaner');
          if (!hasCleaner) {
            const dirtyTable = state.furniture.find(
              (f) => isTable(f.defId) && f.dirty && !f.reservedBy
            );
            if (dirtyTable) {
              const path = findPath(
                { tx: s.x, ty: s.y },
                { tx: dirtyTable.tx, ty: dirtyTable.ty },
                state.gridSize,
                blocked,
                true,
                allowKL
              );
              const adj =
                Math.abs(Math.round(s.x) - dirtyTable.tx) + Math.abs(Math.round(s.y) - dirtyTable.ty) === 1;
              if (path.length > 0 || adj) {
                dirtyTable.reservedBy = s.uid;
                s.targetUid = dirtyTable.uid;
                s.path = path;
                s.state = 'walking_to_clean';
                continue;
              }
            }
          }
          s.stamina = Math.min(100, s.stamina + dt * 3.5);
        }
      } else if (s.state === 'walking_to_pickup') {
        const stove = state.furniture.find((f) => f.uid === s.targetUid);
        if (!stove || !stove.readyDishId) {
          if (stove) stove.reservedBy = null;
          s.targetUid = null;
          s.state = 'idle';
          continue;
        }
        if (moveAlongPath(s, moveSpeed, dt)) {
          s.carryingDishId = stove.readyDishId;
          s.carryingForCustomerId = stove.readyForCustomerId ?? null;
          stove.readyDishId = null;
          stove.readyForCustomerId = null;
          stove.reservedBy = null;

          const cust = state.customers.find((c) => c.uid === s.carryingForCustomerId);
          const table = cust ? state.furniture.find((f) => f.uid === cust.tableUid) : null;
          if (!cust || !table || cust.state === 'leaving') {
            s.carryingDishId = null;
            s.carryingForCustomerId = null;
            s.targetUid = null;
            s.state = 'idle';
            continue;
          }

          const path = findPath(
            { tx: s.x, ty: s.y },
            { tx: table.tx, ty: table.ty },
            state.gridSize,
            blocked,
            true,
            allowKL
          );
          s.targetUid = table.uid;
          s.path = path;
          s.state = 'carrying_food';
        }
      } else if (s.state === 'carrying_food') {
        const table = state.furniture.find((f) => f.uid === s.targetUid);
        const cust = state.customers.find((c) => c.uid === s.carryingForCustomerId);
        if (!table || !cust || cust.state === 'leaving') {
          s.carryingDishId = null;
          s.carryingForCustomerId = null;
          s.targetUid = null;
          s.state = 'idle';
          continue;
        }
        if (moveAlongPath(s, moveSpeed, dt)) {
          table.servedDishId = s.carryingDishId;
          cust.state = 'eating';
          cust.eatTimer = 0;
          cust.bubbleText = 'Wah, bau sedap! 😍';
          cust.bubbleEmoji = DISH_MAP[cust.dishId]?.emoji ?? '🍛';
          cust.bubbleTimer = 2.2;
          s.stamina = Math.max(0, s.stamina - 4);
          s.carryingDishId = null;
          s.carryingForCustomerId = null;
          s.targetUid = null;
          s.state = 'idle';
          grantStaffXp(state, s, 4);
          spawnParticles(state, table.tx, table.ty, 'heart', 3);
        }
      } else if (s.state === 'walking_to_clean' || s.state === 'cleaning') {
        handleCleaningStep(state, s, dt, moveSpeed);
      }
    }

    // CLEANER AI
    if (s.role === 'cleaner') {
      if (s.state === 'idle') {
        const dirtyTarget =
          state.furniture.find((f) => isTable(f.defId) && f.dirty && !f.reservedBy) ??
          state.furniture.find(
            (f) => f.defId === 'toilet' && (f.dirtLevel ?? 0) >= 25 && !f.occupiedBy && !f.reservedBy
          );

        if (dirtyTarget) {
          const path = findPath(
            { tx: s.x, ty: s.y },
            { tx: dirtyTarget.tx, ty: dirtyTarget.ty },
            state.gridSize,
            blocked,
            true,
            allowKL
          );
          const adj =
            Math.abs(Math.round(s.x) - dirtyTarget.tx) + Math.abs(Math.round(s.y) - dirtyTarget.ty) === 1;
          if (path.length > 0 || adj) {
            dirtyTarget.reservedBy = s.uid;
            s.targetUid = dirtyTarget.uid;
            s.path = path;
            s.state = 'walking_to_clean';
          }
        } else {
          s.stamina = Math.min(100, s.stamina + dt * 4);
        }
      } else if (s.state === 'walking_to_clean' || s.state === 'cleaning') {
        handleCleaningStep(state, s, dt, moveSpeed);
      }
    }
  }
}

function handleCleaningStep(state: GameState, s: StaffMember, dt: number, moveSpeed: number) {
  const target = state.furniture.find((f) => f.uid === s.targetUid);
  const alreadyClean =
    !target ||
    (isTable(target.defId) && !target.dirty) ||
    (target.defId === 'toilet' && ((target.dirtLevel ?? 0) < 10 || Boolean(target.occupiedBy)));
  if (alreadyClean) {
    if (target && target.reservedBy === s.uid) target.reservedBy = null;
    s.targetUid = null;
    s.path = [];
    s.state = 'idle';
    return;
  }
  if (s.state === 'walking_to_clean') {
    if (moveAlongPath(s, moveSpeed, dt)) {
      s.state = 'cleaning';
      s.workTimer = 0;
    }
  } else if (s.state === 'cleaning') {
    s.workTimer += dt * (s.role === 'cleaner' ? 1.45 : 0.9);
    s.animPhase += dt * 11;
    s.stamina = Math.max(0, s.stamina - dt * 2.5);
    if (s.workTimer >= 1.5) {
      target.dirty = false;
      target.dirtLevel = 0;
      target.reservedBy = null;
      s.targetUid = null;
      s.state = 'idle';
      grantStaffXp(state, s, 5);
      spawnParticles(state, target.tx, target.ty, 'sparkle', 6);
      sound.playClean();
    }
  }
}

// KUCING OYEN (Wandering Malaysian Street Celebrity -> Permanent Adopted Mascot!)
function updateOyen(state: GameState, dt: number, blocked: Set<string>) {
  if (state.oyenAuraTimer > 0) {
    state.oyenAuraTimer = Math.max(0, state.oyenAuraTimer - dt);
  }
  if (state.oyenFeedCooldown > 0) {
    state.oyenFeedCooldown = Math.max(0, state.oyenFeedCooldown - dt);
    if (state.oyenFeedCooldown === 0 && state.oyen && state.oyenAdopted) {
      state.oyen.fed = false;
    }
  }

  if (!state.oyen) {
    state.nextOyenIn -= dt;
    if (state.nextOyenIn <= 0) {
      const startTile = getSidewalkEntranceTile(state.gridSize);
      const bedSpot = { tx: 0, ty: Math.max(1, state.gridSize - 2) };
      const candidates = state.oyenAdopted
        ? [bedSpot]
        : [
            { tx: Math.max(0, startTile.tx - 2), ty: state.gridSize },
            { tx: Math.min(state.gridSize - 1, startTile.tx + 2), ty: state.gridSize },
            { tx: startTile.tx, ty: state.gridSize - 2 },
            { tx: Math.max(1, startTile.tx - 1), ty: state.gridSize - 1 },
          ].filter((pt) => !blocked.has(`${pt.tx},${pt.ty}`));

      const spot = candidates.length > 0 ? pick(candidates) : { tx: startTile.tx, ty: state.gridSize };
      const path = findPath(startTile, spot, state.gridSize, blocked, false, true);

      state.oyen = {
        x: state.oyenAdopted ? bedSpot.tx : 0.2,
        y: state.oyenAdopted ? bedSpot.ty : state.gridSize,
        path: state.oyenAdopted ? [] : [{ tx: startTile.tx, ty: state.gridSize }, ...path],
        state: state.oyenAdopted ? 'hanging_out' : 'entering',
        stayTimer: state.oyenAdopted ? 9999 : 28,
        petted: false,
        fed: false,
        bubbleText: state.oyenAdopted ? 'Oyen jaga kedai! 🐾👑' : 'Meow~ ada ikan bilis? 🐈',
        bubbleTimer: 4.5,
        animPhase: 0,
        facing: 1,
      };
      if (!state.oyenAdopted) sound.playMeow();
    }
    return;
  }

  const oyen = state.oyen;
  if (oyen.bubbleTimer > 0) {
    oyen.bubbleTimer -= dt;
    if (oyen.bubbleTimer <= 0) oyen.bubbleText = null;
  }

  if (oyen.state === 'entering') {
    if (moveAlongPath(oyen, 1.75, dt)) {
      oyen.state = 'hanging_out';
      oyen.bubbleText = oyen.fed ? 'Purrrr~ kenyang! ❤️' : 'Meow~ tap me boss!';
      oyen.bubbleTimer = 4.2;
    }
  } else if (oyen.state === 'hanging_out') {
    if (!state.oyenAdopted) {
      oyen.stayTimer -= dt;
    }
    oyen.animPhase += dt * 3;
    if (Math.random() < dt * 0.16 && !oyen.bubbleText) {
      oyen.bubbleText = state.oyenAdopted
        ? pick(['Purrrr~ Tilam selesa! 🐾', 'Boss Oyen here 👑', 'Nak ikan bilis~'])
        : pick(['Meow~ 🐾', 'Nak ikan bilis...', 'Purrrr~']);
      oyen.bubbleTimer = 2.6;
    }
    if (!state.oyenAdopted && oyen.stayTimer <= 0) {
      oyen.state = 'leaving';
      oyen.bubbleText = 'Bye meow! 🐾';
      oyen.bubbleTimer = 2.5;
      oyen.path = findPath(
        { tx: oyen.x, ty: oyen.y },
        { tx: state.gridSize - 1, ty: state.gridSize },
        state.gridSize,
        blocked,
        false,
        true
      );
    }
  } else if (oyen.state === 'leaving') {
    if (moveAlongPath(oyen, 1.9, dt)) {
      state.oyen = null;
      state.nextOyenIn = 75 + Math.random() * 35;
    }
  }
}

export function petOyen(state: GameState): boolean {
  if (!state.oyen) return false;
  const oyen = state.oyen;
  sound.playMeow();
  spawnParticles(state, oyen.x, oyen.y, 'heart', 8);
  if (!oyen.petted) {
    oyen.petted = true;
    state.popularity = Math.min(50, state.popularity + 0.5);
    spawnFloatingText(state, oyen.x, oyen.y, '🐈 Purrrr! +0.5★', '#FFB366', 1.1);
  } else {
    spawnFloatingText(state, oyen.x, oyen.y, '🐈 Meow~ ❤️', '#FFB366', 1.0);
  }
  oyen.bubbleText = 'Purrrr~ syoknya! ❤️';
  oyen.bubbleTimer = 3.2;
  return true;
}

export function feedOyen(state: GameState): boolean {
  if (!state.oyen) return false;
  const oyen = state.oyen;
  if (oyen.fed) {
    petOyen(state);
    return true;
  }
  if (state.rm < 5) return false;
  state.rm -= 5;
  oyen.fed = true;
  oyen.petted = true;
  oyen.stayTimer = Math.max(oyen.stayTimer, 14);
  state.oyenAuraTimer = 30;
  state.oyenFeedsCount += 1;
  state.oyenFeedCooldown = 55;
  state.popularity = Math.min(50, state.popularity + 1.0);

  // Adopt Oyen permanently after 3 feeds!
  if (state.oyenFeedsCount >= 3 && !state.oyenAdopted) {
    state.oyenAdopted = true;
    oyen.stayTimer = 9999;
    spawnFloatingText(state, oyen.x, oyen.y + 0.2, '👑 OYEN ADOPTED! Tilam Oyen Unlocked!', '#FFE066', 1.3);
    spawnParticles(state, oyen.x, oyen.y, 'coin', 12);
    sound.playLevelUp();
  }

  const dropIng = pick(INGREDIENT_LIST).id;
  state.crates.push({
    id: makeUid('crate'),
    x: Math.max(0.4, Math.min(state.gridSize - 0.6, oyen.x + 0.35)),
    y: oyen.y,
    ingredientId: dropIng,
    amount: 1,
    life: 24,
    bobPhase: 0,
  });

  oyen.bubbleText = state.oyenAdopted
    ? 'Oyen sayang Boss! 🐾👑'
    : `Ikan bilis padu! (${state.oyenFeedsCount}/3 to Adopt)`;
  oyen.bubbleTimer = 4.2;
  spawnFloatingText(state, oyen.x, oyen.y, '🐈 OYEN AURA! +20% Tips (30s)', '#FFD166', 1.2);
  spawnParticles(state, oyen.x, oyen.y, 'heart', 10);
  spawnParticles(state, oyen.x, oyen.y, 'sparkle', 8);
  sound.playMeow();
  return true;
}

// TAPAU & DELIVERY RIDER COUNTER (Abang Rider Express Queue!)
function updateTapau(state: GameState, dt: number) {
  if (state.tapauOrder) {
    state.tapauOrder.remaining -= dt;
    if (state.tapauOrder.remaining <= 0) {
      state.tapauOrder = null;
      state.tapauStreak = 0;
      state.nextTapauIn = 26 + Math.random() * 14;
    }
    return;
  }

  state.nextTapauIn -= dt;
  if (state.nextTapauIn <= 0) {
    const platforms: Array<{ name: 'GrabMakan' | 'PandaMakan' | 'ShopeeFood'; color: string }> = [
      { name: 'GrabMakan', color: '#16A34A' },
      { name: 'PandaMakan', color: '#E11D48' },
      { name: 'ShopeeFood', color: '#EA580C' },
    ];
    const plat = pick(platforms);
    const riderNames = ['Abang Zul', 'Bro Amirul', 'Khai Rider', 'Firdaus', 'Siva Express'];
    const d1 = state.activeMenu.main;
    const d2 = state.activeMenu.drink;
    const packsNeeded = 3 + (state.tapauStreak >= 3 ? 1 : 0);
    const basePrice =
      getDishPrice(d1, state.dishLevels[d1] ?? 1) + getDishPrice(d2, state.dishLevels[d2] ?? 1);
    const streakBonus = 1 + Math.min(1.0, state.tapauStreak * 0.25);
    const rewardRm = Math.round(basePrice * 1.65 * streakBonus);

    state.tapauOrder = {
      id: makeUid('tapau'),
      riderName: pick(riderNames),
      platform: plat.name,
      color: plat.color,
      dishIds: [d1, d2],
      packsDone: 0,
      packsNeeded,
      remaining: 26,
      duration: 26,
      rewardRm,
    };
    sound.playOrderPop();
  }
}

export function packTapauOrder(state: GameState): { completed: boolean; rewardRm?: number } {
  const order = state.tapauOrder;
  if (!order) return { completed: false };

  order.packsDone += 1;
  const rx = state.gridSize - 1.2;
  const ry = state.gridSize + 0.5;
  sound.playTapauPack();
  spawnParticles(state, rx, ry, 'sparkle', 5);

  if (order.packsDone < order.packsNeeded) {
    spawnFloatingText(state, rx, ry, `🥡 Bungkus ${order.packsDone}/${order.packsNeeded}!`, '#FFF3B0', 1.0);
    return { completed: false };
  }

  // Dispatched!
  const feverMult = state.feverTimer > 0 ? state.feverMultiplier : 1.0;
  const earned = Math.round(order.rewardRm * feverMult);
  state.rm += earned;
  state.stats.rm_earned += earned;
  state.stats.dishes_served += 1;
  state.tapauStreak += 1;
  state.popularity = Math.min(50, state.popularity + 0.45);
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + 12);
  }
  grantXp(state, 14);
  spawnFloatingText(
    state,
    rx,
    ry,
    `🛵 TAPAU DONE! +RM ${earned} (🔥${state.tapauStreak}× Streak)`,
    '#86EFAC',
    1.22
  );
  spawnParticles(state, rx, ry, 'coin', 10);
  sound.playCash();

  state.tapauOrder = null;
  state.nextTapauIn = 24 + Math.random() * 14;
  return { completed: true, rewardRm: earned };
}

// KAKI LIMA NIGHT BUSKER (Acoustic Malam / Supper Vibes)
function updateBusker(state: GameState, dt: number) {
  const day = getDayPhaseInfo(state.timeOfDay);

  if (state.busker) {
    const b = state.busker;
    b.animPhase += dt * (b.musicTimer > 0 ? 7.5 : 2.5);
    if (b.musicTimer > 0) {
      b.musicTimer = Math.max(0, b.musicTimer - dt);
      if (Math.random() < dt * 1.4) {
        spawnFloatingText(state, b.x, b.y - 0.1, pick(['♪', '♫', '🎸']), '#FDE047', 0.95);
      }
      if (b.musicTimer === 0) {
        b.bubbleText = 'Terima kasih boss! 🎸';
      }
    } else {
      b.stayTimer -= dt;
      if (b.stayTimer <= 0 || !day.isNight) {
        state.busker = null;
        state.nextBuskerIn = 50 + Math.random() * 30;
      }
    }
    return;
  }

  if (day.isNight) {
    state.nextBuskerIn -= dt;
    if (state.nextBuskerIn <= 0) {
      state.busker = {
        x: 0.45,
        y: state.gridSize + 0.25,
        tipped: false,
        musicTimer: 0,
        stayTimer: 32,
        bubbleText: 'Tip RM 10 for live acoustic! 🎸',
        animPhase: 0,
      };
      sound.playGuitarStrum();
    }
  }
}

export function tipBusker(state: GameState): boolean {
  if (!state.busker) return false;
  if (state.busker.musicTimer > 0) return false;
  if (state.rm < 10) return false;
  state.rm -= 10;
  state.busker.tipped = true;
  state.busker.musicTimer = 45;
  state.busker.stayTimer = 45;
  state.busker.bubbleText = '🎶 Lagu Malam Mamak! (-50% Wait Drain)';
  state.popularity = Math.min(50, state.popularity + 1.0);
  spawnFloatingText(state, state.busker.x, state.busker.y, '🎸 LIVE MUSIC 45s! Chill Crowd!', '#FDE047', 1.18);
  spawnParticles(state, state.busker.x, state.busker.y, 'sparkle', 10);
  sound.playGuitarStrum();
  return true;
}

// RARE TNB BLACKOUT MINI-EVENT (Malam / Supper 2AM)
function updateBlackout(state: GameState, dt: number) {
  const day = getDayPhaseInfo(state.timeOfDay);
  if (state.blackout) {
    state.blackout.remaining -= dt;
    if (state.blackout.remaining <= 0) {
      state.blackout = null;
      state.nextBlackoutIn = 140 + Math.random() * 60;
      sound.playPowerRestore();
    }
    return;
  }

  if (day.isNight) {
    state.nextBlackoutIn -= dt;
    if (state.nextBlackoutIn <= 0) {
      state.blackout = {
        remaining: 18,
        duration: 18,
      };
      const mid = Math.floor(state.gridSize / 2);
      spawnFloatingText(state, mid, mid, '⚡ TNB BLACKOUT! Flip Fuse Box!', '#FACC15', 1.25);
      sound.playStamp(false);
    }
  }
}

export function fixBlackout(state: GameState): boolean {
  if (!state.blackout) return false;
  state.blackout = null;
  state.nextBlackoutIn = 150 + Math.random() * 60;
  state.rm += 45;
  state.stats.rm_earned += 45;
  state.popularity = Math.min(50, state.popularity + 1.5);
  grantXp(state, 20);
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, '💡 POWER RESTORED! +RM 45 Hero Bonus!', '#FEF08A', 1.3);
  spawnParticles(state, mid, mid, 'sparkle', 16);
  sound.playPowerRestore();
  return true;
}

// DBKL / KKM HYGIENE INSPECTION
function updateInspector(state: GameState, dt: number, blocked: Set<string>) {
  const allowKL = state.kakiLimaUnlocked;
  const entry = allowKL ? getSidewalkEntranceTile(state.gridSize) : getEntranceTile(state.gridSize);

  if (!state.inspector) {
    state.nextInspectionIn -= dt;
    if (state.nextInspectionIn <= 0) {
      state.inspector = {
        phase: 'warning',
        countdown: 15,
        x: entry.tx,
        y: entry.ty + 0.8,
        path: [],
        inspectTimer: 0,
        bubbleText: null,
        animPhase: 0,
        facing: 1,
      };
      sound.playOrderPop();
    }
    return;
  }

  const insp = state.inspector;
  if (insp.phase === 'warning') {
    insp.countdown -= dt;
    if (insp.countdown <= 0) {
      const center = { tx: Math.floor(state.gridSize / 2), ty: Math.floor(state.gridSize / 2) };
      const path = findPath(entry, center, state.gridSize, blocked, false, allowKL);
      insp.phase = 'entering';
      insp.x = entry.tx;
      insp.y = entry.ty + 0.6;
      insp.path = [{ tx: entry.tx, ty: entry.ty }, ...path];
      insp.bubbleText = 'DBKL Spot Check! 📋';
    }
  } else if (insp.phase === 'entering') {
    if (moveAlongPath(insp, 2.2, dt)) {
      insp.phase = 'inspecting';
      insp.inspectTimer = 3.8;
      insp.bubbleText = 'Checking tables & Tandas... 🔍';
    }
  } else if (insp.phase === 'inspecting') {
    insp.inspectTimer -= dt;
    insp.animPhase += dt * 4;
    if (insp.inspectTimer <= 0) {
      const clean = Math.round(state.cleanliness);
      if (clean >= 85) {
        state.hygieneGrade = 'A';
        state.rm += 60;
        state.stats.rm_earned += 60;
        state.popularity = Math.min(50, state.popularity + 1.2);
        grantXp(state, 28);
        insp.bubbleText = 'Cemerlang! GRED A! 🏆';
        spawnFloatingText(state, insp.x, insp.y, '🏆 GRED A! +RM 60 (+15% Tips)', '#7CE8C8', 1.3);
        spawnParticles(state, insp.x, insp.y, 'sparkle', 14);
        sound.playStamp(true);
      } else if (clean >= 60) {
        state.hygieneGrade = 'B';
        state.rm += 20;
        state.stats.rm_earned += 20;
        insp.bubbleText = 'Not bad — GRED B! 📋';
        spawnFloatingText(state, insp.x, insp.y, '📋 GRED B (+RM 20)', '#FFE066', 1.15);
        sound.playStamp(true);
      } else {
        state.hygieneGrade = 'C';
        state.popularity = Math.max(1, state.popularity - 0.6);
        insp.bubbleText = 'Kemas sikit ya boss! GRED C';
        spawnFloatingText(state, insp.x, insp.y, '⚠️ GRED C — Clean up!', '#FF7B7B', 1.15);
        sound.playStamp(false);
      }

      insp.phase = 'leaving';
      insp.path = findPath({ tx: insp.x, ty: insp.y }, entry, state.gridSize, blocked, false, allowKL);
    }
  } else if (insp.phase === 'leaving') {
    if (moveAlongPath(insp, 2.4, dt)) {
      state.inspector = null;
      state.nextInspectionIn = 115 + Math.random() * 35;
    }
  }
}

// PASSING MALAYSIAN STREET TRAFFIC (Kapcai Motorbikes & Myvi Cars)
function updateVehicles(state: GameState, dt: number) {
  state.nextVehicleIn -= dt;
  if (state.nextVehicleIn <= 0 && state.vehicles.length < 4) {
    const r = Math.random();
    const kind = r < 0.42 ? 'kapcai' : r < 0.72 ? 'myvi' : r < 0.88 ? 'teksi' : 'lori_milo';
    const lane: 0 | 1 = Math.random() < 0.5 ? 0 : 1;
    const dir: 1 | -1 = lane === 0 ? 1 : -1;
    const colors =
      kind === 'myvi'
        ? ['#E63946', '#F4C430', '#3B82F6', '#E5E7EB', '#2A9D8F']
        : ['#D93829', '#1D4ED8', '#10B981', '#F59E0B'];
    state.vehicles.push({
      id: makeUid('veh'),
      kind,
      lane,
      pos: dir === 1 ? -3.0 : state.gridSize + 3.0,
      speed:
        kind === 'kapcai'
          ? 3.2 + Math.random() * 1.1
          : kind === 'lori_milo'
            ? 1.9 + Math.random() * 0.5
            : 2.3 + Math.random() * 0.8,
      color: pick(colors),
      dir,
    });
    state.nextVehicleIn = 2.6 + Math.random() * 3.4;
  }

  for (let i = state.vehicles.length - 1; i >= 0; i--) {
    const v = state.vehicles[i];
    v.pos += v.dir * v.speed * dt;
    if (v.pos < -4 || v.pos > state.gridSize + 4) {
      state.vehicles.splice(i, 1);
    }
  }
}

function updateEvents(state: GameState, dt: number) {
  if (state.activeEvent) {
    state.activeEvent.remaining -= dt;
    if (state.activeEvent.remaining <= 0) {
      state.activeEvent = null;
      state.nextEventIn = 38 + Math.random() * 25;
    }
  } else {
    state.nextEventIn -= dt;
    if (state.nextEventIn <= 0) {
      const day = getDayPhaseInfo(state.timeOfDay);
      const types: EventType[] =
        day.isNight
          ? ['bola_match', 'hujan_lebat', 'food_blogger', 'bola_match']
          : ['lunch_rush', 'hujan_lebat', 'food_blogger'];
      const chosen = pick(types);
      const info = EVENTS_DATA[chosen];
      state.activeEvent = {
        type: chosen,
        title: info.title,
        subtitle: info.subtitle,
        emoji: info.emoji,
        remaining: info.duration,
        duration: info.duration,
        accentColor: info.accentColor,
      };
      sound.playOrderPop();
    }
  }
}

export function stepSimulation(state: GameState, rawDt: number) {
  const dt = Math.min(0.08, rawDt) * state.gameSpeed;
  state.totalTimePlayed += dt;

  state.timeOfDay = (state.timeOfDay + dt) % DAY_CYCLE_SECONDS;

  if (state.feverTimer > 0) {
    state.feverTimer = Math.max(0, state.feverTimer - dt);
    if (state.feverTimer === 0) {
      state.feverMeter = 0;
      state.feverMultiplier = 2.0;
    }
  }
  if ((state.viralQueueTimer ?? 0) > 0) {
    state.viralQueueTimer = Math.max(0, (state.viralQueueTimer ?? 0) - dt);
  }
  if (!state.dailyChallenges || state.dailyChallenges.date !== getLocalDateKey()) {
    state.dailyChallenges = createFreshDailyChallenges();
  }

  const blocked = buildBlockedSet(state.furniture);

  // Spawn customers
  state.spawnTimer -= dt;
  const maxCustomers = Math.max(4, state.furniture.filter((f) => isChair(f.defId)).length + 1);
  if (state.spawnTimer <= 0 && state.customers.length < maxCustomers) {
    spawnCustomer(state, blocked);
    const popSpeed = Math.max(0.45, 1.3 - state.popularity * 0.018);
    const eventSpeed =
      state.activeEvent?.type === 'lunch_rush' || state.activeEvent?.type === 'bola_match'
        ? 0.55
        : 1.0;
    const feverSpawn = state.feverTimer > 0 ? 0.55 : 1.0;
    const viralSpawn = (state.viralQueueTimer ?? 0) > 0 ? 0.5 : 1.0;
    state.spawnTimer = (2.1 + Math.random() * 1.4) * popSpeed * eventSpeed * feverSpawn * viralSpawn;
  }

  updateEvents(state, dt);
  updateCustomers(state, dt, blocked);
  updateStaff(state, dt, blocked);
  updateOyen(state, dt, blocked);
  updateTapau(state, dt);
  updateBusker(state, dt);
  updateBlackout(state, dt);
  updateInspector(state, dt, blocked);
  updateVehicles(state, dt);
  updateV5Encounters(state, dt);

  // Auto-Milo Dispenser: passive stamina recharge for all staff
  const miloDispensers = state.furniture.filter((f) => f.defId === 'milo_dispenser').length;
  if (miloDispensers > 0) {
    const recharge = miloDispensers * 3.8 * dt;
    for (const st of state.staff) {
      st.stamina = Math.min(100, st.stamina + recharge);
    }
  }

  // Robot Mop Express: automatically cleans 1 dirty table or toilet every 6s (faster with multiple)
  const robotMops = state.furniture.filter((f) => f.defId === 'robot_mop').length;
  if (robotMops > 0) {
    state.autoMopTimer = (state.autoMopTimer ?? 6) - dt * robotMops;
    if (state.autoMopTimer <= 0) {
      const dirtyTarget =
        state.furniture.find((f) => isTable(f.defId) && f.dirty && !f.reservedBy) ??
        state.furniture.find(
          (f) => f.defId === 'toilet' && (f.dirtLevel ?? 0) >= 20 && !f.occupiedBy && !f.reservedBy
        );
      if (dirtyTarget) {
        dirtyTarget.dirty = false;
        dirtyTarget.dirtLevel = 0;
        spawnParticles(state, dirtyTarget.tx, dirtyTarget.ty, 'sparkle', 8);
        spawnFloatingText(state, dirtyTarget.tx, dirtyTarget.ty, '🤖 Mop Express!', '#00D2D3', 0.95);
        sound.playClean();
        state.autoMopTimer = 6;
      } else {
        state.autoMopTimer = 2;
      }
    }
  }

  computeMetrics(state);
  stepVisualEffects(state, dt);

  // Update dropped ingredient crates
  for (let i = state.crates.length - 1; i >= 0; i--) {
    const cr = state.crates[i];
    cr.life -= dt;
    cr.bobPhase += dt * 4.2;
    if (cr.life <= 0) {
      collectCrate(state, cr.id, true);
    }
  }
}

export function stepVisualEffects(state: GameState, dt: number) {
  // Update floating texts
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.z += dt * 32;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }

  // Update particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.kind === 'coin') p.vz -= 75 * dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
}

// DIRECT INTERACTIVE PLAYER ACTIONS
export function triggerWokHeiBoost(state: GameState, stoveUid: string): boolean {
  const stove = state.furniture.find((f) => f.uid === stoveUid);
  if (!stove || !isStove(stove.defId) || !stove.cookingOrderId) return false;
  const now = performance.now();
  if (stove.lastWokBoostAt && now - stove.lastWokBoostAt < 450) return false;

  stove.lastWokBoostAt = now;
  stove.cookProgress = Math.min(0.99, (stove.cookProgress ?? 0) + 0.38);
  state.rm += 1;
  state.stats.rm_earned += 1;
  state.stats.wok_boosts += 1;
  incrementDailyChallenge(state, 'wok', 1);
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + 3);
  }
  spawnFloatingText(state, stove.tx, stove.ty, '🔥 WOK HEI! +RM 1', '#FF9F43', 1.12);
  spawnParticles(state, stove.tx, stove.ty, 'flame', 10);
  sound.playWokSizzle();
  return true;
}

export function triggerManualClean(state: GameState, furnUid: string): boolean {
  const f = state.furniture.find((item) => item.uid === furnUid);
  if (!f) return false;
  const isDirtyTable = isTable(f.defId) && f.dirty;
  const isDirtyToilet = f.defId === 'toilet' && (f.dirtLevel ?? 0) >= 20 && !f.occupiedBy;
  if (!isDirtyTable && !isDirtyToilet) return false;

  f.dirty = false;
  f.dirtLevel = 0;
  f.reservedBy = null;
  state.rm += 2;
  state.stats.rm_earned += 2;
  state.stats.manual_cleans += 1;
  incrementDailyChallenge(state, 'clean', 1);
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + 4);
  }
  spawnFloatingText(state, f.tx, f.ty, '✨ Kilat! +RM 2', '#7CE8C8', 1.08);
  spawnParticles(state, f.tx, f.ty, 'sparkle', 10);
  sound.playClean();
  return true;
}

export function collectCrate(state: GameState, crateId: string, silent = false): boolean {
  const idx = state.crates.findIndex((c) => c.id === crateId);
  if (idx === -1) return false;
  const crate = state.crates[idx];
  state.crates.splice(idx, 1);

  state.ingredients[crate.ingredientId] = (state.ingredients[crate.ingredientId] ?? 0) + crate.amount;
  state.stats.crates_collected += 1;
  const ing = INGREDIENT_LIST.find((i) => i.id === crate.ingredientId);
  spawnFloatingText(
    state,
    crate.x,
    crate.y,
    `+${crate.amount} ${ing?.emoji ?? '📦'} ${ing?.name ?? 'Ingredient'}`,
    '#FFE680',
    1.1
  );
  spawnParticles(state, crate.x, crate.y, 'sparkle', 8);
  if (!silent) sound.playCrate();
  return true;
}

export function boostStaffWithDrink(
  state: GameState,
  staffUid: string,
  drink: 'kopi' | 'milo'
): boolean {
  const s = state.staff.find((st) => st.uid === staffUid);
  if (!s) return false;
  const cost = drink === 'kopi' ? 12 : 30;
  if (state.rm < cost) return false;
  state.rm -= cost;

  if (drink === 'kopi') {
    s.stamina = Math.min(100, s.stamina + 55);
    s.bubbleText = 'Kopi O kaw! Segar terus! ☕';
    s.bubbleTimer = 3.0;
    spawnFloatingText(state, s.x, s.y, '☕ +55 Stamina!', '#F9C784', 1.1);
  } else {
    s.stamina = 100;
    s.boostTimer = 35;
    s.bubbleText = 'MILO DINOSAUR TURBO!! ⚡';
    s.bubbleTimer = 3.5;
    spawnFloatingText(state, s.x, s.y, '⚡ TURBO 35s!', '#FFE066', 1.2);
  }
  if (s.state === 'resting') {
    const bench = state.furniture.find((f) => f.uid === s.targetUid);
    if (bench) bench.occupiedBy = null;
    s.targetUid = null;
    s.state = 'idle';
  }
  spawnParticles(state, s.x, s.y, 'sparkle', 10);
  sound.playOrderPop();
  return true;
}

export function activateTehTarikFever(
  state: GameState,
  quality: 'perfect' | 'good' | 'normal' = 'normal'
): boolean {
  if (state.feverMeter < 100 || state.feverTimer > 0) return false;
  state.feverMultiplier = quality === 'perfect' ? 3.0 : quality === 'good' ? 2.5 : 2.0;
  state.feverTimer = quality === 'perfect' ? 26 : quality === 'good' ? 24 : 22;
  state.feverMeter = 100;
  state.stats.fever_triggered += 1;
  const mid = Math.floor(state.gridSize / 2);
  const label =
    quality === 'perfect'
      ? '🧋 TARIK TINGGI!! 3× RM FEVER!'
      : quality === 'good'
      ? '🧋 TARIK MANTAP! 2.5× RM!'
      : '🧋 TEH TARIK FEVER! 2× RM!';
  spawnFloatingText(state, mid, mid, label, '#FFE169', 1.48);
  spawnParticles(state, mid, mid, 'coin', 20);
  sound.playFever();
  return true;
}

export function canPlaceFurnitureAt(
  state: GameState,
  defId: string,
  tx: number,
  ty: number,
  ignoreUid?: string | null
): { ok: boolean; reason?: string } {
  const isKakiLimaTile = ty === state.gridSize && tx >= 0 && tx < state.gridSize;
  if (isKakiLimaTile) {
    if (!state.kakiLimaUnlocked) {
      return { ok: false, reason: 'Unlock Permit Kaki Lima in Expand tab!' };
    }
    if (!isAllowedOnKakiLima(defId)) {
      return { ok: false, reason: 'Place tables, chairs & decor on Kaki Lima!' };
    }
  } else if (tx < 0 || ty < 0 || tx >= state.gridSize || ty >= state.gridSize) {
    return { ok: false, reason: 'Outside shop floor' };
  }

  const entrance = getEntranceTile(state.gridSize);
  const sidewalkEntry = getSidewalkEntranceTile(state.gridSize);
  if (
    (tx === entrance.tx && ty === entrance.ty) ||
    (tx === sidewalkEntry.tx && ty === sidewalkEntry.ty)
  ) {
    return { ok: false, reason: 'Keep entrance clear!' };
  }

  const occupied = state.furniture.find(
    (f) => f.tx === tx && f.ty === ty && f.uid !== ignoreUid
  );
  if (occupied) {
    return { ok: false, reason: 'Tile already occupied' };
  }

  const def = FURNITURE_MAP[defId];
  if (def && !def.walkable) {
    const testFurniture = state.furniture
      .filter((f) => f.uid !== ignoreUid)
      .concat([{ uid: 'test', defId, tx, ty, rot: 0 }]);
    const blocked = buildBlockedSet(testFurniture);
    const adjOpen =
      !blocked.has(`${entrance.tx - 1},${entrance.ty}`) ||
      !blocked.has(`${entrance.tx + 1},${entrance.ty}`) ||
      !blocked.has(`${entrance.tx},${entrance.ty - 1}`);
    if (!adjOpen) {
      return { ok: false, reason: 'Don’t block the front door!' };
    }
  }
  return { ok: true };
}

// ============================================================================
// v5 ULTIMATE MALAYSIAN INTERACTIONS & STREET ENCOUNTERS
// ============================================================================

function updateV5Encounters(state: GameState, dt: number) {
  const day = getDayPhaseInfo(state.timeOfDay);

  // 1. Karma Aura timer (Abang Tisu)
  if ((state.karmaAuraTimer ?? 0) > 0) {
    state.karmaAuraTimer = Math.max(0, state.karmaAuraTimer - dt);
  }

  // 2. "Boss, Kira!" table bill timers
  for (const f of state.furniture) {
    if (f.billReady) {
      f.billTimer = (f.billTimer ?? 0) - dt;
      if (f.billTimer <= 0) {
        f.billReady = false;
        f.billAmount = 0;
      }
    }
  }

  // 3. Double-Park Honk Crisis ("PIN! PIN! Siapa punya Myvi?!")
  if (state.doublePark) {
    state.doublePark.remaining -= dt;
    state.doublePark.honkPulse += dt * 6;
    if (state.doublePark.remaining <= 0) {
      state.doublePark = null;
      state.nextDoubleParkIn = 46 + Math.random() * 25;
    }
  } else {
    state.nextDoubleParkIn = (state.nextDoubleParkIn ?? 38) - dt;
    if (state.nextDoubleParkIn <= 0 && !state.blackout) {
      state.doublePark = {
        plate: pick(MY_PLATES),
        carColor: pick(['#F8FAFC', '#EF4444', '#2563EB', '#FACC15']),
        remaining: 20,
        duration: 20,
        honkPulse: 0,
      };
      sound.playHonk();
    }
  }

  // 4. Interactive Bola Watch Party "GOOOAL!!" Cheer
  if (state.activeEvent?.type === 'bola_match') {
    if ((state.bolaGoalTimer ?? 0) > 0) {
      state.bolaGoalTimer = Math.max(0, state.bolaGoalTimer - dt);
    } else {
      state.bolaGoalCooldown = (state.bolaGoalCooldown ?? 10) - dt;
      if (state.bolaGoalCooldown <= 0) {
        state.bolaGoalTimer = 6.5;
        state.bolaGoalCooldown = 14;
        sound.playOrderPop();
      }
    }
  } else {
    state.bolaGoalTimer = 0;
  }

  // 5. Midnight Geng Konvoi Motor (Supper / Night Rush Squad)
  if (state.convoy) {
    state.convoy.remaining -= dt;
    if (state.convoy.remaining <= 0) {
      state.convoy = null;
      state.nextConvoyIn = 65 + Math.random() * 30;
    }
  } else {
    state.nextConvoyIn = (state.nextConvoyIn ?? 50) - dt;
    if (state.nextConvoyIn <= 0 && (day.isNight || state.customers.length >= 2)) {
      state.convoy = {
        bikes: 4,
        served: 0,
        target: 5,
        remaining: 42,
        duration: 42,
        rewardRm: 350,
      };
      sound.playOrderPop();
    }
  }

  // 6. Abang Tisu & Mak Cik Karipap Street Peddlers
  if (state.peddler) {
    state.peddler.stayTimer -= dt;
    state.peddler.animPhase += dt * 4;
    if (state.peddler.stayTimer <= 0) {
      state.peddler = null;
      state.nextPeddlerIn = 38 + Math.random() * 20;
    }
  } else {
    state.nextPeddlerIn = (state.nextPeddlerIn ?? 25) - dt;
    if (state.nextPeddlerIn <= 0) {
      const kind = Math.random() < 0.5 ? 'abang_tisu' : 'mak_cik_karipap';
      state.peddler = {
        kind,
        x: Math.max(0.6, state.gridSize - 2.2),
        y: state.gridSize + 0.45,
        stayTimer: 32,
        bought: false,
        bubbleText:
          kind === 'abang_tisu' ? 'Tisu RM 5, boss? 🙏' : 'Karipap panas-panas! 🥟',
        animPhase: 0,
      };
    }
  }

  // 7. Sneaky Lalat (Houseflies) buzzing near dirty tables
  if (!state.flies) state.flies = [];
  for (let i = state.flies.length - 1; i >= 0; i--) {
    const fl = state.flies[i];
    fl.angle += dt * 7.5;
    fl.life -= dt;
    const tbl = state.furniture.find((f) => f.uid === fl.tableUid);
    if (!tbl || !tbl.dirty || fl.life <= 0) {
      state.flies.splice(i, 1);
    }
  }
  if (state.flies.length < 3 && Math.random() < dt * 0.45) {
    const dirtyTbl = state.furniture.find(
      (f) => isTable(f.defId) && f.dirty && !state.flies.some((fl) => fl.tableUid === f.uid)
    );
    if (dirtyTbl) {
      state.flies.push({
        id: makeUid('fly'),
        tableUid: dirtyTbl.uid,
        tx: dirtyTbl.tx,
        ty: dirtyTbl.ty,
        angle: Math.random() * Math.PI * 2,
        life: 16,
      });
    }
  }

  // 8. Roti Canai Terbang Show Prompt
  if (state.rotiShow) {
    state.rotiShow.remaining -= dt;
    if (state.rotiShow.remaining <= 0) {
      state.rotiShow = null;
      state.nextRotiShowIn = 36 + Math.random() * 20;
    }
  } else {
    state.nextRotiShowIn = (state.nextRotiShowIn ?? 24) - dt;
    if (state.nextRotiShowIn <= 0 && !state.kuahOrder) {
      state.rotiShow = {
        customerName: pick(['Datuk Razak', 'Mat Salleh Tourist', 'Kak Farah', 'Bro Hafiz']),
        remaining: 20,
        duration: 20,
      };
      sound.playOrderPop();
    }
  }

  // 9. Nasi Kandar "Kuah Banjir" Scoop Prompt
  if (state.kuahOrder) {
    state.kuahOrder.remaining -= dt;
    if (state.kuahOrder.remaining <= 0) {
      state.kuahOrder = null;
      state.nextKuahOrderIn = 40 + Math.random() * 20;
    }
  } else {
    state.nextKuahOrderIn = (state.nextKuahOrderIn ?? 34) - dt;
    if (state.nextKuahOrderIn <= 0 && !state.rotiShow) {
      const shuffled = [...KUAH_CURRIES].sort(() => Math.random() - 0.5);
      state.kuahOrder = {
        customerName: pick(['Abang Penang', 'Uncle Lim', 'Boss Zaki', 'Kak Nora']),
        curries: shuffled.slice(0, 3).map((c) => c.id),
        remaining: 22,
        duration: 22,
      };
      sound.playOrderPop();
    }
  }

  // 10. Perang Mamak (Rival Shoplot Showdown)
  if (state.rivalBattle) {
    state.rivalBattle.remaining -= dt;
    state.rivalBattle.rivalTickTimer -= dt;
    if (state.rivalBattle.rivalTickTimer <= 0) {
      state.rivalBattle.rivalServed += 1;
      state.rivalBattle.rivalTickTimer = 7.5 + Math.random() * 2.5;
    }
    if (
      state.rivalBattle.remaining <= 0 ||
      state.rivalBattle.rivalServed >= state.rivalBattle.target
    ) {
      state.rivalBattle = null;
      state.nextRivalIn = 95;
    }
  } else {
    state.nextRivalIn = (state.nextRivalIn ?? 80) - dt;
    if (state.nextRivalIn <= 0 && state.level >= 2) {
      startRivalBattle(state);
    }
  }

  // 11. Tingkat 2 (2nd Floor Rooftop VIP Lounge) passive income!
  if (state.floor2Unlocked && (state.furnitureFloor2?.length ?? 0) > 0) {
    state.floor2PassiveTimer = (state.floor2PassiveTimer ?? 8) - dt;
    if (state.floor2PassiveTimer <= 0) {
      const vipIncome = 10 + (state.furnitureFloor2?.length ?? 0) * 5;
      state.rm += vipIncome;
      state.stats.rm_earned += vipIncome;
      state.floor2PassiveTimer = 10;
      if (state.activeFloor === 2) {
        const mid = Math.floor(state.gridSize / 2);
        spawnFloatingText(state, mid, mid, `🏢 2F VIP Lounge +RM ${vipIncome}`, '#FDE047', 1.1);
        spawnParticles(state, mid, mid, 'coin', 5);
      }
    }
  }

  // 12. v7 Dynamic Malaysian Weather (Clear / Panas Terik / Ribut Petir + Rain-on-Zinc-Roof Sound!)
  if ((state.lightningFlash ?? 0) > 0) {
    state.lightningFlash = Math.max(0, state.lightningFlash - dt * 2.4);
  }
  state.weatherTimer = (state.weatherTimer ?? 50) - dt;
  if (state.weatherTimer <= 0) {
    const nextMap: Record<string, 'clear' | 'panas_terik' | 'ribut_petir'> = {
      clear: Math.random() < 0.5 ? 'panas_terik' : 'ribut_petir',
      panas_terik: Math.random() < 0.55 ? 'ribut_petir' : 'clear',
      ribut_petir: 'clear',
    };
    state.weather = nextMap[state.weather ?? 'clear'] ?? 'clear';
    state.weatherTimer = 50 + Math.random() * 22;
    sound.setRainSoundEnabled(!state.muted && state.weather === 'ribut_petir');
  }
  if (state.weather === 'ribut_petir') {
    sound.setRainSoundEnabled(!state.muted);
    if (Math.random() < dt * 0.12) {
      state.lightningFlash = 0.9;
      sound.playThunder();
    }
  } else {
    sound.setRainSoundEnabled(false);
  }

  // 13. v7 Kucing Tompok (Tuxedo Cat Mascot) — patrols floor & auto-swats sneaky Lalat!
  if (state.tompokAdopted) {
    const t = state.totalTimePlayed;
    state.tompokX = Math.max(1, Math.min(state.gridSize - 2, state.gridSize * 0.5 + Math.sin(t * 0.55) * 2.0));
    state.tompokY = Math.max(1.5, Math.min(state.gridSize - 1.5, state.gridSize * 0.55 + Math.cos(t * 0.42) * 1.6));
    const flyIdx = (state.flies ?? []).findIndex((fl) => fl.life <= 10.8);
    if (flyIdx !== -1) {
      const targetFly = state.flies[flyIdx];
      state.flies.splice(flyIdx, 1);
      state.rm += 4;
      state.stats.rm_earned += 4;
      incrementDailyChallenge(state, 'clean', 1);
      spawnFloatingText(state, targetFly.tx, targetFly.ty, '🐈‍⬛ Tompok Swat! +RM 4', '#A7F3D0', 1.0);
      spawnParticles(state, targetFly.tx, targetFly.ty, 'sparkle', 6);
      sound.playSwat();
    }
  }

  // 14. v7 Burung Murai Songbird — calms all waiting customers slowly!
  if (state.muraiAdopted) {
    for (const c of state.customers) {
      if (c.state === 'seated_ordering' || c.state === 'waiting_food') {
        c.patience = Math.min(100, c.patience + dt * 0.65);
      }
    }
  }

  // 15. v7 Pop-Up Pasar Malam Rush (35s sidewalk tapping frenzy!)
  if (state.pasarMalam) {
    state.pasarMalam.remaining -= dt;
    if (state.pasarMalam.remaining <= 0) {
      state.pasarMalam = null;
      state.nextPasarMalamIn = 70 + Math.random() * 25;
    }
  } else {
    state.nextPasarMalamIn = (state.nextPasarMalamIn ?? 48) - dt;
    if (state.nextPasarMalamIn <= 0 && !state.blackout) {
      state.pasarMalam = {
        remaining: 32,
        duration: 32,
        combo: 0,
        served: 0,
        earnedRm: 0,
      };
      sound.playOrderPop();
    }
  }

  // 16. v7 Tempahan Kenduri / Office Catering Contract
  if (state.catering) {
    state.catering.remaining -= dt;
    if (state.catering.remaining <= 0) {
      state.catering = null;
      state.nextCateringIn = 65 + Math.random() * 25;
    }
  } else {
    state.nextCateringIn = (state.nextCateringIn ?? 40) - dt;
    if (state.nextCateringIn <= 0 && !state.convoy) {
      const tpl = pick(CATERING_CONTRACTS);
      state.catering = {
        id: makeUid('cat'),
        client: tpl.client,
        emoji: tpl.emoji,
        target: tpl.target,
        served: 0,
        remaining: tpl.duration,
        duration: tpl.duration,
        rewardRm: tpl.rewardRm,
      };
      sound.playOrderPop();
    }
  }

  // 17. v8 Malam Final Badminton / Harimau Malaya Watch Party!
  if (state.watchParty) {
    state.watchParty.remaining -= dt;
    if (state.watchParty.remaining <= 0) {
      state.watchParty = null;
      state.nextWatchPartyIn = 75 + Math.random() * 25;
    }
  } else {
    state.nextWatchPartyIn = (state.nextWatchPartyIn ?? 55) - dt;
    if (state.nextWatchPartyIn <= 0 && !state.blackout && !state.pasarMalam) {
      const m = pick(WATCH_PARTY_MATCHES);
      state.watchParty = {
        matchTitle: m.matchTitle,
        emoji: m.emoji,
        cheers: 0,
        targetCheers: m.targetCheers,
        remaining: m.duration,
        duration: m.duration,
        rewardRm: m.rewardRm,
      };
      sound.playGoalCheer();
    }
  }

  // 18. v8 Permanent Rider Fleet Passive Deliveries (Kapcai -> Y15ZR -> Superbike!)
  if ((state.riderFleetLevel ?? 0) > 0) {
    const tier = RIDER_FLEET_TIERS.find((t) => t.level === state.riderFleetLevel);
    if (tier) {
      state.riderFleetTimer = (state.riderFleetTimer ?? tier.intervalSec) - dt;
      if (state.riderFleetTimer <= 0) {
        state.riderFleetTimer = tier.intervalSec;
        const payout = Math.round(tier.payoutRm * (1 + (state.prestigeLevel ?? 0) * 0.25));
        state.rm += payout;
        state.stats.rm_earned += payout;
        const rx = Math.max(1.2, state.gridSize * 0.25);
          spawnFloatingText(
          state,
          rx,
          state.gridSize + 0.5,
          `${tier.emoji} Fleet Tapau +RM ${payout}`,
          '#86EFAC',
          1.0
        );
        spawnParticles(state, rx, state.gridSize + 0.5, 'coin', 4);
      }
    }
  }

  // 19. v9 Livestream "Viral Kat Threads!" timed food vlogger event
  if (state.threadsLive) {
    state.threadsLive.remaining -= dt;
    if (state.threadsLive.remaining <= 0) {
      state.threadsLive = null;
      state.nextThreadsLiveIn = 75 + Math.random() * 25;
    }
  } else if ((state.viralQueueTimer ?? 0) <= 0) {
    state.nextThreadsLiveIn = (state.nextThreadsLiveIn ?? 60) - dt;
    if (
      state.nextThreadsLiveIn <= 0 &&
      !state.blackout &&
      !state.pasarMalam &&
      !state.watchParty
    ) {
      state.threadsLive = {
        hostName: pick(THREADS_VLOGGERS),
        served: 0,
        target: 5,
        remaining: 40,
        duration: 40,
      };
      const mid = Math.floor(state.gridSize / 2);
      spawnFloatingText(
        state,
        mid,
        state.gridSize + 0.4,
        `📱 ${state.threadsLive.hostName} LIVE! Serve 5!`,
        '#F472B6',
        1.2
      );
      sound.playOrderPop();
    }
  }

  // 20. v9 Kaunter Lauk Campur (Self-Serve Nasi Kandar Buffet — works on both 1F and 2F!)
  const buffet1F = state.furniture.filter((f) => f.defId === 'buffet_counter');
  const buffet2F = (state.furnitureFloor2 ?? []).filter((f) => f.defId === 'buffet_counter');
  const buffetCount = buffet1F.length + buffet2F.length;
  if (buffetCount > 0 && (state.buffetStock ?? 0) > 0) {
    state.buffetTimer = (state.buffetTimer ?? 10) - dt * buffetCount;
    if (state.buffetTimer <= 0) {
      state.buffetTimer = 10;
      state.buffetStock = Math.max(0, (state.buffetStock ?? 0) - 1);
      const payout = Math.round(24 * (1 + (state.prestigeLevel ?? 0) * 0.25));
      state.rm += payout;
      state.stats.rm_earned += payout;
      const visibleCounter =
        state.activeFloor === 2 && state.floor2Unlocked
          ? (buffet2F[0] ?? buffet1F[0])
          : (buffet1F[0] ?? buffet2F[0]);
      if (visibleCounter) {
        spawnFloatingText(
          state,
          visibleCounter.tx,
          visibleCounter.ty,
          `🍛 Lauk Campur +RM ${payout}`,
          '#FBBF24',
          1.05
        );
        spawnParticles(state, visibleCounter.tx, visibleCounter.ty, 'coin', 4);
      }
      sound.playCash();
    }
  }
}

export function inventViralDish(
  state: GameState,
  baseDishId: string,
  toppingId: string,
  customName: string
): { ok: boolean; msg: string } {
  const base = DISH_MAP[baseDishId];
  const top = VIRAL_TOPPINGS.find((t) => t.id === toppingId);
  if (!base || !top) return { ok: false, msg: 'Pick a base dish & viral topping!' };
  if (state.rm < 60) return { ok: false, msg: 'Need RM 60 to launch a Viral Dish!' };
  const ownedIng = state.ingredients[top.ingredient] ?? 0;
  if (ownedIng < 2) return { ok: false, msg: `Need 2× ${top.ingredient} from Pasar Pagi!` };

  state.rm -= 60;
  state.ingredients[top.ingredient] = ownedIng - 2;
  const cleanName = customName.trim().slice(0, 32) || `${base.name} ${top.name}`;
  state.viralDish = {
    name: cleanName,
    baseDishId: base.id,
    toppingId: top.id,
    emoji: `${base.emoji}${top.emoji}`,
    bonusMult: 1.5,
  };
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, `🧪 VIRAL MENU: ${cleanName}!`, '#FDE047', 1.2);
  spawnParticles(state, mid, mid, 'sparkle', 14);
  sound.playLevelUp();
  return { ok: true, msg: `🔥 Launched "${cleanName}" (+50% RM Viral Bonus)!` };
}

export function cheerWatchParty(state: GameState): { completed: boolean; rewardRm: number } {
  if (!state.watchParty) return { completed: false, rewardRm: 0 };
  state.watchParty.cheers += 1;
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(
    state,
    mid + (Math.random() - 0.5) * 2.5,
    mid,
    state.watchParty.cheers % 2 === 0 ? '🇲🇾 MALAYSIA BOLEH!!' : '📣 SORAK PADU!!',
    '#FACC15',
    1.1
  );
  spawnParticles(state, mid, mid, 'sparkle', 5);
  sound.playGoalCheer();

  if (state.watchParty.cheers >= state.watchParty.targetCheers) {
    const reward = Math.round(state.watchParty.rewardRm * (1 + (state.prestigeLevel ?? 0) * 0.25));
    state.rm += reward;
    state.stats.rm_earned += reward;
    state.popularity = Math.min(50, state.popularity + 2.0);
    if (state.feverTimer <= 0) {
      state.feverMeter = Math.min(100, state.feverMeter + 25);
    }
    if (!state.inventory) state.inventory = {};
    state.inventory['piala_juara'] = (state.inventory['piala_juara'] ?? 0) + 1;
    state.watchParty = null;
    state.nextWatchPartyIn = 85 + Math.random() * 25;
    spawnFloatingText(state, mid, mid - 0.5, `🏆 JUARA!! +RM ${reward} & Piala!`, '#FDE047', 1.3);
    spawnParticles(state, mid, mid, 'coin', 14);
    sound.playLevelUp();
    return { completed: true, rewardRm: reward };
  }
  return { completed: false, rewardRm: 0 };
}

export function upgradeRiderFleet(state: GameState): { ok: boolean; msg: string } {
  const nextLv = ((state.riderFleetLevel ?? 0) + 1) as 1 | 2 | 3;
  const tier = RIDER_FLEET_TIERS.find((t) => t.level === nextLv);
  if (!tier) return { ok: false, msg: 'Rider Fleet is already MAX Superbike!' };
  if (state.level < tier.unlockLevel) {
    return { ok: false, msg: `Requires Shop Lv.${tier.unlockLevel}!` };
  }
  if (state.rm < tier.cost) {
    return { ok: false, msg: `Need RM ${tier.cost} for ${tier.name}!` };
  }
  state.rm -= tier.cost;
  state.riderFleetLevel = tier.level;
  state.riderFleetTimer = 4; // quick first payout!
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, state.gridSize, `${tier.emoji} ${tier.name} READY!`, '#86EFAC', 1.2);
  spawnParticles(state, mid, state.gridSize, 'sparkle', 14);
  sound.playLevelUp();
  return { ok: true, msg: `${tier.emoji} Upgraded to ${tier.name} (+RM ${tier.payoutRm}/${tier.intervalSec}s)!` };
}

export function triggerPrestige(state: GameState): { ok: boolean; msg: string } {
  const cur = state.prestigeLevel ?? 0;
  if (cur >= 5) return { ok: false, msg: 'Already MAX 5★ Empayar Mamak!' };
  if (state.level < 12) return { ok: false, msg: 'Reach Shop Lv.12 to Buka Empayar Mamak!' };

  const next = cur + 1;
  state.prestigeLevel = next;
  state.level = 1;
  state.xp = 0;
  state.xpToNext = xpRequiredForLevel(1);
  state.rm = 500 + next * 250;
  state.customers = [];
  state.flies = [];
  state.threadsLive = null;
  state.viralQueueTimer = 0;
  state.watchParty = null;
  state.pasarMalam = null;
  state.catering = null;
  state.convoy = null;
  state.rivalBattle = null;
  state.doublePark = null;
  state.rotiShow = null;
  state.kuahOrder = null;
  state.tapauOrder = null;
  for (const f of state.furniture) {
    f.occupiedBy = null;
    f.reservedBy = null;
    f.cookingOrderId = null;
    f.cookProgress = 0;
    f.readyDishId = null;
    f.readyForCustomerId = null;
    f.servedDishId = null;
    f.billReady = false;
    f.billAmount = 0;
    f.billTimer = 0;
  }
  for (const s of state.staff) {
    s.state = 'idle';
    s.path = [];
    s.targetUid = null;
    s.carryingDishId = null;
    s.carryingForCustomerId = null;
    s.bubbleText = null;
    s.bubbleTimer = 0;
  }
  if (!state.inventory) state.inventory = {};
  state.inventory['sultan_booth'] = (state.inventory['sultan_booth'] ?? 0) + 1;
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, `👑 EMPAYAR MAMAK ${next}★!!`, '#FDE047', 1.35);
  spawnParticles(state, mid, mid, 'coin', 18);
  sound.playLevelUp();
  return {
    ok: true,
    msg: `👑 Empayar Mamak ${next}★ unlocked! Permanent +${next * 25}% RM, +${next * 15}% Speed & free VIP Sultan Booth in Storeroom!`,
  };
}

export function servePasarMalamTap(state: GameState): { ok: boolean; earned: number; combo: number } {
  if (!state.pasarMalam) return { ok: false, earned: 0, combo: 0 };
  state.pasarMalam.combo = Math.min(10, state.pasarMalam.combo + 1);
  state.pasarMalam.served += 1;
  const earned = 8 + state.pasarMalam.combo * 3;
  state.pasarMalam.earnedRm += earned;
  state.rm += earned;
  state.stats.rm_earned += earned;
  const sx = Math.max(1, state.gridSize - 2);
  spawnFloatingText(
    state,
    sx,
    state.gridSize + 0.3,
    `🎪 ${state.pasarMalam.combo}× PASAR! +RM ${earned}`,
    '#FDE047',
    1.15
  );
  spawnParticles(state, sx, state.gridSize + 0.3, 'coin', 4);
  sound.playCash();
  return { ok: true, earned, combo: state.pasarMalam.combo };
}

export function startRivalBattle(state: GameState): void {
  if (state.rivalBattle) return;
  state.rivalBattle = {
    rivalName: pick(['Kopi Hipster RM 28', 'Bistro Viral Bangsar', 'Cafe Matcha Atas']),
    playerServed: 0,
    rivalServed: 0,
    target: 8,
    remaining: 65,
    duration: 65,
    rivalTickTimer: 8,
  };
  sound.playFever();
}

export function getLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function claimRodaPrize(state: GameState, prizeId: string): string {
  const today = getLocalDateKey();
  if (state.lastSpinDate === today) {
    return '🎡 Already claimed today’s Roda Mamak spin!';
  }
  if (state.lastSpinDate && state.lastSpinDate !== today) {
    state.dailyStreak = Math.min(7, (state.dailyStreak ?? 1) + 1);
  }
  state.lastSpinDate = today;

  if (prizeId === 'rm_250') {
    state.rm += 250;
    state.stats.rm_earned += 250;
    sound.playCash();
    return '💰 Won RM 250 from Roda Mamak!';
  }
  if (prizeId === 'rm_600') {
    state.rm += 600;
    state.stats.rm_earned += 600;
    sound.playLevelUp();
    return '💎 JACKPOT! Won RM 600 from Roda Mamak!';
  }
  if (prizeId === 'spices_6') {
    for (let i = 0; i < 6; i++) {
      const ing = pick(INGREDIENT_LIST).id;
      state.ingredients[ing] = (state.ingredients[ing] ?? 0) + 1;
    }
    sound.playCrate();
    return '🌶️ Won 6× Rare Malaysian Spices!';
  }
  if (prizeId === 'turbo_all') {
    for (const st of state.staff) {
      st.stamina = 100;
      st.boostTimer = 45;
    }
    sound.playFever();
    return '⚡ ALL CREW MILO TURBO (45s)!';
  }
  if (prizeId === 'fever_full') {
    state.feverMeter = 100;
    sound.playFever();
    return '🧋 100% TEH TARIK FEVER READY!';
  }
  if (!state.inventory) state.inventory = {};
  state.inventory['teh_tarik_statue'] = (state.inventory['teh_tarik_statue'] ?? 0) + 1;
  sound.playLevelUp();
  return '🏆 Won Patung Teh Tarik Emas (+9.5★ Pop) — check Storage tab!';
}

export function settleBossKira(state: GameState, tableUid: string): boolean {
  const table = state.furniture.find((f) => f.uid === tableUid);
  if (!table || !table.billReady) return false;
  const bonus = table.billAmount ?? 8;
  table.billReady = false;
  table.billAmount = 0;
  table.billTimer = 0;
  state.rm += bonus;
  state.stats.rm_earned += bonus;
  spawnFloatingText(state, table.tx, table.ty, `🧮 KIRA 0.5s! +RM ${bonus}`, '#FDE047', 1.18);
  spawnParticles(state, table.tx, table.ty, 'coin', 6);
  sound.playCash();
  return true;
}

export function resolveDoublePark(state: GameState): boolean {
  if (!state.doublePark) return false;
  const plate = state.doublePark.plate;
  state.doublePark = null;
  state.nextDoubleParkIn = 52 + Math.random() * 24;
  state.rm += 35;
  state.stats.rm_earned += 35;
  state.popularity = Math.min(50, state.popularity + 1.2);
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, state.gridSize + 1, `📢 ${plate} ALIH! +RM 35`, '#7CE8C8', 1.22);
  spawnParticles(state, mid, state.gridSize + 1, 'sparkle', 10);
  sound.playLevelUp();
  return true;
}

export function triggerBolaGoalCheer(state: GameState): boolean {
  if ((state.bolaGoalTimer ?? 0) <= 0) return false;
  state.bolaGoalTimer = 0;
  state.rm += 65;
  state.stats.rm_earned += 65;
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + 22);
  }
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, '⚽ GOOOAL!! +RM 65 & +22% FEVER!', '#FFE169', 1.38);
  spawnParticles(state, mid, mid, 'coin', 16);
  spawnParticles(state, mid - 1, mid, 'sparkle', 12);
  for (const c of state.customers) {
    c.bubbleText = 'GOOOAL!! 🇲🇾🔥';
    c.bubbleTimer = 3.0;
    c.patience = Math.min(100, c.patience + 25);
  }
  sound.playGoalCheer();
  return true;
}

export function interactPeddler(state: GameState): { ok: boolean; msg: string } {
  const p = state.peddler;
  if (!p || p.bought) return { ok: false, msg: 'Already visited!' };
  if (p.kind === 'abang_tisu') {
    if (state.rm < 5) return { ok: false, msg: 'Need RM 5 for Abang Tisu!' };
    state.rm -= 5;
    p.bought = true;
    p.stayTimer = 3;
    p.bubbleText = 'Terima kasih boss! Murah rezeki! 🙏';
    state.karmaAuraTimer = 60;
    spawnFloatingText(state, p.x, p.y, '🙏 KARMA AURA +15% RM (60s)!', '#FDE047', 1.18);
    spawnParticles(state, p.x, p.y, 'heart', 10);
    sound.playLevelUp();
    return { ok: true, msg: '🙏 Bought tissue from Abang Tisu! +15% RM Karma Aura for 60s!' };
  } else {
    if (state.rm < 25) return { ok: false, msg: 'Need RM 25 for Mak Cik Karipap basket!' };
    state.rm -= 25;
    p.bought = true;
    p.stayTimer = 3;
    p.bubbleText = 'Karipap segar siap di kaunter! 🥟';
    state.karipapStock = (state.karipapStock ?? 0) + 8;
    spawnFloatingText(state, p.x, p.y, '🥟 +8 KARIPAP STOCKED!', '#FBBF24', 1.18);
    spawnParticles(state, p.x, p.y, 'sparkle', 10);
    sound.playCrate();
    return { ok: true, msg: '🥟 Stocked +8 Grab-and-Go Karipap (auto-sells for RM 9 each)!' };
  }
}

export function swatFly(state: GameState, flyId: string): boolean {
  const idx = (state.flies ?? []).findIndex((fl) => fl.id === flyId);
  if (idx === -1) return false;
  const fl = state.flies[idx];
  state.flies.splice(idx, 1);
  state.rm += 3;
  state.stats.rm_earned += 3;
  incrementDailyChallenge(state, 'clean', 1);
  spawnFloatingText(state, fl.tx, fl.ty, '💥 SWAT! +RM 3', '#FCA5A5', 1.05);
  spawnParticles(state, fl.tx, fl.ty, 'sparkle', 6);
  sound.playSwat();
  return true;
}

export function completeRotiShow(state: GameState, tosses: number): number {
  state.rotiShow = null;
  state.nextRotiShowIn = 42 + Math.random() * 20;
  const reward = Math.max(20, tosses * 24);
  state.rm += reward;
  state.stats.rm_earned += reward;
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + tosses * 5);
  }
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, `🥞 ROTI TERBANG ${tosses}×! +RM ${reward}!`, '#FDE047', 1.32);
  spawnParticles(state, mid, mid, 'coin', 14);
  sound.playLevelUp();
  return reward;
}

export function completeKuahOrder(state: GameState, matched: number): number {
  state.kuahOrder = null;
  state.nextKuahOrderIn = 44 + Math.random() * 20;
  const reward = matched >= 3 ? 95 : matched === 2 ? 55 : 25;
  state.rm += reward;
  state.stats.rm_earned += reward;
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + (matched >= 3 ? 25 : 10));
  }
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(
    state,
    mid,
    mid,
    matched >= 3 ? `🍛 KUAH BANJIR PADU! +RM ${reward}!` : `🍛 Kuah Campur! +RM ${reward}`,
    '#FB923C',
    1.3
  );
  spawnParticles(state, mid, mid, 'coin', 12);
  sound.playLevelUp();
  return reward;
}

export function refillBuffetCounter(state: GameState): { ok: boolean; msg: string } {
  const c1 = state.furniture.find((f) => f.defId === 'buffet_counter');
  const c2 = (state.furnitureFloor2 ?? []).find((f) => f.defId === 'buffet_counter');
  const counter =
    state.activeFloor === 2 && state.floor2Unlocked ? (c2 ?? c1) : (c1 ?? c2);
  if (!counter) return { ok: false, msg: 'Place a Kaunter Lauk Campur first!' };
  if ((state.buffetStock ?? 0) >= 8) return { ok: false, msg: 'Lauk trays are already full (8/8)!' };
  if (state.rm < 35) return { ok: false, msg: 'Need RM 35 to refill Lauk Campur trays!' };

  state.rm -= 35;
  state.buffetStock = 8;
  state.buffetTimer = 10;
  spawnFloatingText(state, counter.tx, counter.ty, '🍛 Lauk Full 8/8!', '#86EFAC', 1.15);
  spawnParticles(state, counter.tx, counter.ty, 'sparkle', 10);
  sound.playPlace();
  return { ok: true, msg: '🍛 Refilled Kaunter Lauk Campur (8/8 hot trays ready)!' };
}

export function claimDailyChallenge(state: GameState, taskId: string): { ok: boolean; msg: string } {
  const today = getLocalDateKey();
  if (!state.dailyChallenges || state.dailyChallenges.date !== today) {
    state.dailyChallenges = createFreshDailyChallenges();
  }
  const task = state.dailyChallenges.tasks.find((t) => t.id === taskId);
  if (!task) return { ok: false, msg: 'Daily challenge not found.' };
  if (task.claimed) return { ok: false, msg: 'Already claimed!' };
  if (task.progress < task.target) return { ok: false, msg: 'Complete the challenge first!' };

  task.claimed = true;
  state.rm += task.rewardRm;
  state.stats.rm_earned += task.rewardRm;
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, `📅 DAILY! +RM ${task.rewardRm}`, '#86EFAC', 1.2);
  spawnParticles(state, mid, mid, 'coin', 10);
  sound.playCash();
  return { ok: true, msg: `${task.emoji} Claimed +RM ${task.rewardRm} from "${task.title}"!` };
}

export function claimDailyChest(state: GameState): { ok: boolean; msg: string } {
  const today = getLocalDateKey();
  if (!state.dailyChallenges || state.dailyChallenges.date !== today) {
    state.dailyChallenges = createFreshDailyChallenges();
  }
  if (state.dailyChallenges.chestClaimed) {
    return { ok: false, msg: 'Today’s Daily Chest is already claimed!' };
  }
  const allDone = state.dailyChallenges.tasks.every((t) => t.progress >= t.target);
  if (!allDone) {
    return { ok: false, msg: 'Finish all 3 Daily Boss Challenges to unlock the Chest!' };
  }

  state.dailyChallenges.chestClaimed = true;
  state.rm += 350;
  state.stats.rm_earned += 350;
  for (let i = 0; i < 4; i++) {
    const ing = pick(INGREDIENT_LIST).id;
    state.ingredients[ing] = (state.ingredients[ing] ?? 0) + 1;
  }
  if (state.feverTimer <= 0) {
    state.feverMeter = Math.min(100, state.feverMeter + 30);
  }
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, '🎁 DAILY CHEST! +RM 350 & 4 SPICES!', '#FDE047', 1.35);
  spawnParticles(state, mid, mid, 'coin', 18);
  spawnParticles(state, mid, mid, 'sparkle', 14);
  sound.playLevelUp();
  return {
    ok: true,
    msg: '🎁 Opened Daily Bonus Chest: +RM 350, +4 Pasar Spices & +30% Fever!',
  };
}
