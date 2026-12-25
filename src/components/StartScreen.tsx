import { Play, Sparkles, Star } from 'lucide-react';
import { useState } from 'react';
import type { GameState, StarterPresetId } from '../game/types';

interface StartScreenProps {
  hasSave: boolean;
  savedState: GameState;
  onContinue: () => void;
  onStartNew: (shopName: string, preset: StarterPresetId) => void;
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
  onContinue,
  onStartNew,
}: StartScreenProps) {
  const [showNewSetup, setShowNewSetup] = useState(!hasSave);
  const [shopName, setShopName] = useState('Restoran Mamak City');
  const [selectedPreset, setSelectedPreset] = useState<StarterPresetId>('classic_kopitiam');

  return (
    <section className="start-overlay" id="start-screen" aria-label="Mamak City Startup Page">
      <div className="start-card">
        {/* Authentic Malaysian Mamak Signboard Hero */}
        <div className="start-signboard">
          <div className="start-signboard-inner">
            <span className="start-sign-kicker">★ SELAMAT DATANG KE ★</span>
            <h1 className="start-sign-title">MAMAK CITY</h1>
            <p className="start-sign-sub">
              Malaysian Kopitiam &amp; Mamak Restaurant Sim · 24 JAM
            </p>
          </div>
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
