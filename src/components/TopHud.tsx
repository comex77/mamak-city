import {
  Camera,
  Coffee,
  Eye,
  EyeOff,
  FastForward,
  Music,
  Pause,
  Play,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BRANCH_MAP, FESTIVAL_MAP, RADIO_STATIONS } from '../game/data';
import { tr } from '../game/i18n';
import { getDayPhaseInfo, getLocalDateKey } from '../game/simulation';
import type { GameState } from '../game/types';

interface TopHudProps {
  state: GameState;
  isPaused: boolean;
  isRenovating: boolean;
  cleanView: boolean;
  onToggleCleanView: () => void;
  onTogglePause: () => void;
  onActivateFever: () => void;
  onFixBlackout: () => void;
  onResolveDoublePark: () => void;
  onTriggerGoalCheer: () => void;
  onOpenRotiShow: () => void;
  onOpenKuahOrder: () => void;
  onServePasarMalam: () => void;
  onCheerWatchParty: () => void;
  onOpenPhoto: () => void;
  onOpenRoda: () => void;
  onToggleFloor: () => void;
  onToggleAmbience: () => void;
  onToggleMusic: () => void;
  onToggleMute: () => void;
  onToggleSpeed: () => void;
  onOpenSettings: () => void;
  children?: ReactNode;
}

