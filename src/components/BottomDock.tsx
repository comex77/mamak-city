import { QUESTS } from '../game/data';
import { tr } from '../game/i18n';
import { getLocalDateKey } from '../game/simulation';
import type { ActiveModal, GameState } from '../game/types';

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
  const lang = state.language;

  return (
    <nav className="bottom-dock" aria-label="Main game actions">
      <button
        id="dock-menu"
        className={`dock-btn ${activeModal === 'menu' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('menu')}
      >
        <span className="dock-btn-icon">🍛</span>
        <span>{tr(lang, 'dock_menu')}</span>
      </button>

      <button
        id="dock-staff"
        className={`dock-btn ${activeModal === 'staff' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('staff')}
      >
        <span className="dock-btn-icon">👨‍🍳</span>
        <span>
          {tr(lang, 'dock_staff')} ({state.staff.length})
        </span>
        {tiredStaffCount > 0 && <span className="dock-badge">{tiredStaffCount}</span>}
      </button>

      <button
        id="dock-build"
        className={`dock-btn ${buildActive ? 'dock-active' : ''}`}
        onClick={onToggleBuild}
      >
        <span className="dock-btn-icon">🪑</span>
        <span>{tr(lang, 'dock_build')}</span>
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
