import { QUESTS, STAFF_CANDIDATES, getDishUpgradeCost } from '../game/data';
import { tr } from '../game/i18n';
import { getLocalDateKey } from '../game/simulation';
import type { ActiveModal, GameState, IngredientId } from '../game/types';

interface BottomDockProps {
  state: GameState;
  activeModal: ActiveModal;
  buildActive: boolean;
  onOpenModal: (modal: ActiveModal) => void;
  onToggleBuild: () => void;
}

export function BottomDock({
  state,
  activeModal,
  buildActive,
  onOpenModal,
  onToggleBuild,
}: BottomDockProps) {
  const isTodayDaily = state.dailyChallenges?.date === getLocalDateKey();
  const dailyTasks = isTodayDaily ? (state.dailyChallenges?.tasks ?? []) : [];
  const claimableDaily =
    dailyTasks.filter((t) => !t.claimed && t.progress >= t.target).length +
    (isTodayDaily &&
    !state.dailyChallenges?.chestClaimed &&
    dailyTasks.length > 0 &&
    dailyTasks.every((t) => t.progress >= t.target)
      ? 1
      : 0);
  const claimableQuests =
    QUESTS.filter((q) => !state.claimedQuests.includes(q.id) && state.stats[q.metric] >= q.target)
      .length + claimableDaily;

  const tiredStaffCount = state.staff.filter((s) => s.stamina < 30).length;

  // Smart Affordability & Action Hints
  const canUpgradeDish = state.unlockedDishes.some((dishId) => {
    const lv = state.dishLevels[dishId] ?? 1;
    if (lv >= 10) return false;
    const cost = getDishUpgradeCost(dishId, lv);
    if (state.rm < cost.rm) return false;
    return Object.entries(cost.ingredients).every(
      ([ingId, qty]) => (state.ingredients[ingId as IngredientId] ?? 0) >= (qty ?? 0)
    );
  });

  const canHireStaff = STAFF_CANDIDATES.some(
    (c) =>
      !state.staff.some((s) => s.candidateId === c.id) &&
      state.level >= c.unlockLevel &&
      state.rm >= c.hireCost
  );

  const hasBuffet =
    state.furniture.some((f) => f.defId === 'buffet_counter') ||
    (state.furnitureFloor2 ?? []).some((f) => f.defId === 'buffet_counter');
  const buffetNeedsRefill = hasBuffet && (state.buffetStock ?? 0) <= 0;
  const hasStoredItems = Object.values(state.inventory ?? {}).some((qty) => qty > 0);

  const lang = state.language;

  return (
    <nav className="bottom-dock" aria-label="Main game actions">
      <button
        id="dock-menu"
        className={`dock-btn ${activeModal === 'menu' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('menu')}
        title={canUpgradeDish ? 'Dish upgrade available!' : 'Menu & Viral Recipe Lab'}
      >
        <span className="dock-btn-icon">🍛</span>
        <span>{tr(lang, 'dock_menu')}</span>
        {canUpgradeDish && <span className="dock-hint-dot emerald" />}
      </button>

      <button
        id="dock-staff"
        className={`dock-btn ${activeModal === 'staff' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('staff')}
        title={
          tiredStaffCount > 0
            ? `${tiredStaffCount} crew tired!`
            : canHireStaff
              ? 'New crew member ready to hire!'
              : 'Manage Mamak Crew'
        }
      >
        <span className="dock-btn-icon">👨‍🍳</span>
        <span>
          {tr(lang, 'dock_staff')} ({state.staff.length})
        </span>
        {tiredStaffCount > 0 ? (
          <span className="dock-badge">{tiredStaffCount}</span>
        ) : (
          canHireStaff && <span className="dock-hint-dot gold" />
        )}
      </button>

      <button
        id="dock-build"
        className={`dock-btn ${buildActive ? 'dock-active' : ''}`}
        onClick={onToggleBuild}
        title={
          buffetNeedsRefill
            ? 'Kaunter Lauk Campur needs refill!'
            : hasStoredItems
              ? 'Items waiting in Storeroom!'
              : 'Build, Decorate & Expand Shop'
        }
      >
        <span className="dock-btn-icon">🪑</span>
        <span>{tr(lang, 'dock_build')}</span>
        {buffetNeedsRefill ? (
          <span className="dock-hint-dot amber" />
        ) : (
          hasStoredItems && <span className="dock-hint-dot gold" />
        )}
      </button>

      <button
        id="dock-pasar"
        className={`dock-btn ${activeModal === 'pasar' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('pasar')}
      >
        <span className="dock-btn-icon">🥥</span>
        <span>{tr(lang, 'dock_pasar')}</span>
      </button>

      <button
        id="dock-quests"
        className={`dock-btn ${activeModal === 'quests' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('quests')}
      >
        <span className="dock-btn-icon">🏆</span>
        <span>{tr(lang, 'dock_quests')}</span>
        {claimableQuests > 0 && <span className="dock-badge">{claimableQuests}</span>}
      </button>

      <button
        id="dock-codex"
        className={`dock-btn ${activeModal === 'codex' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('codex')}
      >
        <span className="dock-btn-icon">📖</span>
        <span>{tr(lang, 'dock_codex')}</span>
      </button>

      <button
        id="dock-leaderboard"
        className={`dock-btn ${activeModal === 'leaderboard' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('leaderboard')}
      >
        <span className="dock-btn-icon">🥇</span>
        <span>{tr(lang, 'dock_rank')}</span>
      </button>
    </nav>
  );
}
