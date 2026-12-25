import { sound } from './audio';
import {
  CUSTOMER_ARCHETYPES,
  DISH_MAP,
  EVENTS_DATA,
  FURNITURE_MAP,
  INGREDIENT_LIST,
  getDishPrice,
  getDishXp,
  xpRequiredForLevel,
} from './data';
import {
  buildBlockedSet,
  findPath,
  getAdjacentTable,
  getEntranceTile,
  isChair,
  isStove,
  isTable,
} from './pathfinding';
import { makeUid } from './storage';
import type {
  Customer,
  CustomerArchetype,
  DishCategory,
  EventType,
  GameState,
  PlacedFurniture,
  StaffMember,
} from './types';

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function spawnFloatingText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color = '#FFF4D6',
  scale = 1
) {
  state.floatingTexts.push({
    id: makeUid('ft'),
    x,
    y,
    z: 36,
    text,
    color,
    life: 1.5,
    maxLife: 1.5,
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

    // Bonus ingredient gift on level up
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

export function computeMetrics(state: GameState) {
  // Cleanliness: penalize dirty tables and toilet dirt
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
  const targetClean = Math.max(15, Math.min(100, Math.round(100 - penalty)));
  state.cleanliness += (targetClean - state.cleanliness) * 0.08;

  // Target baseline popularity from decor + average dish level + cleanliness
  const menuLevels = Object.values(state.activeMenu).map((id) => state.dishLevels[id] ?? 1);
  const avgDishLv = menuLevels.reduce((a, b) => a + b, 0) / Math.max(1, menuLevels.length);
  const basePop = 8 + Math.min(28, decorPop * 0.72) + (avgDishLv - 1) * 1.4;
  const hygieneMod = state.cleanliness < 55 ? -((55 - state.cleanliness) * 0.14) : 1.5;
  const targetPop = Math.max(3, Math.min(50, basePop + hygieneMod));
  // Smooth drift toward structural popularity while keeping service wins/losses impactful
  state.popularity += (targetPop - state.popularity) * 0.002;
  state.popularity = Math.max(1.0, Math.min(50.0, state.popularity));
}

function getAvailableSeats(state: GameState): Array<{ chair: PlacedFurniture; table: PlacedFurniture }> {
  const seats: Array<{ chair: PlacedFurniture; table: PlacedFurniture }> = [];
  for (const item of state.furniture) {
    if (!isChair(item.defId)) continue;
    if (item.occupiedBy || item.reservedBy) continue;
    const table = getAdjacentTable(item, state.furniture);
    if (!table || table.dirty) continue;
    seats.push({ chair: item, table });
  }
  return seats;
}

function pickCustomerArchetype(state: GameState): CustomerArchetype {
  if (state.activeEvent?.type === 'bola_match' && Math.random() < 0.55) {
    return 'bola_fan';
  }
  if (state.activeEvent?.type === 'food_blogger' && Math.random() < 0.42) {
    return 'blogger';
  }
  if (state.activeEvent?.type === 'lunch_rush' && Math.random() < 0.55) {
    return Math.random() < 0.5 ? 'office' : 'rider';
  }
  const pool: CustomerArchetype[] = ['uncle', 'aunty', 'rider', 'student', 'office', 'bola_fan'];
  if (state.popularity >= 18 && Math.random() < 0.07) return 'blogger';
  return pick(pool);
}

function spawnCustomer(state: GameState, blocked: Set<string>) {
  const seats = getAvailableSeats(state);
  if (seats.length === 0) return;

  const entrance = getEntranceTile(state.gridSize);
  const chosen = pick(seats);
  const path = findPath(entrance, { tx: chosen.chair.tx, ty: chosen.chair.ty }, state.gridSize, blocked, false);
  if (path.length === 0 && !(entrance.tx === chosen.chair.tx && entrance.ty === chosen.chair.ty)) {
    return;
  }

  const archetype = pickCustomerArchetype(state);
  const info = CUSTOMER_ARCHETYPES[archetype];

  // Pick a dish from the 4 active slots (bias towards hot drinks/comfort during Hujan Lebat)
  const categories: DishCategory[] = ['starter', 'main', 'dessert', 'drink'];
  let chosenCat = pick(categories);
  if (state.activeEvent?.type === 'hujan_lebat' && Math.random() < 0.5) {
    chosenCat = Math.random() < 0.6 ? 'drink' : 'main';
  }
  const dishId = state.activeMenu[chosenCat] ?? 'nasi_lemak';

  const uid = makeUid('cust');
  chosen.chair.reservedBy = uid;

  const customer: Customer = {
    uid,
    archetype,
    name: pick(info.names),
    isVip: Boolean(info.isVip),
    skinColor: pick(info.skinColors),
    hairColor: pick(info.hairColors),
    shirtColor: pick(info.shirtColors),
    x: entrance.tx,
    y: entrance.ty + 0.6,
    path: [{ tx: entrance.tx, ty: entrance.ty }, ...path],
    state: 'entering',
    seatUid: chosen.chair.uid,
    tableUid: chosen.table.uid,
    toiletUid: null,
    dishId,
    orderTaken: false,
    patience: 100,
    maxPatience: info.isVip ? 38 : 52,
    eatTimer: 0,
    eatDuration: 5.5 + Math.random() * 2.0,
    wantsToilet: Math.random() < 0.28,
    bubbleText: info.isVip ? 'VIP Review time! 📸' : null,
    bubbleEmoji: info.isVip ? '⭐' : null,
    bubbleTimer: info.isVip ? 3.5 : 0,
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
  const entrance = getEntranceTile(state.gridSize);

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
        c.path = findPath({ tx: c.x, ty: c.y }, entrance, state.gridSize, blocked, false);
        continue;
      }
      const arrived = moveAlongPath(c, 2.35, dt);
      if (arrived) {
        c.state = 'seated_ordering';
        seat.occupiedBy = c.uid;
        seat.reservedBy = null;
        const dish = DISH_MAP[c.dishId];
        const info = CUSTOMER_ARCHETYPES[c.archetype];
        c.bubbleText = pick(info.orderLines);
        c.bubbleEmoji = dish?.emoji ?? '🍛';
        c.bubbleTimer = 3.6;
        sound.playOrderPop();
      }
    } else if (c.state === 'seated_ordering' || c.state === 'waiting_food') {
      if (!seat || !table) {
        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, entrance, state.gridSize, blocked, false);
        continue;
      }
      // Patience drains gently (slower during Fever)
      const drainRate = (100 / c.maxPatience) * (state.feverTimer > 0 ? 0.5 : 1);
      c.patience = Math.max(0, c.patience - drainRate * dt);

      if (c.patience < 38 && !c.bubbleText) {
        const info = CUSTOMER_ARCHETYPES[c.archetype];
        c.bubbleText = pick(info.impatientLines);
        c.bubbleEmoji = '😤';
        c.bubbleTimer = 2.8;
      }

      if (c.patience <= 0) {
        // Walk out angry
        seat.occupiedBy = null;
        seat.reservedBy = null;
        c.seatUid = null;
        c.state = 'leaving';
        c.satisfied = false;
        c.bubbleText = 'Lama sangat lah!';
        c.bubbleEmoji = '😠';
        c.bubbleTimer = 3.0;
        state.popularity = Math.max(1, state.popularity - 0.45);
        spawnFloatingText(state, c.x, c.y, '-0.5★ Slow!', '#FF6B6B', 0.95);
        c.path = findPath({ tx: c.x, ty: c.y }, entrance, state.gridSize, blocked, false);
      }
    } else if (c.state === 'eating') {
      c.eatTimer += dt;
      if (Math.random() < dt * 1.4) {
        spawnParticles(state, table ? table.tx : c.x, table ? table.ty : c.y, 'steam', 1);
      }
      if (c.eatTimer >= c.eatDuration) {
        // Pay RM, XP, tip, and finish meal!
        const dishLv = state.dishLevels[c.dishId] ?? 1;
        let earnings = getDishPrice(c.dishId, dishLv);
        let xpGain = getDishXp(c.dishId, dishLv);
        const info = CUSTOMER_ARCHETYPES[c.archetype];

        // Multipliers: patience tip, archetype, popularity, events, Fever!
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
        const feverMult = state.feverTimer > 0 ? 2.0 : 1.0;

        earnings = Math.max(3, Math.round(earnings * patienceMult * info.tipBonus * popMult * eventMult * feverMult));

        state.rm += earnings;
        state.stats.rm_earned += earnings;
        state.stats.dishes_served += 1;
        state.popularity = Math.min(50, state.popularity + (c.isVip ? 0.8 : 0.18));

        // Charge Fever Meter
        if (state.feverTimer <= 0) {
          state.feverMeter = Math.min(100, state.feverMeter + (c.isVip ? 20 : 11));
        }

        grantXp(state, xpGain);

        spawnFloatingText(
          state,
          c.x,
          c.y,
          `+RM ${earnings}${state.feverTimer > 0 ? ' 🔥' : ''}`,
          c.isVip ? '#FFE066' : '#A7F3A0',
          c.isVip ? 1.25 : 1.05
        );
        spawnParticles(state, c.x, c.y, 'coin', c.isVip ? 8 : 4);
        sound.playCash();

        // Chance to drop a collectible Malaysian Ingredient Crate!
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

        // Mark table dirty (chance 65%) and clear dish
        if (table) {
          table.servedDishId = null;
          if (Math.random() < 0.65) {
            table.dirty = true;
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

        // Maybe visit toilet?
        const freeToilet = state.furniture.find(
          (f) => f.defId === 'toilet' && !f.occupiedBy && !f.reservedBy
        );
        if (c.wantsToilet && freeToilet) {
          const tPath = findPath(
            { tx: c.x, ty: c.y },
            { tx: freeToilet.tx, ty: freeToilet.ty },
            state.gridSize,
            blocked,
            true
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
        c.path = findPath({ tx: c.x, ty: c.y }, entrance, state.gridSize, blocked, false);
      }
    } else if (c.state === 'walking_toilet') {
      const toilet = state.furniture.find((f) => f.uid === c.toiletUid);
      if (!toilet) {
        c.state = 'leaving';
        c.path = findPath({ tx: c.x, ty: c.y }, entrance, state.gridSize, blocked, false);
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
        c.path = findPath({ tx: c.x, ty: c.y }, entrance, state.gridSize, blocked, false);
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
    const fatigueFactor = s.stamina < 15 ? 0.55 : s.stamina < 35 ? 0.8 : 1.0;
    const moveSpeed = 2.6 * s.speedBonus * feverSpeed * turboSpeed * fatigueFactor;

    // Auto-rest logic when stamina gets low and staff is idle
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
          false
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
        // Recover slowly even standing if no bench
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
        // Find a customer waiting for food that isn't already being cooked/served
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
            true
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
          // Gentle stamina recovery when idle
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
        stove.cookProgress = (stove.cookProgress ?? 0) + (dt * speedMult) / Math.max(0.6, stove.cookDuration ?? 3.5);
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
          spawnParticles(state, stove.tx, stove.ty, 'steam', 3);
        }
      }
    }

    // WAITER AI
    if (s.role === 'waiter') {
      if (s.state === 'idle') {
        // Look for a ready dish on a stove!
        const readyStove = state.furniture.find(
          (f) => isStove(f.defId) && f.readyDishId && f.readyForCustomerId && !f.reservedBy
        );
        if (readyStove) {
          const path = findPath(
            { tx: s.x, ty: s.y },
            { tx: readyStove.tx, ty: readyStove.ty },
            state.gridSize,
            blocked,
            true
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
          // If no Cleaner is hired, Waiter helps clean dirty tables when idle!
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
                true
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
            true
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
            true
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
  if (!target) {
    s.targetUid = null;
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
      spawnParticles(state, target.tx, target.ty, 'sparkle', 6);
      sound.playClean();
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
      const types: EventType[] = ['lunch_rush', 'bola_match', 'hujan_lebat', 'food_blogger'];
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

  if (state.feverTimer > 0) {
    state.feverTimer = Math.max(0, state.feverTimer - dt);
    if (state.feverTimer === 0) {
      state.feverMeter = 0;
    }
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
    state.spawnTimer = (2.1 + Math.random() * 1.4) * popSpeed * eventSpeed * feverSpawn;
  }

  updateEvents(state, dt);
  updateCustomers(state, dt, blocked);
  updateStaff(state, dt, blocked);
  computeMetrics(state);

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

  // Update dropped ingredient crates (auto-collect on expiry so player never loses out!)
  for (let i = state.crates.length - 1; i >= 0; i--) {
    const cr = state.crates[i];
    cr.life -= dt;
    cr.bobPhase += dt * 4.2;
    if (cr.life <= 0) {
      collectCrate(state, cr.id, true);
    }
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

export function activateTehTarikFever(state: GameState): boolean {
  if (state.feverMeter < 100 || state.feverTimer > 0) return false;
  state.feverTimer = 22;
  state.feverMeter = 100;
  state.stats.fever_triggered += 1;
  const mid = Math.floor(state.gridSize / 2);
  spawnFloatingText(state, mid, mid, '🧋 TEH TARIK FEVER! 2× RM!', '#FFE169', 1.45);
  spawnParticles(state, mid, mid, 'coin', 18);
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
  if (tx < 0 || ty < 0 || tx >= state.gridSize || ty >= state.gridSize) {
    return { ok: false, reason: 'Outside shop floor' };
  }
  const entrance = getEntranceTile(state.gridSize);
  if (tx === entrance.tx && ty === entrance.ty) {
    return { ok: false, reason: 'Keep entrance clear!' };
  }
  const occupied = state.furniture.find(
    (f) => f.tx === tx && f.ty === ty && f.uid !== ignoreUid
  );
  if (occupied) {
    return { ok: false, reason: 'Tile already occupied' };
  }

  // Ensure entrance still has at least one walkable neighbor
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
