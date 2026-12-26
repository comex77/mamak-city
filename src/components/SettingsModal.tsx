import { Home, RotateCcw, Save, X } from 'lucide-react';
import { useState } from 'react';
import { BRANCHES, FESTIVALS } from '../game/data';
import type { BranchId, FestivalId, GameState, LanguageId } from '../game/types';

interface SettingsModalProps {
  state: GameState;
  onClose: () => void;
  onRenameShop: (name: string) => void;
  onSelectFestival: (festivalId: FestivalId) => void;
  onSelectBranch: (branchId: BranchId) => void;
  onSelectLanguage: (lang: LanguageId) => void;
  onManualSave: () => void;
  onOpenStartScreen: () => void;
  onResetGame: () => void;
}

export function SettingsModal({
  state,
  onClose,
  onRenameShop,
  onSelectFestival,
  onSelectBranch,
  onSelectLanguage,
  onManualSave,
  onOpenStartScreen,
  onResetGame,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(state.shopName);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-settings" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>⚙️ Settings, Branches &amp; Festivals</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close settings">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          <div className="item-card">
            <div className="item-name">🗣️ Language / Bahasa</div>
            <div style={{ display: 'flex', gap: 6 }}>
              {(
                [
                  { id: 'en', label: '🇬🇧 English' },
                  { id: 'ms', label: '🇲🇾 Bahasa Melayu' },
                  { id: 'manglish', label: '🔥 Manglish Lah!' },
                ] as Array<{ id: LanguageId; label: string }>
              ).map((l) => (
                <button
                  key={l.id}
                  id={`btn-lang-${l.id}`}
                  className={`btn btn-sm ${(state.language ?? 'en') === l.id ? 'btn-warm' : 'btn-ghost'}`}
                  style={{ flex: 1 }}
                  onClick={() => onSelectLanguage(l.id)}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="item-card">
            <div className="item-name">🗺️ Regional Malaysian Branches</div>
            <div style={{ fontSize: 12, color: '#6c5343' }}>
              Unlock regional branches to earn state bonuses &amp; automatically unlock their signature dishes!
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: 6 }}>
              {BRANCHES.map((b) => {
                const owned = (state.unlockedBranches ?? ['kl']).includes(b.id);
                const active = (state.activeBranch ?? 'kl') === b.id;
                const canBuy = !owned && state.level >= b.unlockLevel && state.rm >= b.cost;
                return (
                  <button
                    key={b.id}
                    id={`btn-branch-${b.id}`}
                    className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      padding: '8px 10px',
                      gap: 2,
                      borderColor: active ? b.accent : undefined,
                      opacity: owned || canBuy ? 1 : 0.65,
                    }}
                    disabled={!owned && !canBuy}
                    onClick={() => onSelectBranch(b.id)}
                  >
                    <span style={{ fontWeight: 800 }}>
                      {b.emoji} {b.name} {active ? '✅' : owned ? '' : state.level < b.unlockLevel ? `(Lv.${b.unlockLevel})` : `(RM ${b.cost})`}
                    </span>
                    <span style={{ fontSize: 10.5, opacity: 0.85, fontWeight: 600 }}>{b.bonusText}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="item-card">
            <div className="item-name">🏮 Malaysian Festival Mode</div>
            <div style={{ fontSize: 12, color: '#6c5343' }}>
              Switch seasonal decorations &amp; special Malaysian bonuses anytime!
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 6 }}>
              {FESTIVALS.map((f) => {
                const active = (state.activeFestival ?? 'none') === f.id;
                return (
                  <button
                    key={f.id}
                    id={`btn-festival-${f.id}`}
                    className={`btn btn-sm ${active ? 'btn-warm' : 'btn-ghost'}`}
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      padding: '8px 10px',
                      gap: 2,
                      borderColor: active ? f.accent : undefined,
                    }}
                    onClick={() => onSelectFestival(f.id)}
                  >
                    <span style={{ fontWeight: 800 }}>
                      {f.emoji} {f.name}
                    </span>
                    <span style={{ fontSize: 10.5, opacity: 0.85, fontWeight: 600 }}>{f.bonusText}</span>
                  </button>
                );
              })}
            </div>
          </div>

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
