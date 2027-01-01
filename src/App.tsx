import { Compass, Minus, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { CodexModal } from './components/CodexModal';
import { EntityPopover } from './components/EntityPopover';
import { KuahBanjirModal } from './components/KuahBanjirModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MenuModal } from './components/MenuModal';
import { OfflineModal } from './components/OfflineModal';
import { OrderChitsRail } from './components/OrderChitsRail';
import { PasarModal } from './components/PasarModal';
import { PhotoReviewsModal } from './components/PhotoReviewsModal';
import { QuestsModal } from './components/QuestsModal';
import { RodaMamakModal } from './components/RodaMamakModal';
import { RotiTerbangModal } from './components/RotiTerbangModal';
import { SettingsModal } from './components/SettingsModal';
import { ShopDrawer } from './components/ShopDrawer';
import { StaffModal } from './components/StaffModal';
import { StartScreen } from './components/StartScreen';
import { TapauWidget } from './components/TapauWidget';
import { TehTarikModal } from './components/TehTarikModal';
import { TopHud } from './components/TopHud';
import { sound } from './game/audio';
import {
  BRANCH_MAP,
  DISH_MAP,
  FESTIVAL_MAP,
  FURNITURE_MAP,
  INGREDIENTS,
  INGREDIENT_LIST,
  QUESTS,
  RADIO_STATIONS,
  STAFF_CANDIDATES,
  getDishUpgradeCost,
} from './game/data';
import { getEntranceTile, isStove, isTable } from './game/pathfinding';
import type { CameraState } from './game/renderer';
import { hitTestCanvas, renderGameCanvas, screenToTile } from './game/renderer';
import {
  activateTehTarikFever,
  boostStaffWithDrink,
  canPlaceFurnitureAt,
  cheerWatchParty,
  claimDailyChallenge,
  claimDailyChest,
  claimRodaPrize,
  collectCrate,
  completeKuahOrder,
  completeRotiShow,
  feedOyen,
  fixBlackout,
  getDayPhaseInfo,
  grantXp,
  interactPeddler,
  inventViralDish,
  packTapauOrder,
  petOyen,
  refillBuffetCounter,
  resolveDoublePark,
  servePasarMalamTap,
  settleBossKira,
  spawnFloatingText,
  spawnParticles,
  startRivalBattle,
  stepSimulation,
  stepVisualEffects,
  swatFly,
  tipBusker,
  triggerBolaGoalCheer,
  triggerManualClean,
  triggerPrestige,
  triggerWokHeiBoost,
  upgradeRiderFleet,
} from './game/simulation';
import {
  createStaffFromCandidate,
  downloadCloudSave,
  hasSavedGame,
  importSaveCode,
  loadGameState,
  makeUid,
  resetSavedGame,
  saveGameState,
} from './game/storage';
import type {
  ActiveModal,
  BranchId,
  BuildModeState,
  Direction,
  DishCategory,
  FestivalId,
  FloorThemeId,
  GameState,
  IngredientId,
  LanguageId,
  OfflineSummary,
  RadioStationId,
  SelectedEntity,
  StaffOutfitId,
  StaffRole,
  StarterPresetId,
} from './game/types';

export function App() {
  const initialRef = useRef<{ state: GameState; offline: OfflineSummary | null } | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadGameState();
    sound.muted = initialRef.current.state.muted;
  }

  const stateRef = useRef<GameState>(initialRef.current.state);
  const [, setUiTick] = useState(0);
  const forceUi = useCallback(() => setUiTick((n) => n + 1), []);

  const [hasSave, setHasSave] = useState<boolean>(() => hasSavedGame());
  const [showStartScreen, setShowStartScreen] = useState<boolean>(true);
  const showStartRef = useRef<boolean>(showStartScreen);
  showStartRef.current = showStartScreen;

  const [isPaused, setIsPaused] = useState<boolean>(false);
  const isPausedRef = useRef<boolean>(isPaused);
  isPausedRef.current = isPaused;

  const [cleanView, setCleanView] = useState<boolean>(false);
  const [hintDismissed, setHintDismissed] = useState<boolean>(false);

  const [activeModal, setActiveModal] = useState<ActiveModal>('none');
  const [showTehTarikGame, setShowTehTarikGame] = useState<boolean>(false);
  const [showRotiGame, setShowRotiGame] = useState<boolean>(false);
  const [showKuahGame, setShowKuahGame] = useState<boolean>(false);
  const [snapshotUrl, setSnapshotUrl] = useState<string | null>(null);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(
    initialRef.current.offline
  );
  const miniGamePauseRef = useRef<boolean>(false);
  miniGamePauseRef.current =
    showTehTarikGame || showRotiGame || showKuahGame || Boolean(offlineSummary);
  const [selected, setSelected] = useState<SelectedEntity>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const [buildMode, setBuildMode] = useState<BuildModeState>({
    active: false,
    selectedDefId: null,
    movingUid: null,
    rotation: 0,
    hoverTile: null,
  });
  const buildModeRef = useRef(buildMode);
  buildModeRef.current = buildMode;

  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const cameraRef = useRef<CameraState>({
    x: 0,
    y: 0,
    zoom: typeof window !== 'undefined' && window.innerWidth < 680 ? 0.78 : 1.05,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    dist: number;
    zoom: number;
    midX: number;
    midY: number;
    camX: number;
    camY: number;
  } | null>(null);
  const pinchSuppressClickRef = useRef<boolean>(false);
  const pointerRef = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
  }>({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
  });

  // Main 60fps simulation + canvas render loop (auto-pauses on Start Screen, Manual TUTUP, or Build Mode!)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let uiAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      if (!showStartRef.current) {
        if (!isPausedRef.current && !buildModeRef.current.active && !miniGamePauseRef.current) {
          stepSimulation(stateRef.current, dt);
        } else {
          stepVisualEffects(stateRef.current, dt);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const rect = canvas.getBoundingClientRect();
        const targetW = Math.max(1, Math.floor(rect.width * dpr));
        const targetH = Math.max(1, Math.floor(rect.height * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderGameCanvas(
            ctx,
            rect.width,
            rect.height,
            stateRef.current,
            cameraRef.current,
            buildModeRef.current,
            selectedRef.current,
            now,
            isPausedRef.current
          );
        }
      }

      uiAccum += dt;
      if (uiAccum >= 0.25) {
        uiAccum = 0;
        setUiTick((n) => (n + 1) % 1000000);
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Auto-save every 8 seconds + before unload (only while actively playing)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!showStartRef.current) saveGameState(stateRef.current);
    }, 8000);
    const onUnload = () => {
      if (!showStartRef.current) saveGameState(stateRef.current);
    };
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, []);

  // Keyboard shortcuts (R to rotate in build mode, P to toggle Pause/Tutup, Esc to close) + blur pointer cleanup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (buildModeRef.current.active) {
          setBuildMode((b) => ({ ...b, rotation: ((b.rotation + 1) % 4) as Direction }));
          sound.playClick();
        }
      } else if (e.key === 'p' || e.key === 'P') {
        if (!showStartRef.current) {
          setIsPaused((prev) => !prev);
          sound.playClick();
        }
      } else if (e.key === 'Escape') {
        setBuildMode((b) => ({ ...b, active: false, selectedDefId: null, movingUid: null }));
        setActiveModal('none');
        setShowRotiGame(false);
        setShowKuahGame(false);
        setSelected(null);
        setCleanView(false);
      }
    };
    const onWindowBlur = () => {
      activePointersRef.current.clear();
      pinchRef.current = null;
      pointerRef.current.dragging = false;
      pinchSuppressClickRef.current = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointersRef.current.size === 2) {
      // Begin two-finger pinch-to-zoom!
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchRef.current = {
        dist: Math.max(12, dist),
        zoom: cameraRef.current.zoom,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        camX: cameraRef.current.x,
        camY: cameraRef.current.y,
      };
      pinchSuppressClickRef.current = true;
      pointerRef.current.dragging = false;
      pointerRef.current.moved = true;
      return;
    }

    if (activePointersRef.current.size === 1) {
      pointerRef.current = {
        dragging: true,
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        camStartX: cameraRef.current.x,
        camStartY: cameraRef.current.y,
      };
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Active two-finger pinch zoom + smooth pan
    if (activePointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const curDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const scale = curDist / pinchRef.current.dist;
      cameraRef.current.zoom = Math.max(0.55, Math.min(1.65, pinchRef.current.zoom * scale));
      cameraRef.current.x = Math.max(
        -420,
        Math.min(420, pinchRef.current.camX + (midX - pinchRef.current.midX))
      );
      cameraRef.current.y = Math.max(
        -320,
        Math.min(320, pinchRef.current.camY + (midY - pinchRef.current.midY))
      );
      return;
    }

    if (buildModeRef.current.active && activePointersRef.current.size <= 1) {
      const tile = screenToTile(
        e.clientX - rect.left,
        e.clientY - rect.top,
        rect.width,
        rect.height,
        cameraRef.current,
        stateRef.current.gridSize
      );
      setBuildMode((b) => {
        if (b.hoverTile?.tx === tile.tx && b.hoverTile?.ty === tile.ty) return b;
        return { ...b, hoverTile: tile };
      });
    }

    if (!pointerRef.current.dragging) return;
    const dx = e.clientX - pointerRef.current.startX;
    const dy = e.clientY - pointerRef.current.startY;
    if (Math.hypot(dx, dy) > 6) {
      pointerRef.current.moved = true;
      cameraRef.current.x = Math.max(-420, Math.min(420, pointerRef.current.camStartX + dx));
      cameraRef.current.y = Math.max(-320, Math.min(320, pointerRef.current.camStartY + dy));
    }
  };

  const handleCanvasPointerCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }
    if (activePointersRef.current.size === 0) {
      pointerRef.current.dragging = false;
      pinchSuppressClickRef.current = false;
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);

    if (activePointersRef.current.size < 2) {
      pinchRef.current = null;
    }

    if (pinchSuppressClickRef.current) {
      if (activePointersRef.current.size === 0) {
        pinchSuppressClickRef.current = false;
      }
      pointerRef.current.dragging = false;
      return;
    }

    const wasMoved = pointerRef.current.moved;
    pointerRef.current.dragging = false;
    if (wasMoved) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const state = stateRef.current;

    // BUILD MODE PLACEMENT OR MOVE
    if (buildModeRef.current.active && buildModeRef.current.selectedDefId) {
      const tile = screenToTile(
        cx,
        cy,
        rect.width,
        rect.height,
        cameraRef.current,
        state.gridSize
      );
      const defId = buildModeRef.current.selectedDefId;
      const def = FURNITURE_MAP[defId];
      if (!def) return;

      const isFloor2 = state.activeFloor === 2 && state.floor2Unlocked;
      const targetList = isFloor2
        ? (state.furnitureFloor2 ?? (state.furnitureFloor2 = []))
        : state.furniture;

      const check = isFloor2
        ? tile.tx < 0 || tile.ty < 0 || tile.tx >= state.gridSize || tile.ty >= state.gridSize
          ? { ok: false, reason: 'Outside 2F rooftop deck' }
          : targetList.some((f) => f.tx === tile.tx && f.ty === tile.ty && f.uid !== buildModeRef.current.movingUid)
            ? { ok: false, reason: 'Tile already occupied' }
            : { ok: true }
        : canPlaceFurnitureAt(
            state,
            defId,
            tile.tx,
            tile.ty,
            buildModeRef.current.movingUid
          );
      if (!check.ok) {
        showToast(`Cannot place here: ${check.reason}`);
        return;
      }

      if (buildModeRef.current.movingUid) {
        const existing = targetList.find((f) => f.uid === buildModeRef.current.movingUid);
        if (existing) {
          releaseEntitiesFromFurniture(state, existing.uid);
          existing.tx = tile.tx;
          existing.ty = tile.ty;
          existing.rot = buildModeRef.current.rotation;
          existing.occupiedBy = null;
          existing.reservedBy = null;
          existing.cookingOrderId = null;
          existing.cookProgress = 0;
          existing.readyDishId = null;
          existing.readyForCustomerId = null;
          spawnParticles(state, tile.tx, tile.ty, 'sparkle', 6);
          sound.playPlace();
          showToast(`Moved ${def.name}!`);
        }
        setBuildMode((b) => ({ ...b, movingUid: null, selectedDefId: null }));
        saveGameState(state);
        forceUi();
        return;
      }

      if (!state.inventory) state.inventory = {};
      const storedQty = state.inventory[defId] ?? 0;
      const fromStorage = storedQty > 0;

      if (!fromStorage && state.rm < def.cost) {
        showToast(`Need RM ${def.cost} to buy ${def.name}!`);
        return;
      }

      if (fromStorage) {
        state.inventory[defId] = storedQty - 1;
        if (state.inventory[defId] <= 0) {
          delete state.inventory[defId];
          setBuildMode((b) => ({ ...b, selectedDefId: null }));
        }
      } else {
        state.rm -= def.cost;
        if (defId === 'buffet_counter' && (state.buffetStock ?? 0) <= 0) {
          state.buffetStock = 8;
          state.buffetTimer = 10;
        }
      }

      state.stats.furniture_placed += 1;
      targetList.push({
        uid: makeUid('furn'),
        defId,
        tx: tile.tx,
        ty: tile.ty,
        rot: buildModeRef.current.rotation,
        dirty: false,
        dirtLevel: 0,
      });
      spawnFloatingText(
        state,
        tile.tx,
        tile.ty,
        fromStorage ? '📦 Placed' : def.popularity > 0 ? `+${def.popularity}★` : '✨ Placed',
        '#A7F3A0',
        0.95
      );
      spawnParticles(state, tile.tx, tile.ty, 'sparkle', 7);
      sound.playPlace();
      saveGameState(state);
      forceUi();
      return;
    }

    // NORMAL INTERACTIVE PLAY MODE
    const hit = hitTestCanvas(cx, cy, rect.width, rect.height, state, cameraRef.current);
    if (!hit) {
      setSelected(null);
      return;
    }

    if (hit.kind === 'fusebox') {
      if (fixBlackout(state)) {
        showToast('💡 Power Restored! +RM 45 Hero Bonus!');
        saveGameState(state);
        forceUi();
      }
      return;
    }

    if (hit.kind === 'fly') {
      if (swatFly(state, hit.id)) {
        forceUi();
      }
      return;
    }

    if (hit.kind === 'doublepark') {
      if (resolveDoublePark(state)) {
        showToast('📢 Announced car plate over mic! +RM 35 & +1.2★ Popularity!');
        saveGameState(state);
        forceUi();
      }
      return;
    }

    if (hit.kind === 'pasarmalam') {
      servePasarMalamTap(state);
      forceUi();
      return;
    }

    if (hit.kind === 'peddler') {
      sound.playClick();
      setSelected({ kind: 'peddler' });
      return;
    }

    if (hit.kind === 'crate') {
      collectCrate(state, hit.id);
      forceUi();
      return;
    }

    if (hit.kind === 'tapau') {
      const res = packTapauOrder(state);
      if (res.completed) {
        saveGameState(state);
        showToast(`🛵 Tapau Dispatched! +RM ${res.rewardRm}!`);
      }
      forceUi();
      return;
    }

    if (hit.kind === 'oyen') {
      petOyen(state);
      setSelected({ kind: 'oyen' });
      forceUi();
      return;
    }

    if (hit.kind === 'busker') {
      sound.playClick();
      setSelected({ kind: 'busker' });
      return;
    }

    if (hit.kind === 'furniture') {
      const f = getActiveFurnitureList().find((item) => item.uid === hit.uid);
      if (f) {
        // Immediate satisfying gameplay tap actions first!
        if (isStove(f.defId) && f.cookingOrderId) {
          triggerWokHeiBoost(state, f.uid);
          forceUi();
          return;
        }
        if (isTable(f.defId) && f.billReady) {
          settleBossKira(state, f.uid);
          forceUi();
          return;
        }
        if (
          (isTable(f.defId) && f.dirty) ||
          (f.defId === 'toilet' && (f.dirtLevel ?? 0) >= 20 && !f.occupiedBy)
        ) {
          triggerManualClean(state, f.uid);
          forceUi();
          return;
        }
        if (f.defId === 'buffet_counter' && (state.buffetStock ?? 0) <= 0) {
          const res = refillBuffetCounter(state);
          showToast(res.msg);
          if (res.ok) saveGameState(state);
          forceUi();
          return;
        }
      }
      sound.playClick();
      setSelected({ kind: 'furniture', uid: hit.uid });
      return;
    }

    if (hit.kind === 'staff') {
      sound.playClick();
      setSelected({ kind: 'staff', uid: hit.uid });
      return;
    }

    if (hit.kind === 'customer') {
      sound.playClick();
      setSelected({ kind: 'customer', uid: hit.uid });
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const delta = e.deltaY > 0 ? -0.08 : 0.08;
    cameraRef.current.zoom = Math.max(0.55, Math.min(1.65, cameraRef.current.zoom + delta));
  };

  const adjustZoom = (delta: number) => {
    cameraRef.current.zoom = Math.max(0.55, Math.min(1.65, cameraRef.current.zoom + delta));
    sound.playClick();
  };

  const resetCamera = () => {
    cameraRef.current = {
      x: 0,
      y: 0,
      zoom: window.innerWidth < 680 ? 0.78 : 1.05,
    };
    sound.playClick();
  };

  // UI ACTION HANDLERS
  const handleSelectDish = (category: DishCategory, dishId: string) => {
    const state = stateRef.current;
    const prevDishId = state.activeMenu[category];
    state.activeMenu[category] = dishId;
    if (state.signatureCombo) {
      if (category === 'drink') {
        state.signatureCombo.drinkId = dishId;
      } else if (state.signatureCombo.foodId === prevDishId) {
        state.signatureCombo.foodId = dishId;
      }
    }
    sound.playClick();
    saveGameState(state);
    showToast(`Now serving ${DISH_MAP[dishId]?.name}!`);
    forceUi();
  };

  const handleUnlockDish = (dishId: string) => {
    const state = stateRef.current;
    const dish = DISH_MAP[dishId];
    if (!dish || state.unlockedDishes.includes(dishId)) return;
    if (state.level < dish.unlockLevel || state.rm < dish.unlockCost) return;
    state.rm -= dish.unlockCost;
    state.unlockedDishes.push(dishId);
    const prevDishId = state.activeMenu[dish.category];
    state.activeMenu[dish.category] = dishId;
    if (state.signatureCombo) {
      if (dish.category === 'drink') {
        state.signatureCombo.drinkId = dishId;
      } else if (state.signatureCombo.foodId === prevDishId) {
        state.signatureCombo.foodId = dishId;
      }
    }
    sound.playLevelUp();
    saveGameState(state);
    showToast(`Unlocked & added ${dish.name} to Menu! 🎉`);
    forceUi();
  };

  const handleUpgradeDish = (dishId: string) => {
    const state = stateRef.current;
    const currentLv = state.dishLevels[dishId] ?? 1;
    if (currentLv >= 10) return;
    const cost = getDishUpgradeCost(dishId, currentLv);
    if (state.rm < cost.rm) return;
    for (const [ingId, qty] of Object.entries(cost.ingredients)) {
      if ((state.ingredients[ingId as IngredientId] ?? 0) < (qty ?? 0)) return;
    }
    state.rm -= cost.rm;
    for (const [ingId, qty] of Object.entries(cost.ingredients)) {
      state.ingredients[ingId as IngredientId] -= qty ?? 0;
    }
    state.dishLevels[dishId] = currentLv + 1;
    state.stats.dishes_upgraded += 1;
    grantXp(state, 18);
    sound.playLevelUp();
    saveGameState(state);
    showToast(`${DISH_MAP[dishId]?.name} upgraded to Lv.${currentLv + 1}! ⭐`);
    forceUi();
  };

  const handleChangeRole = (staffUid: string, role: StaffRole) => {
    const staff = stateRef.current.staff.find((s) => s.uid === staffUid);
    if (!staff) return;
    // Clear any reservations & active stove orders held by this staff so stoves never stall
    for (const f of stateRef.current.furniture) {
      const heldByStaff =
        f.reservedBy === staff.uid || f.occupiedBy === staff.uid || f.uid === staff.targetUid;
      if (f.reservedBy === staff.uid) f.reservedBy = null;
      if (f.occupiedBy === staff.uid) f.occupiedBy = null;
      if (heldByStaff && isStove(f.defId) && f.cookingOrderId) {
        f.cookingOrderId = null;
        f.cookProgress = 0;
      }
    }
    staff.role = role;
    staff.state = 'idle';
    staff.path = [];
    staff.targetUid = null;
    staff.carryingDishId = null;
    staff.carryingForCustomerId = null;
    staff.bubbleText = `Siap jadi ${role}! 💪`;
    staff.bubbleTimer = 2.5;
    sound.playClick();
    saveGameState(stateRef.current);
    forceUi();
  };

  const handleBoostStaff = (staffUid: string, drink: 'kopi' | 'milo') => {
    if (boostStaffWithDrink(stateRef.current, staffUid, drink)) {
      saveGameState(stateRef.current);
      forceUi();
    } else {
      showToast('Not enough RM!');
    }
  };

  const handleHireStaff = (candidateId: string) => {
    const state = stateRef.current;
    if (state.staff.some((s) => s.candidateId === candidateId)) return;
    const c = STAFF_CANDIDATES.find((cand) => cand.id === candidateId);
    if (!c || state.rm < c.hireCost || state.level < c.unlockLevel) return;
    state.rm -= c.hireCost;
    const ent = getEntranceTile(state.gridSize);
    const member = createStaffFromCandidate(candidateId, ent.tx, ent.ty);
    state.staff.push(member);
    state.stats.staff_hired += 1;
    sound.playLevelUp();
    saveGameState(state);
    showToast(`Welcome to the team, ${c.name}! 🎉`);
    forceUi();
  };

  const handleBuyIngredient = (id: IngredientId) => {
    const state = stateRef.current;
    const def = INGREDIENTS[id];
    if (!def || state.rm < def.buyPrice) return;
    state.rm -= def.buyPrice;
    state.ingredients[id] = (state.ingredients[id] ?? 0) + 1;
    sound.playCrate();
    saveGameState(state);
    forceUi();
  };

  const handleBuyMysteryBundle = () => {
    const state = stateRef.current;
    if (state.rm < 55) return;
    state.rm -= 55;
    const gained: string[] = [];
    for (let i = 0; i < 4; i++) {
      const ing = INGREDIENT_LIST[Math.floor(Math.random() * INGREDIENT_LIST.length)];
      state.ingredients[ing.id] = (state.ingredients[ing.id] ?? 0) + 1;
      gained.push(ing.emoji);
    }
    sound.playCrate();
    saveGameState(state);
    showToast(`Pasar Bundle opened: ${gained.join(' ')}!`);
    forceUi();
  };

  const handleClaimQuest = (questId: string) => {
    const state = stateRef.current;
    if (state.claimedQuests.includes(questId)) return;
    const q = QUESTS.find((item) => item.id === questId);
    if (!q || (state.stats[q.metric] ?? 0) < q.target) return;

    state.claimedQuests.push(questId);
    state.rm += q.rewardRm;
    state.stats.rm_earned += q.rewardRm;
    if (q.rewardIngredients) {
      for (const [ingId, qty] of Object.entries(q.rewardIngredients)) {
        state.ingredients[ingId as IngredientId] =
          (state.ingredients[ingId as IngredientId] ?? 0) + (qty ?? 0);
      }
    }
    grantXp(state, q.rewardXp);
    sound.playLevelUp();
    saveGameState(state);
    showToast(`Quest Complete! +RM ${q.rewardRm} & +${q.rewardXp} XP! 🏆`);
    forceUi();
  };

  const handleSelectFloorTheme = (themeId: FloorThemeId, cost: number) => {
    const state = stateRef.current;
    if (state.floorTheme === themeId) return;
    if (state.rm < cost) {
      showToast(`Need RM ${cost} for this tile theme!`);
      return;
    }
    state.rm -= cost;
    state.floorTheme = themeId;
    sound.playPlace();
    saveGameState(state);
    showToast('Updated Kopitiam floor & wall tiles!');
    forceUi();
  };

  const handleExpandShop = (size: number, cost: number) => {
    const state = stateRef.current;
    if (state.gridSize >= size || state.rm < cost) return;
    state.rm -= cost;
    state.gridSize = size;
    if (state.busker) {
      state.busker.y = size;
      state.busker.x = Math.min(state.busker.x, size - 1);
    }
    if (state.peddler) {
      state.peddler.y = size;
      state.peddler.x = Math.min(state.peddler.x, size - 1);
    }
    sound.playLevelUp();
    saveGameState(state);
    showToast(`Shop expanded to ${size}×${size} shoplot! 🎉`);
    forceUi();
  };

  const handleUnlockKakiLima = () => {
    const state = stateRef.current;
    if (state.kakiLimaUnlocked || state.rm < 150) return;
    state.rm -= 150;
    state.kakiLimaUnlocked = true;
    const mid = Math.floor(state.gridSize / 2);
    spawnFloatingText(state, mid, state.gridSize, '🌙 KAKI LIMA OPEN! +30% Night Tips!', '#FFE169', 1.2);
    spawnParticles(state, mid, state.gridSize, 'sparkle', 14);
    sound.playLevelUp();
    saveGameState(state);
    showToast('Permit Kaki Lima approved! Place tables & chairs outside! 🌙');
    forceUi();
  };

  const handleUnlockCanopy = () => {
    const state = stateRef.current;
    if (!state.kakiLimaUnlocked || state.canopyUnlocked || state.rm < 220) return;
    state.rm -= 220;
    state.canopyUnlocked = true;
    const mid = Math.floor(state.gridSize / 2);
    spawnFloatingText(state, mid, state.gridSize, '⛺ KHEMAH KANOPI INSTALLED!', '#7CE8C8', 1.2);
    spawnParticles(state, mid, state.gridSize, 'sparkle', 14);
    sound.playLevelUp();
    saveGameState(state);
    showToast('Khemah Kanopi installed — outdoor seats stay dry during Hujan Lebat! ⛺');
    forceUi();
  };

  const getActiveFurnitureList = () => {
    const s = stateRef.current;
    return s.activeFloor === 2 && s.floor2Unlocked
      ? (s.furnitureFloor2 ?? (s.furnitureFloor2 = []))
      : s.furniture;
  };

  const releaseEntitiesFromFurniture = (s: GameState, uid: string) => {
    for (const st of s.staff) {
      if (st.targetUid === uid) {
        st.state = 'idle';
        st.path = [];
        st.targetUid = null;
        st.carryingDishId = null;
        st.carryingForCustomerId = null;
      }
    }
    const ent = getEntranceTile(s.gridSize);
    for (const c of s.customers) {
      if (c.seatUid === uid || c.tableUid === uid || c.toiletUid === uid) {
        if (c.seatUid) {
          const seat = s.furniture.find((f) => f.uid === c.seatUid);
          if (seat) {
            if (seat.occupiedBy === c.uid) seat.occupiedBy = null;
            if (seat.reservedBy === c.uid) seat.reservedBy = null;
          }
        }
        if (c.toiletUid) {
          const t = s.furniture.find((f) => f.uid === c.toiletUid);
          if (t) {
            if (t.occupiedBy === c.uid) t.occupiedBy = null;
            if (t.reservedBy === c.uid) t.reservedBy = null;
          }
        }
        if (c.tableUid) {
          const tbl = s.furniture.find((f) => f.uid === c.tableUid);
          if (tbl) tbl.servedDishId = null;
        }
        for (const f of s.furniture) {
          if (f.cookingOrderId === c.uid) {
            f.cookingOrderId = null;
            f.cookProgress = 0;
            f.occupiedBy = null;
            f.reservedBy = null;
          }
          if (f.readyForCustomerId === c.uid) {
            f.readyForCustomerId = null;
            f.readyDishId = null;
            f.reservedBy = null;
          }
        }
        for (const st of s.staff) {
          if (st.carryingForCustomerId === c.uid) {
            st.state = 'idle';
            st.path = [];
            st.targetUid = null;
            st.carryingDishId = null;
            st.carryingForCustomerId = null;
          }
        }
        c.seatUid = null;
        c.tableUid = null;
        c.toiletUid = null;
        c.state = 'leaving';
        c.path = [{ tx: ent.tx, ty: ent.ty }];
      }
    }
  };

  const handleStartMoveFurniture = (uid: string) => {
    const f = getActiveFurnitureList().find((item) => item.uid === uid);
    if (!f) return;
    setSelected(null);
    setActiveModal('none');
    setBuildMode({
      active: true,
      selectedDefId: f.defId,
      movingUid: f.uid,
      rotation: f.rot,
      hoverTile: { tx: f.tx, ty: f.ty },
    });
    sound.playClick();
  };

  const handleRotateFurniture = (uid: string) => {
    const f = getActiveFurnitureList().find((item) => item.uid === uid);
    if (!f) return;
    f.rot = (((f.rot ?? 0) + 1) % 4) as Direction;
    const dirs = ['SE', 'SW', 'NW', 'NE'] as const;
    spawnFloatingText(stateRef.current, f.tx, f.ty, `🔄 ${dirs[f.rot]}`, '#FFE169', 0.9);
    spawnParticles(stateRef.current, f.tx, f.ty, 'sparkle', 4);
    sound.playClick();
    saveGameState(stateRef.current);
    forceUi();
  };

  const handleChangeOutfit = (staffUid: string, outfit: StaffOutfitId) => {
    const staff = stateRef.current.staff.find((s) => s.uid === staffUid);
    if (!staff) return;
    staff.outfit = outfit;
    staff.bubbleText = 'Fuhh bergaya! ✨';
    staff.bubbleTimer = 2.4;
    sound.playClick();
    saveGameState(stateRef.current);
    forceUi();
  };

  const handleStoreFurniture = (uid: string) => {
    const state = stateRef.current;
    const list = getActiveFurnitureList();
    const idx = list.findIndex((item) => item.uid === uid);
    if (idx === -1) return;
    const item = list[idx];
    const def = FURNITURE_MAP[item.defId];
    if (
      list === state.furniture &&
      isStove(item.defId) &&
      state.furniture.filter((f) => isStove(f.defId)).length <= 1
    ) {
      showToast('Keep at least 1 cooking stove in your kitchen!');
      return;
    }
    releaseEntitiesFromFurniture(state, item.uid);
    list.splice(idx, 1);
    if (!state.inventory) state.inventory = {};
    state.inventory[item.defId] = (state.inventory[item.defId] ?? 0) + 1;
    setSelected(null);
    sound.playPlace();
    saveGameState(state);
    showToast(`📦 Stored ${def?.name ?? 'item'} in Storeroom (re-place free anytime)!`);
    forceUi();
  };

  const handleSelectBranch = (branchId: BranchId) => {
    const state = stateRef.current;
    const info = BRANCH_MAP[branchId];
    if (!info) return;
    if (!state.unlockedBranches) state.unlockedBranches = ['kl'];
    const owned = state.unlockedBranches.includes(branchId);
    if (!owned) {
      if (state.level < info.unlockLevel || state.rm < info.cost) {
        showToast(`Requires Lv.${info.unlockLevel} & RM ${info.cost}!`);
        return;
      }
      state.rm -= info.cost;
      state.unlockedBranches.push(branchId);
      // Automatically unlock the branch's 2 signature regional dishes!
      for (const dId of info.signatureDishes) {
        if (!state.unlockedDishes.includes(dId)) {
          state.unlockedDishes.push(dId);
        }
      }
      sound.playLevelUp();
      showToast(`${info.emoji} Opened ${info.name} Branch & unlocked regional dishes! 🎉`);
    } else {
      sound.playClick();
      showToast(`${info.emoji} Switched to ${info.name}!`);
    }
    state.activeBranch = branchId;
    saveGameState(state);
    forceUi();
  };

  const capturePolaroid = () => {
    sound.playShutter();
    if (canvasRef.current) {
      try {
        setSnapshotUrl(canvasRef.current.toDataURL('image/png'));
      } catch {
        setSnapshotUrl(null);
      }
    }
    setSelected(null);
    setActiveModal('photo');
  };

  const handleSellFurniture = (uid: string) => {
    const state = stateRef.current;
    const list = getActiveFurnitureList();
    const idx = list.findIndex((item) => item.uid === uid);
    if (idx === -1) return;
    const item = list[idx];
    const def = FURNITURE_MAP[item.defId];
    // Prevent selling the very last stove so the shop never stalls
    if (
      list === state.furniture &&
      isStove(item.defId) &&
      state.furniture.filter((f) => isStove(f.defId)).length <= 1
    ) {
      showToast('Keep at least 1 cooking stove in your kitchen!');
      return;
    }
    const refund = Math.round((def?.cost ?? 20) * 0.6);
    releaseEntitiesFromFurniture(state, item.uid);
    list.splice(idx, 1);
    state.rm += refund;
    setSelected(null);
    sound.playCash();
    saveGameState(state);
    showToast(`Sold ${def?.name ?? 'item'} for RM ${refund}`);
    forceUi();
  };

  const handleClaimOffline = () => {
    if (!offlineSummary) return;
    const state = stateRef.current;
    state.rm += offlineSummary.rmEarned;
    state.stats.rm_earned += offlineSummary.rmEarned;
    state.ingredients[offlineSummary.bonusIngredient] =
      (state.ingredients[offlineSummary.bonusIngredient] ?? 0) + offlineSummary.bonusAmount;
    grantXp(state, offlineSummary.xpEarned);
    setOfflineSummary(null);
    sound.playCash();
    saveGameState(state);
    forceUi();
  };

  const handleRefillBuffet = () => {
    const s = stateRef.current;
    const res = refillBuffetCounter(s);
    showToast(res.msg);
    if (res.ok) saveGameState(s);
    forceUi();
  };

  const handleSelectRadioStation = (station: RadioStationId) => {
    const s = stateRef.current;
    s.radioStation = station;
    sound.setMusicStation(station);
    if (!s.muted && !s.musicOn) {
      s.musicOn = true;
      sound.setMusicEnabled(true);
    }
    const info = RADIO_STATIONS.find((r) => r.id === station);
    saveGameState(s);
    showToast(`📻 ${info?.emoji ?? '🎵'} ${info?.name ?? station}: ${info?.buffText ?? ''}`);
    forceUi();
  };

  const handleContinueGame = () => {
    const s = stateRef.current;
    sound.muted = s.muted;
    sound.playOrderPop();
    sound.setMusicStation(s.radioStation ?? 'lofi');
    sound.setAmbienceEnabled(s.ambienceOn && !s.muted);
    sound.setMusicEnabled(s.musicOn && !s.muted);
    setShowStartScreen(false);
    showToast(`Selamat kembali ke ${s.shopName}! 🧋`);
    forceUi();
  };

  const handleStartNewGame = (shopName: string, preset: StarterPresetId) => {
    const fresh = resetSavedGame({ shopName, preset });
    stateRef.current = fresh;
    sound.muted = fresh.muted;
    sound.setRainSoundEnabled(false);
    sound.setAmbienceEnabled(false);
    sound.setMusicStation(fresh.radioStation ?? 'lofi');
    sound.setMusicEnabled(false);
    saveGameState(fresh);
    setHasSave(true);
    setOfflineSummary(null);
    setActiveModal('none');
    setShowTehTarikGame(false);
    setShowRotiGame(false);
    setShowKuahGame(false);
    setSelected(null);
    setBuildMode({
      active: false,
      selectedDefId: null,
      movingUid: null,
      rotation: 0,
      hoverTile: null,
    });
    setIsPaused(false);
    setShowStartScreen(false);
    sound.playLevelUp();
    showToast(`${fresh.shopName} is now OPEN 24 JAM! 🚀`);
    forceUi();
  };

  const handleRestoreSave = async (
    rawCode: string
  ): Promise<{ ok: boolean; msg: string }> => {
    const trimmed = rawCode.trim();
    const isShortCloud = /^MAMAK-[A-Z0-9]{4,8}$/i.test(trimmed);
    const res = isShortCloud ? await downloadCloudSave(trimmed) : importSaveCode(trimmed);
    if (!res.ok) {
      showToast(res.error);
      return { ok: false, msg: res.error };
    }
    stateRef.current = res.state;
    sound.muted = res.state.muted;
    sound.setRainSoundEnabled(false);
    sound.setMusicStation(res.state.radioStation ?? 'lofi');
    sound.setAmbienceEnabled(res.state.ambienceOn && !res.state.muted);
    sound.setMusicEnabled(res.state.musicOn && !res.state.muted);
    setHasSave(true);
    setOfflineSummary(null);
    setActiveModal('none');
    setShowTehTarikGame(false);
    setShowRotiGame(false);
    setShowKuahGame(false);
    setSelected(null);
    setShowStartScreen(false);
    sound.playLevelUp();
    showToast(`📲 Restored "${res.state.shopName}" (Lv.${res.state.level})! Welcome back!`);
    forceUi();
    return { ok: true, msg: `✅ Restored "${res.state.shopName}"!` };
  };

  const state = stateRef.current;
  const dayPhase = getDayPhaseInfo(state.timeOfDay);

  const [onlineCount, setOnlineCount] = useState<number | null>(null);

  useEffect(() => {
    let sid = '';
    try {
      sid = sessionStorage.getItem('mamak_city_sid') ?? '';
      if (!sid) {
        sid = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('mamak_city_sid', sid);
      }
    } catch {
      sid = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    }

    let cancelled = false;
    const ping = async () => {
      if (document.visibilityState === 'hidden') return;
      try {
        const res = await fetch('/api/online', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: sid }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as { ok?: boolean; online?: number | null };
        if (!cancelled && data.ok && typeof data.online === 'number') {
          setOnlineCount(data.online);
        }
      } catch {
        // ignore offline / local dev without worker
      }
    };

    ping();
    const timer = window.setInterval(ping, 60000);
    const onVis = () => {
      if (document.visibilityState === 'visible') ping();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  const [celebrationBanner, setCelebrationBanner] = useState<{ id: number; text: string } | null>(
    null
  );
  const prevLevelRef = useRef(state.level);
  const prevFeverActiveRef = useRef(state.feverTimer > 0);
  const celebrationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const triggerBanner = (text: string) => {
      setCelebrationBanner({ id: Date.now(), text });
      if (celebrationTimerRef.current) window.clearTimeout(celebrationTimerRef.current);
      celebrationTimerRef.current = window.setTimeout(() => setCelebrationBanner(null), 2450);
    };

    if (state.level > prevLevelRef.current && !showStartScreen) {
      triggerBanner(`🎉 LEVEL ${state.level} UNLOCKED!!`);
    }
    prevLevelRef.current = state.level;

    const feverNow = state.feverTimer > 0;
    if (feverNow && !prevFeverActiveRef.current && !showStartScreen) {
      triggerBanner(`🧋 TEH TARIK FEVER ${state.feverMultiplier}× RM!!`);
    }
    prevFeverActiveRef.current = feverNow;
  }, [state.level, state.feverTimer, state.feverMultiplier, showStartScreen]);

  return (
    <main
      className="game-shell"
      data-theme-time={dayPhase.isNight ? 'night' : 'day'}
      data-theme-weather={state.weather ?? 'clear'}
    >
      <canvas
        ref={canvasRef}
        id="mamak-canvas"
        className={`game-canvas ${buildMode.active ? 'build-cursor' : ''}`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerCancel}
        onWheel={handleWheel}
      />

      {showStartScreen ? (
        <StartScreen
          hasSave={hasSave}
          savedState={state}
          onlineCount={onlineCount}
          onContinue={handleContinueGame}
          onStartNew={handleStartNewGame}
          onRestoreSave={handleRestoreSave}
        />
      ) : (
        <>
          {celebrationBanner && (
            <div key={celebrationBanner.id} className="celebration-banner" id="celebration-banner">
              {celebrationBanner.text}
            </div>
          )}

          <TopHud
            state={state}
            isPaused={isPaused}
            isRenovating={buildMode.active}
            cleanView={cleanView}
            onToggleCleanView={() => {
              sound.playClick();
              setCleanView((v) => !v);
              setSelected(null);
              setActiveModal('none');
            }}
            onTogglePause={() => {
              sound.playClick();
              setIsPaused((prev) => {
                const next = !prev;
                showToast(
                  next
                    ? '🪧 Kedai Tutup — customers & timers paused!'
                    : '🟢 Kedai Buka! Back in business!'
                );
                return next;
              });
            }}
            onActivateFever={() => {
              if (state.feverMeter >= 100 && state.feverTimer <= 0) {
                sound.playOrderPop();
                setSelected(null);
                setShowTehTarikGame(true);
              } else {
                showToast('Serve customers & tap Wok Hei to charge Fever to 100%!');
              }
            }}
            onFixBlackout={() => {
              if (fixBlackout(state)) {
                showToast('💡 Power Restored! +RM 45 Hero Bonus!');
                saveGameState(state);
                forceUi();
              }
            }}
            onResolveDoublePark={() => {
              if (resolveDoublePark(state)) {
                showToast('📢 Announced car plate over mic! +RM 35 & +1.2★ Popularity!');
                saveGameState(state);
                forceUi();
              }
            }}
            onTriggerGoalCheer={() => {
              if (triggerBolaGoalCheer(state)) {
                showToast('⚽ GOOOAL!! Shop cheered! +RM 65 & +22% Fever!');
                saveGameState(state);
                forceUi();
              }
            }}
            onOpenRotiShow={() => {
              sound.playOrderPop();
              setSelected(null);
              setShowRotiGame(true);
            }}
            onOpenKuahOrder={() => {
              sound.playOrderPop();
              setSelected(null);
              setShowKuahGame(true);
            }}
            onServePasarMalam={() => {
              servePasarMalamTap(state);
              forceUi();
            }}
            onCheerWatchParty={() => {
              const res = cheerWatchParty(state);
              if (res.completed) {
                saveGameState(state);
                showToast(`🏆 MALAYSIA JUARA!! +RM ${res.rewardRm} & Piala Juara in Storeroom!`);
              }
              forceUi();
            }}
            onOpenPhoto={capturePolaroid}
            onOpenRoda={() => {
              sound.playClick();
              setActiveModal('roda');
            }}
            onToggleFloor={() => {
              state.activeFloor = state.activeFloor === 2 ? 1 : 2;
              sound.playClick();
              setSelected(null);
              setBuildMode((b) => ({ ...b, movingUid: null }));
              showToast(
                state.activeFloor === 2
                  ? '🏢 Tingkat 2 Aircond VIP Rooftop Deck!'
                  : '🏪 Back to 1F Street Level & Kaki Lima!'
              );
              forceUi();
            }}
            onToggleAmbience={() => {
              state.ambienceOn = !state.ambienceOn;
              if (state.ambienceOn && state.muted) {
                state.muted = false;
                sound.muted = false;
              }
              sound.setAmbienceEnabled(state.ambienceOn && !state.muted);
              saveGameState(state);
              showToast(
                state.ambienceOn
                  ? '☕ Mamak Shop Ambience ON (Wok Sizzle, Cup Clinks & Chatter)!'
                  : '🔇 Mamak Shop Ambience OFF'
              );
              forceUi();
            }}
            onToggleMusic={() => {
              state.musicOn = !state.musicOn;
              if (state.musicOn && state.muted) {
                state.muted = false;
                sound.muted = false;
              }
              sound.setMusicStation(state.radioStation ?? 'lofi');
              sound.setMusicEnabled(state.musicOn && !state.muted);
              saveGameState(state);
              const station = RADIO_STATIONS.find((r) => r.id === (state.radioStation ?? 'lofi'));
              showToast(
                state.musicOn
                  ? `📻 ${station?.emoji ?? '🎵'} ${station?.name ?? 'Radio Mamak'} ON!`
                  : '🔇 Radio Mamak OFF'
              );
              forceUi();
            }}
            onToggleMute={() => {
              state.muted = !state.muted;
              sound.muted = state.muted;
              sound.setMusicEnabled(state.musicOn && !state.muted);
              sound.setAmbienceEnabled(state.ambienceOn && !state.muted);
              sound.setRainSoundEnabled(!state.muted && state.weather === 'ribut_petir');
              saveGameState(state);
              forceUi();
            }}
            onToggleSpeed={() => {
              state.gameSpeed = state.gameSpeed === 1 ? 2 : 1;
              sound.playClick();
              forceUi();
            }}
            onOpenSettings={() => {
              sound.playClick();
              setActiveModal('settings');
            }}
          >
            {!cleanView &&
              !buildMode.active &&
              activeModal === 'none' &&
              !(state.activeFloor === 2 && state.floor2Unlocked) && (
                <OrderChitsRail
                  state={state}
                  onWokBoost={(stoveUid) => {
                    if (triggerWokHeiBoost(state, stoveUid)) {
                      forceUi();
                    }
                  }}
                />
              )}
          </TopHud>

          {/* Floating Tapau Delivery Rider Ticket */}
          {!cleanView && state.tapauOrder && !buildMode.active && activeModal === 'none' && (
            <TapauWidget
              order={state.tapauOrder}
              streak={state.tapauStreak}
              onPack={() => {
                const res = packTapauOrder(state);
                if (res.completed) {
                  saveGameState(state);
                  showToast(`🛵 Tapau Dispatched! +RM ${res.rewardRm}!`);
                }
                forceUi();
              }}
            />
          )}

          {/* First-time player contextual onboarding hint (for new visitors) */}
          {!cleanView &&
            !hintDismissed &&
            !state.tapauOrder &&
            !selected &&
            state.stats.dishes_served < 8 &&
            !buildMode.active &&
            activeModal === 'none' && (
              <div className="onboarding-hint" id="onboarding-hint" role="note">
                <span className="onboarding-hand">👆</span>
                <span className="onboarding-text">
                  {state.furniture.some((f) => isTable(f.defId) && f.billReady)
                    ? 'Tap the table with "Kira!" for instant bonus tips!'
                    : state.furniture.some((f) => isStove(f.defId) && f.cookingOrderId)
                      ? 'Tap the sizzling stove for a Wok Hei speed boost!'
                      : state.furniture.some((f) => isTable(f.defId) && f.dirty)
                        ? 'Tap the dirty table to wipe it & keep Gred A!'
                        : 'Drag to pan · Pinch to zoom · Tap sizzling stoves & Kira! bills'}
                </span>
                <button
                  className="onboarding-close"
                  onClick={() => setHintDismissed(true)}
                  aria-label="Dismiss tip"
                >
                  ✕
                </button>
              </div>
            )}

          {/* Helpful interactive tip pill */}
          {!cleanView && !buildMode.active && state.stats.dishes_served >= 8 && (
            <div className="quick-tip-pill">
              🔥 <strong>Tap stoves</strong> for Wok Hei · 🧮 <strong>Tap Kira!</strong> for speed tips · ☕{' '}
              <strong>Shop Ambience</strong> in top bar!
            </div>
          )}

          {/* Camera zoom & re-center */}
          {!cleanView && (
            <div className="camera-controls">
              <button className="icon-btn" onClick={() => adjustZoom(0.14)} title="Zoom In" aria-label="Zoom In">
                <Plus size={17} />
              </button>
              <button className="icon-btn" onClick={() => adjustZoom(-0.14)} title="Zoom Out" aria-label="Zoom Out">
                <Minus size={17} />
              </button>
              <button className="icon-btn" onClick={resetCamera} title="Center View" aria-label="Center View">
                <Compass size={17} />
              </button>
            </div>
          )}

          {/* Contextual inspector popover */}
          {!cleanView && !buildMode.active && activeModal === 'none' && (
            <EntityPopover
              state={state}
              selected={selected}
              onDismiss={() => setSelected(null)}
              onBoostStaff={handleBoostStaff}
              onChangeRole={handleChangeRole}
              onStartMoveFurniture={handleStartMoveFurniture}
              onRotateFurniture={handleRotateFurniture}
              onStoreFurniture={handleStoreFurniture}
              onSellFurniture={handleSellFurniture}
              onWokBoost={(uid) => {
                triggerWokHeiBoost(state, uid);
                forceUi();
              }}
              onManualClean={(uid) => {
                triggerManualClean(state, uid);
                forceUi();
              }}
              onPetOyen={() => {
                petOyen(state);
                forceUi();
              }}
              onFeedOyen={() => {
                if (feedOyen(state)) {
                  saveGameState(state);
                  showToast(
                    state.oyenAdopted
                      ? '👑 Oyen is your permanent mascot on Tilam Oyen! +20% Tips!'
                      : `🐈 Oyen loved Ikan Bilis! (${state.oyenFeedsCount}/3 to Adopt!)`
                  );
                  forceUi();
                } else {
                  showToast('Need RM 5 for Ikan Bilis!');
                }
              }}
              onTipBusker={() => {
                if (tipBusker(state)) {
                  saveGameState(state);
                  showToast('🎸 Acoustic night tunes! Customer wait drain -50% for 45s!');
                  setSelected(null);
                  forceUi();
                } else {
                  showToast('Need RM 10 to tip the busker!');
                }
              }}
              onInteractPeddler={() => {
                const res = interactPeddler(state);
                showToast(res.msg);
                if (res.ok) {
                  saveGameState(state);
                  setSelected(null);
                }
                forceUi();
              }}
              onSettleKira={(uid) => {
                if (settleBossKira(state, uid)) {
                  setSelected(null);
                  forceUi();
                }
              }}
              onRefillBuffet={handleRefillBuffet}
              onSelectRadioStation={handleSelectRadioStation}
            />
          )}

          {/* Build Mode Drawer OR Bottom Dock */}
          {buildMode.active ? (
            <ShopDrawer
              state={state}
              buildMode={buildMode}
              onSelectDef={(defId) => {
                sound.playClick();
                setBuildMode((b) => ({ ...b, selectedDefId: defId, movingUid: null }));
              }}
              onRotate={() => {
                sound.playClick();
                setBuildMode((b) => ({ ...b, rotation: ((b.rotation + 1) % 4) as Direction }));
              }}
              onClose={() => {
                sound.playClick();
                setBuildMode((b) => ({ ...b, active: false, selectedDefId: null, movingUid: null }));
              }}
              onSelectFloorTheme={handleSelectFloorTheme}
              onExpandShop={handleExpandShop}
              onUnlockKakiLima={handleUnlockKakiLima}
              onUnlockCanopy={handleUnlockCanopy}
              onUnlockFloor2={() => {
                if (state.floor2Unlocked || state.level < 4 || state.rm < 650) return;
                state.rm -= 650;
                state.floor2Unlocked = true;
                state.activeFloor = 2;
                sound.playLevelUp();
                saveGameState(state);
                showToast('🏢 Tingkat 2 VIP Rooftop Deck unlocked! Place VIP tables for passive RM!');
                forceUi();
              }}
              onAdoptTompok={() => {
                if (state.tompokAdopted || state.level < 3 || state.rm < 180) return;
                state.rm -= 180;
                state.tompokAdopted = true;
                const mid = Math.floor(state.gridSize / 2);
                spawnFloatingText(state, mid, mid, '🐈‍⬛ KUCING TOMPOK ADOPTED!', '#FFE169', 1.2);
                spawnParticles(state, mid, mid, 'sparkle', 14);
                sound.playLevelUp();
                saveGameState(state);
                showToast('🐈‍⬛ Kucing Tompok joined your shop! Auto-swats Lalat flies for +RM 4!');
                forceUi();
              }}
              onAdoptMurai={() => {
                if (state.muraiAdopted || state.level < 4 || state.rm < 220) return;
                state.rm -= 220;
                state.muraiAdopted = true;
                const mid = Math.floor(state.gridSize / 2);
                spawnFloatingText(state, mid, state.gridSize, '🐦 BURUNG MURAI SINGING!', '#7CE8C8', 1.2);
                spawnParticles(state, mid, state.gridSize, 'sparkle', 14);
                sound.playLevelUp();
                saveGameState(state);
                showToast('🐦 Burung Murai cage hung on Kaki Lima! Customers stay calm longer!');
                forceUi();
              }}
              onUpgradeRiderFleet={() => {
                const res = upgradeRiderFleet(state);
                showToast(res.msg);
                if (res.ok) saveGameState(state);
                forceUi();
              }}
            />
          ) : !cleanView ? (
            <BottomDock
              state={state}
              activeModal={activeModal}
              buildActive={buildMode.active}
              onOpenModal={(m) => {
                sound.playClick();
                setSelected(null);
                setActiveModal((prev) => (prev === m ? 'none' : m));
              }}
              onToggleBuild={() => {
                sound.playClick();
                setActiveModal('none');
                setSelected(null);
                setBuildMode((b) => ({ ...b, active: !b.active, selectedDefId: null, movingUid: null }));
              }}
            />
          ) : null}

          {/* Modals */}
          {activeModal === 'menu' && (
            <MenuModal
              state={state}
              onClose={() => setActiveModal('none')}
              onSelectDish={handleSelectDish}
              onUnlockDish={handleUnlockDish}
              onUpgradeDish={handleUpgradeDish}
              onSetCombo={(foodId, drinkId) => {
                state.signatureCombo = { foodId, drinkId };
                sound.playClick();
                saveGameState(state);
                showToast(
                  `🍱 Set Jimat updated: ${DISH_MAP[foodId]?.name} + ${DISH_MAP[drinkId]?.name}!`
                );
                forceUi();
              }}
              onInventViral={(baseDishId, toppingId, customName) => {
                const res = inventViralDish(state, baseDishId, toppingId, customName);
                showToast(res.msg);
                if (res.ok) saveGameState(state);
                forceUi();
              }}
            />
          )}

          {activeModal === 'staff' && (
            <StaffModal
              state={state}
              onClose={() => setActiveModal('none')}
              onChangeRole={handleChangeRole}
              onChangeOutfit={handleChangeOutfit}
              onBoostStaff={handleBoostStaff}
              onHireStaff={handleHireStaff}
            />
          )}

          {activeModal === 'pasar' && (
            <PasarModal
              state={state}
              onClose={() => setActiveModal('none')}
              onBuyIngredient={handleBuyIngredient}
              onBuyMysteryBundle={handleBuyMysteryBundle}
            />
          )}

          {activeModal === 'quests' && (
            <QuestsModal
              state={state}
              onClose={() => setActiveModal('none')}
              onClaimQuest={handleClaimQuest}
              onClaimDailyTask={(taskId) => {
                const res = claimDailyChallenge(state, taskId);
                showToast(res.msg);
                if (res.ok) saveGameState(state);
                forceUi();
              }}
              onClaimDailyChest={() => {
                const res = claimDailyChest(state);
                showToast(res.msg);
                if (res.ok) saveGameState(state);
                forceUi();
              }}
            />
          )}

          {activeModal === 'roda' && (
            <RodaMamakModal
              state={state}
              onClaimPrize={(prizeId) => {
                const msg = claimRodaPrize(state, prizeId);
                saveGameState(state);
                showToast(msg);
                forceUi();
              }}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'codex' && (
            <CodexModal state={state} onClose={() => setActiveModal('none')} />
          )}

          {activeModal === 'leaderboard' && (
            <LeaderboardModal
              state={state}
              onChallengeRival={() => {
                startRivalBattle(state);
                showToast('⚔️ PERANG MAMAK STARTED! Out-serve the rival cafe!');
                forceUi();
              }}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'photo' && (
            <PhotoReviewsModal
              state={state}
              snapshotDataUrl={snapshotUrl}
              onRetake={capturePolaroid}
              onClose={() => setActiveModal('none')}
            />
          )}

          {activeModal === 'settings' && (
            <SettingsModal
              state={state}
              onClose={() => setActiveModal('none')}
              onRenameShop={(name) => {
                const clean = name.trim().slice(0, 28);
                if (!clean) {
                  showToast('Please enter a shop name!');
                  return;
                }
                state.shopName = clean;
                saveGameState(state);
                showToast(`Signboard updated to "${clean}"!`);
                forceUi();
              }}
              onSelectFestival={(festivalId: FestivalId) => {
                state.activeFestival = festivalId;
                const info = FESTIVAL_MAP[festivalId];
                sound.playLevelUp();
                saveGameState(state);
                showToast(`${info.emoji} ${info.name} active! ${info.bonusText}`);
                forceUi();
              }}
              onSelectBranch={handleSelectBranch}
              onSelectLanguage={(lang: LanguageId) => {
                state.language = lang;
                sound.playClick();
                saveGameState(state);
                showToast(
                  lang === 'ms'
                    ? '🇲🇾 Bahasa Melayu aktif!'
                    : lang === 'manglish'
                      ? '🔥 Manglish Mode ONZ lah boss!'
                      : '🇬🇧 English language active!'
                );
                forceUi();
              }}
              onSelectRadioStation={handleSelectRadioStation}
              onRestoreSave={handleRestoreSave}
              onManualSave={() => {
                saveGameState(state);
                setHasSave(true);
                sound.playClick();
                showToast('Progress saved locally! 💾');
              }}
              onOpenStartScreen={() => {
                saveGameState(state);
                sound.setRainSoundEnabled(false);
                sound.setAmbienceEnabled(false);
                sound.setMusicEnabled(false);
                setHasSave(true);
                setActiveModal('none');
                setSelected(null);
                setCleanView(false);
                setShowStartScreen(true);
              }}
              onPrestige={() => {
                const res = triggerPrestige(state);
                showToast(res.msg);
                if (res.ok) saveGameState(state);
                forceUi();
              }}
              onResetGame={() => {
                sound.setRainSoundEnabled(false);
                sound.setAmbienceEnabled(false);
                sound.setMusicEnabled(false);
                stateRef.current = resetSavedGame();
                setHasSave(false);
                setActiveModal('none');
                setSelected(null);
                setCleanView(false);
                setShowStartScreen(true);
                showToast('Shop reset — pick how you want to start!');
                forceUi();
              }}
            />
          )}

          {showTehTarikGame && (
            <TehTarikModal
              onComplete={(quality) => {
                setShowTehTarikGame(false);
                activateTehTarikFever(state, quality);
                const mult = quality === 'perfect' ? '3×' : quality === 'good' ? '2.5×' : '2×';
                showToast(`🧋 TEH TARIK FEVER! ${mult} RM & Turbo Crew!`);
                forceUi();
              }}
            />
          )}

          {showRotiGame && state.rotiShow && (
            <RotiTerbangModal
              customerName={state.rotiShow.customerName}
              onComplete={(tosses) => {
                setShowRotiGame(false);
                const reward = completeRotiShow(state, tosses);
                saveGameState(state);
                showToast(`🥞 Roti Terbang ${tosses}×! +RM ${reward}!`);
                forceUi();
              }}
              onClose={() => setShowRotiGame(false)}
            />
          )}

          {showKuahGame && state.kuahOrder && (
            <KuahBanjirModal
              customerName={state.kuahOrder.customerName}
              targetCurries={state.kuahOrder.curries}
              onComplete={(matched) => {
                setShowKuahGame(false);
                const reward = completeKuahOrder(state, matched);
                saveGameState(state);
                showToast(
                  matched >= 3
                    ? `🍛 Kuah Banjir Padu 3/3! +RM ${reward}!`
                    : `🍛 Kuah Campur (${matched}/3)! +RM ${reward}`
                );
                forceUi();
              }}
              onClose={() => setShowKuahGame(false)}
            />
          )}

          {offlineSummary && <OfflineModal summary={offlineSummary} onClaim={handleClaimOffline} />}
        </>
      )}

      {toast && (
        <div className="toast-msg" role="status">
          {toast}
        </div>
      )}
    </main>
  );
}

export default App;
