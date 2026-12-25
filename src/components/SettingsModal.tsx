import { Home, RotateCcw, Save, X } from 'lucide-react';
import { useState } from 'react';
import type { GameState } from '../game/types';

interface SettingsModalProps {
  state: GameState;
  onClose: () => void;
  onRenameShop: (name: string) => void;
  onManualSave: () => void;
  onOpenStartScreen: () => void;
  onResetGame: () => void;
}

export function SettingsModal({
  state,
  onClose,
  onRenameShop,
  onManualSave,
  onOpenStartScreen,
  onResetGame,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(state.shopName);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>⚙️ Shop Settings &amp; Save</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="item-card">
            <label htmlFor="shop-name-input" className="item-name">
              Signboard Name (Papan Tanda)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="shop-name-input"
                type="text"
                maxLength={24}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: 10,
                  border: '2px solid #ccb596',
                  fontWeight: 700,
                  fontFamily: 'inherit',
                }}
              />
              <button
                className="btn btn-primary btn-sm"
                onClick={() => onRenameShop(nameInput.trim() || 'Restoran Mamak City')}
              >
                Update
              </button>
            </div>
          </div>

          <div className="item-card">
            <div className="item-name">Shop Career Stats</div>
            <div className="stat-row">
              <span className="mini-chip">🍽️ Served: {state.stats.dishes_served}</span>
              <span className="mini-chip">🔥 Wok Boosts: {state.stats.wok_boosts}</span>
              <span className="mini-chip">✨ Boss Cleans: {state.stats.manual_cleans}</span>
              <span className="mini-chip">💰 Lifetime RM: {state.stats.rm_earned.toLocaleString()}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={onManualSave}>
              <Save size={15} /> Save Now
            </button>
            <button className="btn btn-ghost" onClick={onOpenStartScreen}>
              <Home size={15} /> Start Page
            </button>
            {!confirmReset ? (
              <button className="btn btn-ghost" onClick={() => setConfirmReset(true)}>
                <RotateCcw size={15} /> Reset
              </button>
            ) : (
              <button className="btn btn-danger" onClick={onResetGame}>
                Confirm Full Reset?
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