export function TopHud({
  state,
  isPaused,
  isRenovating,
  cleanView,
  onToggleCleanView,
  onTogglePause,
  onActivateFever,
  onFixBlackout,
  onResolveDoublePark,
  onTriggerGoalCheer,
  onOpenRotiShow,
  onOpenKuahOrder,
  onServePasarMalam,
  onCheerWatchParty,
  onOpenPhoto,
  onOpenRoda,
  onToggleFloor,
  onToggleAmbience,
  onToggleMusic,
  onToggleMute,
  onToggleSpeed,
  onOpenSettings,
  children,
}: TopHudProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const [buffsOpen, setBuffsOpen] = useState(false);

  // Smooth rolling RM counter + delta pop animation
  const [displayRm, setDisplayRm] = useState(state.rm);
  const [rmBump, setRmBump] = useState(false);
  const [rmDelta, setRmDelta] = useState<{ id: number; amount: number } | null>(null);
  const prevRmRef = useRef(state.rm);
  const displayRmRef = useRef(state.rm);

  useEffect(() => {
    const prev = prevRmRef.current;
    const target = state.rm;
    prevRmRef.current = target;
    if (target === prev) return;

    if (target > prev) {
      setRmBump(true);
      setRmDelta({ id: Date.now(), amount: target - prev });
      const bumpTimer = window.setTimeout(() => setRmBump(false), 340);
      const deltaTimer = window.setTimeout(() => setRmDelta(null), 920);
      const startVal = displayRmRef.current;
      const startAt = performance.now();
      let rafId = 0;
      const tick = (now: number) => {
        const p = Math.min(1, (now - startAt) / 280);
        const eased = 1 - Math.pow(1 - p, 3);
        const val = Math.round(startVal + (target - startVal) * eased);
        displayRmRef.current = val;
        setDisplayRm(val);
        if (p < 1) rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => {
        window.clearTimeout(bumpTimer);
        window.clearTimeout(deltaTimer);
        cancelAnimationFrame(rafId);
      };
    } else {
      displayRmRef.current = target;
      setDisplayRm(target);
    }
  }, [state.rm]);

  const buskerPlaying = Boolean(state.busker && state.busker.musicTimer > 0);
  const radioInfo = RADIO_STATIONS.find((r) => r.id === (state.radioStation ?? 'lofi'));

  // Compact Active Buffs aggregator (declutters Top HUD when multiple buffs stack)
  const activeBuffs: Array<{
    id: string;
    shortLabel: string;
    label: string;
    timer?: string;
    accent?: string;
  }> = [];

  if ((state.viralQueueTimer ?? 0) > 0) {
    activeBuffs.push({
      id: 'viral_threads',
      shortLabel: '🔥 VIRAL',
      label: '🔥 Viral Kat Threads (2× Crowd, 1.5× Tips)',
      timer: `${Math.ceil(state.viralQueueTimer)}s`,
      accent: '#db2777',
    });
  }
  if (state.weather && state.weather !== 'clear') {
    activeBuffs.push({
      id: 'weather',
      shortLabel: state.weather === 'panas_terik' ? '☀️ Panas' : '⛈️ Ribut',
      label:
        state.weather === 'panas_terik'
          ? '☀️ Panas Terik (2× Cold Drinks/Desserts)'
          : '⛈️ Ribut Petir (+35% Hot Dishes)',
      accent: state.weather === 'panas_terik' ? '#f59e0b' : '#0284c7',
    });
  }
  if ((state.karmaAuraTimer ?? 0) > 0) {
    activeBuffs.push({
      id: 'karma',
      shortLabel: '🙏 +15%',
      label: '🙏 Abang Tisu Karma Aura (+15% RM)',
      timer: `${Math.ceil(state.karmaAuraTimer)}s`,
    });
  }
  if ((state.karipapStock ?? 0) > 0) {
    activeBuffs.push({
      id: 'karipap',
      shortLabel: `🥟 ×${state.karipapStock}`,
      label: `🥟 Mak Cik Karipap (+RM 9/sale)`,
      timer: `×${state.karipapStock}`,
    });
  }
  if (state.oyenAuraTimer > 0) {
    activeBuffs.push({
      id: 'oyen',
      shortLabel: '🐈 +20%',
      label: '🐈 Kucing Oyen Purr Aura (+20% Tips)',
      timer: `${Math.ceil(state.oyenAuraTimer)}s`,
    });
  }
  if (buskerPlaying && state.busker) {
    activeBuffs.push({
      id: 'busker',
      shortLabel: '🎸 Chill',
      label: '🎸 Acoustic Busker (-50% Wait Drain)',
      timer: `${Math.ceil(state.busker.musicTimer)}s`,
    });
  }
  if (radioInfo && state.musicOn && !state.muted) {
    activeBuffs.push({
      id: 'radio',
      shortLabel: `${radioInfo.emoji} Radio`,
      label: `📻 ${radioInfo.name} (${radioInfo.buffText})`,
    });
  }

  const activeBuffCount = activeBuffs.length;
  useEffect(() => {
    if (activeBuffCount < 2 || cleanView) {
      setBuffsOpen(false);
    }
  }, [activeBuffCount, cleanView]);

  if (cleanView) {
    return (
      <div className="clean-view-bar">
        <button
          id="btn-exit-clean-view"
          className="icon-btn clean-view-exit"
          onClick={onToggleCleanView}
          title="Show HUD"
        >
          <Eye size={16} />
          <span>Show HUD</span>
        </button>
      </div>
    );
  }

  const xpPct = Math.min(100, Math.round((state.xp / Math.max(1, state.xpToNext)) * 100));
  const feverReady = state.feverMeter >= 100 && state.feverTimer <= 0;
  const feverActive = state.feverTimer > 0;
  const day = getDayPhaseInfo(state.timeOfDay);
  const inspWarning = state.inspector?.phase === 'warning';
  const festival =
    state.activeFestival && state.activeFestival !== 'none'
      ? FESTIVAL_MAP[state.activeFestival]
      : null;
  const branch =
    state.activeBranch && state.activeBranch !== 'kl' ? BRANCH_MAP[state.activeBranch] : null;
  const today = getLocalDateKey();
  const spinAvailable = state.lastSpinDate !== today;
  const lang = state.language;

  return (
    <div className="top-hud-stack">
      <header className="top-hud">
        <div className="hud-group hud-stats">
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

          <div className={`hud-pill rm-pill ${rmBump ? 'rm-bump' : ''}`} id="hud-rm">
            <span>💰 RM {displayRm.toLocaleString()}</span>
            {rmDelta && (
              <span key={rmDelta.id} className="rm-delta-pop">
                +RM {rmDelta.amount}
              </span>
            )}
          </div>

          {(state.prestigeLevel ?? 0) > 0 && (
            <div
              className="hud-pill"
              id="hud-prestige"
              style={{
                background: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 100%)',
                borderColor: '#b45309',
                color: '#451a03',
              }}
              title={`Empayar Mamak ${state.prestigeLevel}★: +${state.prestigeLevel * 25}% RM & +${state.prestigeLevel * 15}% Speed!`}
            >
              <span>👑 {state.prestigeLevel}★</span>
            </div>
          )}

          <div className="hud-pill" id="hud-popularity" title="Shop Popularity Rating (max 50★)">
            <Star size={15} fill="#f0b429" color="#b0760c" />
            <span>{state.popularity.toFixed(1)}</span>
            <span className="sub-val hide-sm">/ 50</span>
          </div>

          <div
            className="hud-pill"
            id="hud-cleanliness"
            title="Hygiene & Cleanliness — tap dirty tables/toilets or hire a Cleaner!"
          >
            <Sparkles size={14} color={state.cleanliness >= 70 ? '#1f6f5f' : '#c23b2b'} />
            <span>{Math.round(state.cleanliness)}%</span>
            {state.hygieneGrade !== 'none' && (
              <span className={`grade-badge grade-${state.hygieneGrade}`}>
                GRED {state.hygieneGrade}
              </span>
            )}
          </div>

          <div
            className={`hud-pill time-pill ${day.isNight ? 'night-pill' : ''}`}
            id="hud-time"
            title={`${day.label}: ${day.bonusText}`}
          >
            <span>{day.emoji}</span>
            <span>{day.label}</span>
          </div>

          {branch && (
            <button
              id="hud-branch-pill"
              className="hud-pill"
              onClick={onOpenSettings}
              style={{ cursor: 'pointer', borderColor: branch.accent }}
              title={`${branch.name}: ${branch.bonusText}`}
            >
              <span>{branch.emoji}</span>
              <span className="hide-sm">{branch.name.split(' ')[0]}</span>
            </button>
          )}

          {festival && (
            <button
              id="hud-festival-pill"
              className="hud-pill"
              onClick={onOpenSettings}
              style={{
                cursor: 'pointer',
                background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%)',
                borderColor: festival.accent,
              }}
              title={`${festival.name}: ${festival.bonusText} (Click to switch)`}
            >
              <span>{festival.emoji}</span>
              <span className="hide-sm">{festival.name}</span>
            </button>
          )}

          {activeBuffs.length === 1 && (
            <div
              className="hud-pill buffs-chip-btn"
              id="hud-single-buff"
              title={activeBuffs[0].label}
            >
              <span>{activeBuffs[0].shortLabel}</span>
              {activeBuffs[0].timer && <span className="sub-val">{activeBuffs[0].timer}</span>}
            </div>
          )}

          {activeBuffs.length >= 2 && (
            <div className="buffs-chip-wrap">
              <button
                id="btn-active-buffs"
                className="hud-pill buffs-chip-btn"
                onClick={() => setBuffsOpen((v) => !v)}
                title="View all active Mamak shop buffs"
              >
                <span>✨ {activeBuffs.length} Buffs</span>
                <span style={{ opacity: 0.75 }}>{buffsOpen ? '▴' : '▾'}</span>
              </button>
              {buffsOpen && (
                <div className="buffs-popover" id="buffs-popover">
                  <div className="buffs-popover-title">⚡ Active Shop Buffs</div>
                  {activeBuffs.map((b) => (
                    <div key={b.id} className="buff-row">
                      <span>{b.label}</span>
                      {b.timer && <span className="buff-row-timer">{b.timer}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="hud-group hud-controls">
          <button
            id="btn-fever"
            className={`fever-btn ${feverReady ? 'ready' : ''} ${feverActive ? 'active' : ''}`}
            onClick={onActivateFever}
            title="Serve customers to fill Teh Tarik Fever, then pull for up to 3× RM!"
          >
            <span>🧋</span>
            {feverActive ? (
              <span>
                {state.feverMultiplier}× {Math.ceil(state.feverTimer)}s
              </span>
            ) : feverReady ? (
              <span>{tr(lang, 'fever_ready')}</span>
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
            id="btn-roda-spin"
            className={`icon-btn ${spinAvailable ? 'active-toggle pulse-ring' : ''}`}
            onClick={onOpenRoda}
            title="Daily Roda Mamak Lucky Spin & 7-Day Streak!"
          >
            <span>🎡</span>
            <span className="hide-sm">{tr(lang, 'spin_btn')}</span>
          </button>

          <button
            id="btn-pause-shop"
            className={`icon-btn shop-sign-btn ${isPaused ? 'shop-closed' : 'shop-open'}`}
            onClick={onTogglePause}
            title={
              isPaused
                ? 'Shop is CLOSED (Paused) — click to reopen (Shortcut: P)'
                : 'Close shop & pause customers while upgrading (Shortcut: P)'
            }
          >
            {isPaused ? <Play size={14} fill="currentColor" /> : <Pause size={14} />}
            <span>{isPaused ? tr(lang, 'shop_closed') : tr(lang, 'shop_open')}</span>
          </button>

          <button
            id="btn-hud-more"
            className={`icon-btn mobile-only-btn ${toolsOpen ? 'active-toggle' : ''}`}
            onClick={() => setToolsOpen((v) => !v)}
            title="More Controls (Speed, Sound, Photo, 1F/2F, Settings)"
            aria-label="More Controls"
          >
            <SlidersHorizontal size={15} />
          </button>

          <div className={`hud-secondary-tools ${toolsOpen ? 'open' : ''}`}>
            {state.floor2Unlocked && (
              <button
                id="btn-floor-switch"
                className={`icon-btn ${state.activeFloor === 2 ? 'active-toggle' : ''}`}
                onClick={onToggleFloor}
                title="Switch between 1F Ground Floor & 2F Aircond Rooftop VIP Deck"
              >
                <span>🏢 {state.activeFloor === 2 ? '2F' : '1F'}</span>
              </button>
            )}

            <button
              id="btn-speed"
              className={`icon-btn ${state.gameSpeed === 2 ? 'active-toggle' : ''}`}
              onClick={onToggleSpeed}
              title="Toggle Simulation Speed (1× / 2×)"
            >
              <FastForward size={15} />
              <span>{state.gameSpeed}×</span>
            </button>

            <button
              id="btn-ambience"
              className={`icon-btn ${state.ambienceOn && !state.muted ? 'active-toggle' : ''}`}
              onClick={onToggleAmbience}
              title={
                state.ambienceOn
                  ? 'Turn Off Mamak Shop Ambience (Wok Sizzle & Chatter)'
                  : 'Play Authentic Mamak Shop Sound (Wok Sizzle, Cup Clinks & Chatter)'
              }
            >
              <Coffee size={15} />
            </button>

            <button
              id="btn-music"
              className={`icon-btn ${state.musicOn && !state.muted ? 'active-toggle' : ''}`}
              onClick={onToggleMusic}
              title={state.musicOn ? 'Turn Off Kopitiam Lo-Fi Music' : 'Play Cozy Kopitiam Lo-Fi Music'}
            >
              <Music size={15} />
            </button>

            <button
              id="btn-photo"
              className="icon-btn"
              onClick={onOpenPhoto}
              title="Mamak Polaroid Photo Mode & Customer Reviews"
            >
              <Camera size={15} />
            </button>

            <button
              id="btn-clean-view"
              className="icon-btn"
              onClick={() => {
                setToolsOpen(false);
                onToggleCleanView();
              }}
              title="Clean View — hide HUD to admire your shop"
            >
              <EyeOff size={15} />
            </button>

            <button
              id="btn-mute"
              className="icon-btn"
              onClick={onToggleMute}
              title={state.muted ? 'Unmute Sound' : 'Mute Sound'}
            >
              {state.muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>

            <button
              id="btn-settings"
              className="icon-btn"
              onClick={() => {
                setToolsOpen(false);
                onOpenSettings();
              }}
              title="Settings, Festivals, Branches & Save"
            >
              <Settings size={16} />
            </button>
          </div>
        </div>
      </header>

      {/* Priority Interactive Banner Stack — flows cleanly below Top HUD with zero overlap! */}
      {isRenovating ? (
        <div
          className="event-banner"
          id="renovation-pause-banner"
          style={{ borderColor: '#f59e0b', background: 'rgba(69, 36, 15, 0.94)' }}
        >
          <span className="event-banner-emoji">🛠️</span>
          <div className="event-banner-text">
            <strong>Renovation Mode (Paused)</strong>
            <span>Crowd safely hidden while you decorate — tap tiles to place, tap Done when ready!</span>
          </div>
        </div>
      ) : isPaused ? (
        <div
          className="event-banner"
          id="shop-paused-banner"
          style={{ borderColor: '#ef4444', background: 'rgba(69, 15, 15, 0.94)' }}
        >
          <span className="event-banner-emoji">🪧</span>
          <div className="event-banner-text">
            <strong>Shop Paused</strong>
            <span>Customers &amp; timers are safely paused — upgrade or decorate at your own pace!</span>
          </div>
          <button id="btn-resume-shop" className="btn btn-primary btn-sm" onClick={onTogglePause}>
            ▶ Resume Shop
          </button>
        </div>
      ) : state.blackout ? (
        <div
          className="event-banner"
          id="blackout-banner"
          style={{ borderColor: '#facc15', background: 'rgba(15, 23, 42, 0.96)' }}
        >
          <span className="event-banner-emoji">⚡</span>
          <div className="event-banner-text">
            <strong>TNB Blackout! Lights Out!</strong>
            <span>Flip the Fuse Box on the wall (or tap Fix) for +RM 45 Hero Bonus!</span>
          </div>
          <button id="btn-fix-blackout" className="btn btn-warm btn-sm" onClick={onFixBlackout}>
            ⚡ Flip Fuse!
          </button>
        </div>
      ) : (state.bolaGoalTimer ?? 0) > 0 ? (
        <div
          className="event-banner"
          id="bola-goal-banner"
          style={{ borderColor: '#facc15', background: 'rgba(20, 83, 45, 0.96)' }}
        >
          <span className="event-banner-emoji">⚽</span>
          <div className="event-banner-text">
            <strong>GOOOAL!! HARIMAU MALAYA SCORED!!</strong>
            <span>Tap to lead the shop cheer for +RM 65, +22% Fever &amp; happy fans!</span>
          </div>
          <button id="btn-bola-cheer" className="btn btn-warm btn-sm" onClick={onTriggerGoalCheer}>
            📣 CHEER!! ({Math.ceil(state.bolaGoalTimer)}s)
          </button>
        </div>
      ) : state.doublePark ? (
        <div
          className="event-banner"
          id="doublepark-banner"
          style={{ borderColor: '#fb923c', background: 'rgba(124, 45, 18, 0.96)' }}
        >
          <span className="event-banner-emoji">🚗</span>
          <div className="event-banner-text">
            <strong>PIN! PIN! Double-Park Block ({state.doublePark.plate})!</strong>
            <span>Announce the car plate over the mic for +RM 35 &amp; +1.2★ Popularity!</span>
          </div>
          <button id="btn-resolve-doublepark" className="btn btn-warm btn-sm" onClick={onResolveDoublePark}>
            📢 Announce Plate!
          </button>
        </div>
      ) : state.rotiShow ? (
        <div
          className="event-banner"
          id="roti-show-banner"
          style={{ borderColor: '#f59e0b', background: 'rgba(120, 53, 15, 0.95)' }}
        >
          <span className="event-banner-emoji">🥞</span>
          <div className="event-banner-text">
            <strong>Roti Canai Terbang Request ({state.rotiShow.customerName})!</strong>
            <span>Toss &amp; spin flying roti up to 5× for up to +RM 120 &amp; Fever!</span>
          </div>
          <button id="btn-start-roti-show" className="btn btn-warm btn-sm" onClick={onOpenRotiShow}>
            🥞 Start Show!
          </button>
        </div>
      ) : state.kuahOrder ? (
        <div
          className="event-banner"
          id="kuah-order-banner"
          style={{ borderColor: '#ea580c', background: 'rgba(124, 45, 18, 0.95)' }}
        >
          <span className="event-banner-emoji">🍛</span>
          <div className="event-banner-text">
            <strong>Nasi Kandar Kuah Banjir ({state.kuahOrder.customerName})!</strong>
            <span>Scoop the exact 3 curries requested for +RM 95 Padu Bonus!</span>
          </div>
          <button id="btn-start-kuah-order" className="btn btn-warm btn-sm" onClick={onOpenKuahOrder}>
            🍛 Scoop Kuah!
          </button>
        </div>
      ) : state.threadsLive ? (
        <div
          className="event-banner has-progress"
          id="threads-live-banner"
          style={{ borderColor: '#ec4899', background: 'rgba(131, 24, 67, 0.94)' }}
        >
          <span className="event-banner-emoji">📱</span>
          <div className="event-banner-text">
            <strong>LIVESTREAM: Viral Kat Threads! ({state.threadsLive.hostName})</strong>
            <span>
              Serve {state.threadsLive.served}/{state.threadsLive.target} dishes before timer ends for 2× Viral Queue &amp; +RM 220! ({Math.ceil(state.threadsLive.remaining)}s)
            </span>
          </div>
          <span className="event-timer">{Math.ceil(state.threadsLive.remaining)}s</span>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.threadsLive.remaining / Math.max(1, state.threadsLive.duration)) * 100))}%`,
                background: '#f472b6',
              }}
            />
          </div>
        </div>
      ) : state.pasarMalam ? (
        <div
          className="event-banner has-progress"
          id="pasar-malam-banner"
          style={{ borderColor: '#f59e0b', background: 'rgba(124, 45, 18, 0.92)' }}
        >
          <span className="event-banner-emoji">🎪</span>
          <div className="event-banner-text">
            <strong>
              PASAR MALAM RUSH! ({state.pasarMalam.combo}× · RM {state.pasarMalam.earnedRm})
            </strong>
            <span>Tap stall or SERVE! to sling Air Balang, Satay &amp; Murtabak!</span>
          </div>
          <button
            id="btn-serve-pasar-malam"
            className="btn btn-warm btn-sm"
            onClick={onServePasarMalam}
          >
            🎪 SERVE! ({Math.ceil(state.pasarMalam.remaining)}s)
          </button>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.pasarMalam.remaining / 32) * 100))}%`,
                background: '#fbbf24',
              }}
            />
          </div>
        </div>
      ) : state.watchParty ? (
        <div
          className="event-banner has-progress"
          id="watch-party-banner"
          style={{ borderColor: '#facc15', background: 'rgba(20, 83, 45, 0.94)' }}
        >
          <span className="event-banner-emoji">{state.watchParty.emoji}</span>
          <div className="event-banner-text">
            <strong>
              WATCH PARTY: {state.watchParty.matchTitle} ({state.watchParty.cheers}/
              {state.watchParty.targetCheers})
            </strong>
            <span>Tap SORAK!! to cheer Malaysia &amp; win +RM {state.watchParty.rewardRm} + Piala Juara!</span>
          </div>
          <button
            id="btn-cheer-watchparty"
            className="btn btn-warm btn-sm"
            onClick={onCheerWatchParty}
          >
            📣 SORAK!! ({Math.ceil(state.watchParty.remaining)}s)
          </button>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.watchParty.remaining / Math.max(1, state.watchParty.duration)) * 100))}%`,
                background: '#facc15',
              }}
            />
          </div>
        </div>
      ) : state.catering ? (
        <div
          className="event-banner has-progress"
          id="catering-banner"
          style={{ borderColor: '#38bdf8', background: 'rgba(12, 74, 110, 0.92)' }}
        >
          <span className="event-banner-emoji">{state.catering.emoji}</span>
          <div className="event-banner-text">
            <strong>
              KATERING: {state.catering.client} ({state.catering.served}/{state.catering.target} · +RM{' '}
              {state.catering.rewardRm})
            </strong>
            <span>Mamak Catering Van outside! Serve dishes fast before time runs out!</span>
          </div>
          <span className="event-timer">{Math.ceil(state.catering.remaining)}s</span>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.catering.remaining / Math.max(1, state.catering.duration)) * 100))}%`,
                background: '#38bdf8',
              }}
            />
          </div>
        </div>
      ) : state.rivalBattle ? (
        <div
          className="event-banner has-progress"
          id="rival-battle-banner"
          style={{ borderColor: '#facc15', background: 'rgba(88, 28, 135, 0.92)' }}
        >
          <span className="event-banner-emoji">⚔️</span>
          <div className="event-banner-text">
            <strong>
              PERANG MAMAK vs {state.rivalBattle.rivalName}! ({state.rivalBattle.playerServed} vs{' '}
              {state.rivalBattle.rivalServed} / {state.rivalBattle.target})
            </strong>
            <span>Out-serve them first to win +RM 450 &amp; Piala Perang Mamak!</span>
          </div>
          <span className="event-timer">{Math.ceil(state.rivalBattle.remaining)}s</span>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.rivalBattle.remaining / 75) * 100))}%`,
                background: '#facc15',
              }}
            />
          </div>
        </div>
      ) : state.convoy ? (
        <div
          className="event-banner has-progress"
          id="convoy-banner"
          style={{ borderColor: '#38bdf8', background: 'rgba(15, 23, 42, 0.92)' }}
        >
          <span className="event-banner-emoji">🏍️</span>
          <div className="event-banner-text">
            <strong>
              Konvoi Motor Supper! ({state.convoy.served}/{state.convoy.target} Dishes)
            </strong>
            <span>Serve {state.convoy.target} dishes in time for +RM {state.convoy.rewardRm}!</span>
          </div>
          <span className="event-timer">{Math.ceil(state.convoy.remaining)}s</span>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.convoy.remaining / 50) * 100))}%`,
                background: '#38bdf8',
              }}
            />
          </div>
        </div>
      ) : inspWarning && state.inspector ? (
        <div
          className="event-banner has-progress"
          id="dbkl-warning-banner"
          style={{ borderColor: '#ef4444', background: 'rgba(127, 29, 29, 0.92)' }}
        >
          <span className="event-banner-emoji">🚨</span>
          <div className="event-banner-text">
            <strong>DBKL Hygiene Spot Check!</strong>
            <span>Tap dirty tables &amp; Tandas fast! Keep ≥85% for GRED A!</span>
          </div>
          <span className="event-timer">{Math.ceil(state.inspector.countdown)}s</span>
          <div className="event-progress">
            <div
              className="event-progress-fill"
              style={{
                width: `${Math.max(0, Math.min(100, (state.inspector.countdown / 18) * 100))}%`,
                background: '#f87171',
              }}
            />
          </div>
        </div>
      ) : (
        state.activeEvent && (
          <div
            className="event-banner has-progress"
            id="active-event-banner"
            style={{ borderColor: state.activeEvent.accentColor }}
          >
            <span className="event-banner-emoji">{state.activeEvent.emoji}</span>
            <div className="event-banner-text">
              <strong>{state.activeEvent.title}</strong>
              <span>{state.activeEvent.subtitle}</span>
            </div>
            <span className="event-timer">{Math.ceil(state.activeEvent.remaining)}s</span>
            <div className="event-progress">
              <div
                className="event-progress-fill"
                style={{
                  width: `${Math.max(0, Math.min(100, (state.activeEvent.remaining / Math.max(1, state.activeEvent.duration)) * 100))}%`,
                  background: state.activeEvent.accentColor,
                }}
              />
            </div>
          </div>
        )
      )}
      {children}
    </div>
  );
}
