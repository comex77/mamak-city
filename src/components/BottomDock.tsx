import { QUESTS } from '../game/data';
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
  const claimableQuests = QUESTS.filter(
    (q) => !state.claimedQuests.includes(q.id) && state.stats[q.metric] >= q.target
  ).length;

  const tiredStaffCount = state.staff.filter((s) => s.stamina < 30).length;

  return (
    <nav className="bottom-dock" aria-label="Main game actions">
      <button
        id="dock-menu"
        className={`dock-btn ${activeModal === 'menu' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('menu')}
      >
        <span className="dock-btn-icon">🍛</span>
        <span>Menu</span>
      </button>

      <button
        id="dock-staff"
        className={`dock-btn ${activeModal === 'staff' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('staff')}
      >
        <span className="dock-btn-icon">👨‍🍳</span>
        <span>Staff ({state.staff.length})</span>
        {tiredStaffCount > 0 && <span className="dock-badge">{tiredStaffCount}</span>}
      </button>

      <button
        id="dock-build"
        className={`dock-btn ${buildActive ? 'dock-active' : ''}`}
        onClick={onToggleBuild}
      >
        <span className="dock-btn-icon">🪑</span>
        <span>Build</span>
      </button>

      <button
        id="dock-pasar"
        className={`dock-btn ${activeModal === 'pasar' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('pasar')}
      >
        <span className="dock-btn-icon">🥥</span>
        <span>Pasar</span>
      </button>

      <button
        id="dock-quests"
        className={`dock-btn ${activeModal === 'quests' ? 'dock-active' : ''}`}
        onClick={() => onOpenModal('quests')}
      >
        <span className="dock-btn-icon">🏆</span>
        <span>Misi Boss</span>
        {claimableQuests > 0 && <span className="dock-badge">{claimableQuests}</span>}
      </button>
    </nav>
  );
}
