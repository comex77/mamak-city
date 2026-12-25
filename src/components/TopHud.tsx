import { FastForward, Settings, Sparkles, Star, Volume2, VolumeX } from 'lucide-react';
import type { GameState } from '../game/types';

interface TopHudProps {
  state: GameState;
  onActivateFever: () => void;
  onToggleMute: () => void;
  onToggleSpeed: () => void;
  onOpenSettings: () => void;
}

export function TopHud({
  state,
  onActivateFever,
  onToggleMute,
  onToggleSpeed,
  onOpenSettings,
}: TopHudProps) {
  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, state.xpToNext)) * 100));
  const feverReady = state.feverMeter >= 100 && state.feverTimer <= 0;
  const feverActive = state.feverTimer > 0;

  return (
    <>
      <header className="top-hud">
        <div className="hud-group">
          <div className="hud-brand" id="hud-brand">
            <div className="hud-level-badge" title={`XP: ${state.xp} / ${state.xpToNext}`}>
              <small>LV</small>
              <strong>{state.level}</strong>
            </div>
            <div className="hud-shop-meta">
              <h1 className="hud-shop-title">{state.shopName}</h1>
              <div className="xp-track" title={`XP: ${state.xp} / ${state.xpToNext}`}>
                <div className="xp-fill" style={{ width: `${xpPct}%` }} />
              </div>
            </div>
          </div>

          <div className="hud-pill rm-pill" id="hud-rm">
            <span>💰 RM {state.rm.toLocaleString()}</span>
          </div>

          <div className="hud-pill" id="hud-popularity" title="Shop Popularity Rating (max 50★)">
            <Star size={16} fill="#f0b429" color="#b0760c" />
            <span>{state.popularity.toFixed(1)}</span>
            <span className="sub-val hide-sm">/ 50</span>
          </div>

          <div
            className="hud-pill"
            id="hud-cleanliness"
            title="Hygiene & Cleanliness — tap dirty tables/toilets or hire a Cleaner!"
          >
            <Sparkles size={15} color={state.cleanliness >= 70 ? '#1f6f5f' : '#c23b2b'} />
            <span>{Math.round(state.cleanliness)}%</span>
          </div>
        </div>

        <div className="hud-group">
          <button
            id="btn-fever"
            className={`fever-btn ${feverReady ? 'ready' : ''} ${feverActive ? 'active' : ''}`}
            onClick={onActivateFever}
            title="Serve customers to fill Teh Tarik Fever for 2× RM & Turbo Speed!"
          >
            <span>🧋</span>
            {feverActive ? (
              <span>FEVER! {Math.ceil(state.feverTimer)}s</span>
            ) : feverReady ? (
              <span>TAP FEVER! 🔥</span>
            ) : (
              <>
                <span className="hide-sm">Fever</span>
                <div className="fever-bar-mini">
                  <div className="fever-bar-fill" style={{ width: `${state.feverMeter}%` }} />
                </div>
              </>
            )}
          </button>

          <button
            id="btn-speed"
            className={`icon-btn ${state.gameSpeed === 2 ? 'active-toggle' : ''}`}
            onClick={onToggleSpeed}
            title="Toggle Simulation Speed (1× / 2×)"
          >
            <FastForward size={16} />
            <span>{state.gameSpeed}×</span>
          </button>

          <button
            id="btn-mute"
            className="icon-btn"
            onClick={onToggleMute}
            title={state.muted ? 'Unmute Sound' : 'Mute Sound'}
          >
            {state.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>

          <button
            id="btn-settings"
            className="icon-btn"
            onClick={onOpenSettings}
            title="Shop Settings & Save"
          >
            <Settings size={17} />
          </button>
        </div>
      </header>

      {state.activeEvent && (
        <div
          className="event-banner"
          id="active-event-banner"
          style={{ borderColor: state.activeEvent.accentColor }}
        >
          <span className="event-banner-emoji">{state.activeEvent.emoji}</span>
          <div className="event-banner-text">
            <strong>{state.activeEvent.title}</strong>
            <span>{state.activeEvent.subtitle}</span>
          </div>
          <span className="event-timer">{Math.ceil(state.activeEvent.remaining)}s</span>
        </div>
      )}
    </>
  );
}
