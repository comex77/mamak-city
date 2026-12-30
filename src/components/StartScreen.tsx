import { Play, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import type { GameState, StarterPresetId } from '../game/types';

interface StartScreenProps {
  hasSave: boolean;
  savedState: GameState;
  onlineCount?: number | null;
  onContinue: () => void;
  onStartNew: (shopName: string, preset: StarterPresetId) => void;
  onRestoreSave: (codeInput: string) => Promise<{ ok: boolean; msg: string }>;
}

const NAME_SUGGESTIONS = [
  'Restoran Mamak City',
  'Mamak Maju 24 Jam',
  'Kopitiam Harmoni',
  'Warung Padu Boss',
];

const PRESETS: Array<{
  id: StarterPresetId;
  emoji: string;
  title: string;
  badge: string;
  subtitle: string;
  perks: string[];
}> = [
  {
    id: 'classic_kopitiam',
    emoji: '☕',
    title: 'Classic Kopitiam',
    badge: 'Balanced',
    subtitle: 'Traditional Restaurant City progression from a cozy heritage corner lot.',
    perks: ['💰 RM 180', '🧱 Jade & Cream Tiles', '👨‍🍳 Ali + Kak Siti'],
  },
  {
    id: 'mamak_24jam',
    emoji: '⚽',
    title: '24-Jam Mamak',
    badge: 'Lively Rush',
    subtitle: 'Supper & football vibes! Starts ready for late-night crowds & faster events.',
    perks: ['📺 Big Bola TV', '🏮 Neon 24 JAM Sign', '🔥 45% Fever Ready'],
  },
  {
    id: 'boss_mode',
    emoji: '👑',
    title: 'Tauke Besar',
    badge: 'Decor & Build',
    subtitle: 'Generous starter capital & full crew so you can decorate and expand right away.',
    perks: ['💰 RM 500', '🐱 Lucky Cat Counter', '🧹 3 Staff Hired'],
  },
];

export function StartScreen({
  hasSave,
  savedState,
  onlineCount,
  onContinue,
  onStartNew,
  onRestoreSave,
}: StartScreenProps) {
  const [showNewSetup, setShowNewSetup] = useState(!hasSave);
  const [showRestore, setShowRestore] = useState(false);
  const [restoreCode, setRestoreCode] = useState('');
  const [restoreMsg, setRestoreMsg] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [shopName, setShopName] = useState('Restoran Mamak City');
  const [selectedPreset, setSelectedPreset] = useState<StarterPresetId>('classic_kopitiam');

  const displayBannerName = (showNewSetup ? shopName : savedState.shopName).trim() || 'Restoran Mamak City';

  return (
    <section className="start-overlay" id="start-screen" aria-label="Mamak City Startup Page">
      <div className="start-card">
        {/* Realistic Malaysian Mamak Shoplot Lightbox Banner */}
        <div className="mamak-lightbox-housing">
          <div className="mamak-lightbox" id="mamak-real-banner">
            <span className="lightbox-screw screw-tl" aria-hidden="true" />
            <span className="lightbox-screw screw-tr" aria-hidden="true" />
            <span className="lightbox-screw screw-bl" aria-hidden="true" />
            <span className="lightbox-screw screw-br" aria-hidden="true" />

            <div className="lightbox-top-bar">
              <div className="lightbox-halal-group">
                <span className="lightbox-halal-seal">☪ HALAL</span>
                <span className="lightbox-meta-tag">NO. 1, JALAN MAKAN · KL</span>
              </div>
              <div className="lightbox-right-group">
                {typeof onlineCount === 'number' && onlineCount > 0 && (
                  <span
                    id="online-players-badge"
                    className="lightbox-astro-tag"
                    style={{
                      background: 'rgba(22, 163, 74, 0.28)',
                      borderColor: '#4ade80',
                      color: '#dcfce7',
                    }}
                    title="Live bosses currently playing Mamak City"
                  >
                    🟢 {onlineCount} {onlineCount === 1 ? 'BOSS' : 'BOSSES'} ONLINE
                  </span>
                )}
                <span className="lightbox-astro-tag">📺 LIVE BOLA · FREE WIFI</span>
                <span className="lightbox-24h-badge">BUKA 24 JAM</span>
              </div>
            </div>

            <div className="lightbox-main-face">
              <span className="lightbox-prefix">RESTORAN NASI KANDAR &amp; KOPITIAM</span>
              <div className="lightbox-title-row">
                <h1 className="lightbox-shop-title">{displayBannerName.toUpperCase()}</h1>
                <span className="lightbox-sdn-bhd">(M) SDN. BHD.</span>
              </div>
            </div>

            <div className="lightbox-menu-strip">
              <span>NASI KANDAR</span>
              <i>•</i>
              <span>ROTI CANAI</span>
              <i>•</i>
              <span>TEH TARIK KAW</span>
              <i>•</i>
              <span>MAGGI GORENG</span>
              <i>•</i>
              <span>SATAY</span>
              <i>•</i>
              <span>CENDOL</span>
            </div>
          </div>
          <div className="mamak-awning-trim" aria-hidden="true" />
        </div>

        <div className="start-body">
          {/* Returning Boss Quick Resume */}
          {hasSave && (
            <div className="continue-box" id="continue-save-box">
              <div className="continue-meta">
                <div className="continue-label">Welcome back, Boss!</div>
                <div className="continue-name">{savedState.shopName}</div>
                <div className="stat-row" style={{ marginTop: 4 }}>
                  <span className="mini-chip">⭐ Lv.{savedState.level}</span>
                  <span className="mini-chip">💰 RM {savedState.rm.toLocaleString()}</span>
                  <span className="mini-chip good">
                    <Star size={12} fill="#165c4e" /> {savedState.popularity.toFixed(1)}★
                  </span>
                </div>
              </div>
              <div className="continue-actions">
                <button
                  id="btn-continue-game"
                  className="btn btn-warm start-cta-btn"
                  onClick={onContinue}
                >
                  <Play size={17} fill="currentColor" /> Continue Shop
                </button>
                <button
                  id="btn-toggle-new-setup"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowNewSetup((v) => !v)}
                >
                  {showNewSetup ? 'Hide New Shop Options' : '✨ Start a New Mamak'}
                </button>
              </div>
            </div>
          )}

          {/* New Shop Customizer */}
          {showNewSetup && (
            <div className="start-setup" id="new-shop-setup">
              {/* Step 1: Shop Name */}
              <div className="setup-block">
                <label htmlFor="start-shop-name" className="setup-label">
                  1. Name Your Signboard (Papan Tanda)
                </label>
                <input
                  id="start-shop-name"
                  className="start-name-input"
                  type="text"
                  maxLength={24}
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Restoran Mamak City"
                />
                <div className="name-chip-row">
                  {NAME_SUGGESTIONS.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className={`name-chip ${shopName === name ? 'active' : ''}`}
                      onClick={() => setShopName(name)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Pick How to Start */}
              <div className="setup-block">
                <div className="setup-label">2. Choose How You Want to Start</div>
                <div className="preset-grid">
                  {PRESETS.map((preset) => {
                    const active = selectedPreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        id={`preset-${preset.id}`}
                        className={`preset-card ${active ? 'selected' : ''}`}
                        onClick={() => setSelectedPreset(preset.id)}
                      >
                        <div className="preset-head">
                          <span className="preset-emoji">{preset.emoji}</span>
                          <span className="preset-badge">{preset.badge}</span>
                        </div>
                        <div className="preset-title">{preset.title}</div>
                        <div className="preset-desc">{preset.subtitle}</div>
                        <div className="preset-perks">
                          {preset.perks.map((perk) => (
                            <span key={perk} className="preset-perk-pill">
                              {perk}
                            </span>
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                id="btn-start-new-game"
                className="btn btn-primary start-launch-btn"
                onClick={() => onStartNew(shopName, selectedPreset)}
              >
                <Sparkles size={18} />
                {hasSave
                  ? 'Buka Kedai Baru! (Replace Save & Start)'
                  : 'Buka Kedai! (Open For Business)'}
              </button>
            </div>
          )}

          {/* Cross-Device Save Code Restore */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button
              id="btn-toggle-restore"
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ alignSelf: 'center' }}
              onClick={() => setShowRestore((v) => !v)}
            >
              {showRestore ? 'Hide Restore Code' : '📲 Load Save Code from Another Device'}
            </button>
            {showRestore && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                  padding: '10px 12px',
                  borderRadius: 12,
                  background: '#fef9ee',
                  border: '2px solid #e5d2b3',
                }}
              >
                <div style={{ display: 'flex', gap: 6 }}>
                  <input
                    id="input-start-restore"
                    type="text"
                    value={restoreCode}
                    onChange={(e) => setRestoreCode(e.target.value)}
                    placeholder="Paste MAMAK-XXXXXX or MC6-... save code"
                    style={{
                      flex: 1,
                      padding: '8px 10px',
                      borderRadius: 9,
                      border: '2px solid #ccb596',
                      fontSize: 12.5,
                      fontWeight: 700,
                      fontFamily: 'inherit',
                    }}
                  />
                  <button
                    id="btn-start-restore-submit"
                    type="button"
                    className="btn btn-warm btn-sm"
                    disabled={restoring || !restoreCode.trim()}
                    onClick={async () => {
                      setRestoring(true);
                      const res = await onRestoreSave(restoreCode);
                      setRestoring(false);
                      setRestoreMsg(res.msg);
                    }}
                  >
                    {restoring ? 'Loading...' : 'Restore'}
                  </button>
                </div>
                {restoreMsg && (
                  <div style={{ fontSize: 12, fontWeight: 700, color: '#9e5a10' }}>{restoreMsg}</div>
                )}
              </div>
            )}
          </div>

          {/* Compact How-to-Play Strip */}
          <div className="start-tips-strip">
            <div className="start-tip-item">
              <span>🔥</span>
              <div>
                <strong>Tap Woks</strong>
                <small>Wok Hei speed boost</small>
              </div>
            </div>
            <div className="start-tip-item">
              <span>✨</span>
              <div>
                <strong>Tap Mess &amp; Crates</strong>
                <small>Clean &amp; grab ingredients</small>
              </div>
            </div>
            <div className="start-tip-item">
              <span>🧋</span>
              <div>
                <strong>Teh Tarik Fever</strong>
                <small>2× RM &amp; Turbo crew</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
