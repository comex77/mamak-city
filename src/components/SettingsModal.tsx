import { Cloud, Copy, Home, RotateCcw, Save, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { BRANCHES, FESTIVALS, RADIO_STATIONS } from '../game/data';
import { exportSaveCode, getSavedCloudCode, uploadCloudSave } from '../game/storage';
import type { BranchId, FestivalId, GameState, LanguageId, RadioStationId } from '../game/types';

interface SettingsModalProps {
  state: GameState;
  onClose: () => void;
  onRenameShop: (name: string) => void;
  onSelectFestival: (festivalId: FestivalId) => void;
  onSelectBranch: (branchId: BranchId) => void;
  onSelectLanguage: (lang: LanguageId) => void;
  onSelectRadioStation: (station: RadioStationId) => void;
  onRestoreSave: (codeInput: string) => Promise<{ ok: boolean; msg: string }>;
  onManualSave: () => void;
  onOpenStartScreen: () => void;
  onPrestige: () => void;
  onResetGame: () => void;
}

export function SettingsModal({
  state,
  onClose,
  onRenameShop,
  onSelectFestival,
  onSelectBranch,
  onSelectLanguage,
  onSelectRadioStation,
  onRestoreSave,
  onManualSave,
  onOpenStartScreen,
  onPrestige,
  onResetGame,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(state.shopName);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmPrestige, setConfirmPrestige] = useState(false);
  const [cloudCode, setCloudCode] = useState<string | null>(() => getSavedCloudCode());
  const [restoreInput, setRestoreInput] = useState('');
  const [transferMsg, setTransferMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const copyTextSafe = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // fall through to textarea fallback for in-app browsers
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopyOfflineCode = async () => {
    const code = exportSaveCode(state);
    const copiedOk = await copyTextSafe(code);
    setTransferMsg(
      copiedOk
        ? '📋 Offline Save Code (MC6-...) copied! Send it to your other phone/laptop & paste to restore.'
        : `📋 Copy this code manually: ${code.slice(0, 28)}...`
    );
  };

  const handleCloudUpload = async () => {
    setBusy(true);
    setTransferMsg('☁️ Uploading to Cloudflare KV...');
    const res = await uploadCloudSave(state);
    setBusy(false);
    if (res.ok) {
      setCloudCode(res.code);
      const copiedOk = await copyTextSafe(res.code);
      setTransferMsg(
        copiedOk
          ? `☁️ Saved! Your 6-letter Cloud Code is ${res.code} (copied to clipboard!)`
          : `☁️ Saved! Write down your 6-letter Cloud Code: ${res.code}`
      );
    } else {
      setTransferMsg(res.error);
    }
  };

  const handleLoadCode = async () => {
    if (!restoreInput.trim()) return;
    setBusy(true);
    const res = await onRestoreSave(restoreInput);
    setBusy(false);
    setTransferMsg(res.msg);
    if (res.ok) setRestoreInput('');
  };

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

          <div className="item-card" id="settings-radio-card">
            <div className="item-name">📻 Radio Mamak 24 Jam</div>
            <div style={{ fontSize: 12, color: '#6c5343' }}>
              Switch your shop’s procedural music station — each station gives a live gameplay buff!
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 6 }}>
              {RADIO_STATIONS.map((st) => {
                const active = (state.radioStation ?? 'lofi') === st.id;
                return (
                  <button
                    key={st.id}
                    id={`btn-radio-${st.id}`}
                    className={`btn btn-sm ${active ? 'btn-warm' : 'btn-ghost'}`}
                    style={{
                      flexDirection: 'column',
                      alignItems: 'flex-start',
                      textAlign: 'left',
                      padding: '8px 10px',
                      gap: 2,
                    }}
                    onClick={() => onSelectRadioStation(st.id)}
                  >
                    <span style={{ fontWeight: 800 }}>
                      {st.emoji} {st.name} {active ? '🔊' : ''}
                    </span>
                    <span style={{ fontSize: 10.5, opacity: 0.85, fontWeight: 600 }}>{st.buffText}</span>
                  </button>
                );
              })}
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

          <div className="item-card" id="settings-transfer-card">
            <div className="item-name">📲 Transfer Save to Another Phone / Laptop</div>
            <div style={{ fontSize: 12, color: '#6c5343' }}>
              Copy your <strong>Offline Save Code (MC6-...)</strong> or save a short{' '}
              <strong>6-letter Cloud Code</strong> {cloudCode ? `(Yours: ${cloudCode})` : ''}.
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                id="btn-copy-save-code"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={busy}
                onClick={handleCopyOfflineCode}
              >
                <Copy size={13} /> Copy Save Code
              </button>
              <button
                id="btn-cloud-save"
                className="btn btn-warm btn-sm"
                style={{ flex: 1 }}
                disabled={busy}
                onClick={handleCloudUpload}
              >
                <Cloud size={13} /> {cloudCode ? `Sync ${cloudCode}` : '6-Letter Cloud Code'}
              </button>
            </div>
            <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
              <input
                id="input-restore-code"
                type="text"
                value={restoreInput}
                onChange={(e) => setRestoreInput(e.target.value)}
                placeholder="Paste MAMAK-XXXXXX or MC6-... code"
                style={{
                  flex: 1,
                  padding: '7px 10px',
                  borderRadius: 9,
                  border: '2px solid #ccb596',
                  fontSize: 12,
                  fontWeight: 700,
                  fontFamily: 'inherit',
                }}
              />
              <button
                id="btn-restore-code"
                className="btn btn-ghost btn-sm"
                disabled={busy || !restoreInput.trim()}
                onClick={handleLoadCode}
              >
                <Upload size={13} /> Load
              </button>
            </div>
            {transferMsg && (
              <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1f6f5f', marginTop: 2 }}>
                {transferMsg}
              </div>
            )}
          </div>

          {/* Empayar Mamak Franchise Prestige Mode */}
          <div
            className="item-card"
            id="settings-prestige-card"
            style={{
              background: 'linear-gradient(135deg, #fffbeb 0%, #fef08a 100%)',
              borderColor: '#d97706',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <div className="item-name">
                👑 Buka Empayar Mamak ({state.prestigeLevel ?? 0}★ / 5★ Prestige)
              </div>
              {(state.prestigeLevel ?? 0) > 0 && (
                <span className="mini-chip good">
                  +{(state.prestigeLevel ?? 0) * 25}% RM · +{(state.prestigeLevel ?? 0) * 15}% Speed
                </span>
              )}
            </div>
            <div style={{ fontSize: 12, color: '#78350f' }}>
              At <strong>Lv.12+</strong>, Franchise into a higher Star Empire! Keeps all Dishes, Branches, Mascots &amp; Rider Fleet, grants permanent <strong>+25% RM &amp; +15% Speed</strong>, a <strong>Golden Signboard</strong>, and a free <strong>👑 VIP Sultan Booth</strong>!
            </div>
            {(state.prestigeLevel ?? 0) >= 5 ? (
              <span className="mini-chip good">👑 MAX 5★ EMPAYAR MAMAK LEGEND!</span>
            ) : !confirmPrestige ? (
              <button
                id="btn-prestige-shop"
                className="btn btn-warm btn-sm"
                disabled={state.level < 12}
                onClick={() => setConfirmPrestige(true)}
              >
                {state.level < 12
                  ? `🔒 Requires Shop Lv.12 (Current: Lv.${state.level})`
                  : `👑 Buka Empayar ${(state.prestigeLevel ?? 0) + 1}★!`}
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  id="btn-confirm-prestige"
                  className="btn btn-warm btn-sm"
                  style={{ flex: 1 }}
                  onClick={() => {
                    setConfirmPrestige(false);
                    onPrestige();
                    onClose();
                  }}
                >
                  ✅ Confirm Franchise (Reset Lv→1, Keep Unlocks!)
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setConfirmPrestige(false)}>
                  Cancel
                </button>
              </div>
            )}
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
