import { RotateCw, X } from 'lucide-react';
import { useState } from 'react';
import { EXPANSION_TIERS, FLOOR_THEMES, FURNITURE } from '../game/data';
import type { BuildModeState, FloorThemeId, FurnitureCategory, GameState } from '../game/types';

interface ShopDrawerProps {
  state: GameState;
  buildMode: BuildModeState;
  onSelectDef: (defId: string | null) => void;
  onRotate: () => void;
  onClose: () => void;
  onSelectFloorTheme: (themeId: FloorThemeId, cost: number) => void;
  onExpandShop: (size: number, cost: number) => void;
  onUnlockKakiLima: () => void;
  onUnlockCanopy: () => void;
}

type BuildTab = FurnitureCategory | 'floor' | 'expand';

const TABS: Array<{ id: BuildTab; label: string }> = [
  { id: 'kitchen', label: '🔥 Kitchen' },
  { id: 'dining', label: '🪑 Dining' },
  { id: 'utility', label: '🚻 Utility' },
  { id: 'decor', label: '🏮 Decor' },
  { id: 'floor', label: '🧱 Tiles' },
  { id: 'expand', label: '📐 Expand & Kaki Lima' },
];

export function ShopDrawer({
  state,
  buildMode,
  onSelectDef,
  onRotate,
  onClose,
  onSelectFloorTheme,
  onExpandShop,
  onUnlockKakiLima,
  onUnlockCanopy,
}: ShopDrawerProps) {
  const [tab, setTab] = useState<BuildTab>('decor');

  const items = FURNITURE.filter((f) => f.category === tab);

  return (
    <section className="build-drawer" id="build-drawer" aria-label="Build and decorate shop">
      <div className="build-header">
        <div className="build-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              id={`build-tab-${t.id}`}
              className={`tab-pill ${tab === t.id ? 'active' : ''}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="build-controls">
          {buildMode.selectedDefId && (
            <button className="btn btn-ghost btn-sm" onClick={onRotate} title="Rotate (R)">
              <RotateCw size={14} /> Rotate
            </button>
          )}
          {buildMode.movingUid && (
            <span className="mini-chip good">Moving item — click tile!</span>
          )}
          <button className="btn btn-danger btn-sm" id="btn-close-build" onClick={onClose}>
            <X size={14} /> Done
          </button>
        </div>
      </div>

      {tab === 'floor' ? (
        <div className="build-items-row">
          {FLOOR_THEMES.map((theme) => {
            const active = state.floorTheme === theme.id;
            const canBuy = active || state.rm >= theme.cost;
            return (
              <button
                key={theme.id}
                className={`build-card ${active ? 'selected' : ''}`}
                disabled={!canBuy}
                onClick={() => onSelectFloorTheme(theme.id, active ? 0 : theme.cost)}
              >
                <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      background: theme.tileA,
                      border: '1px solid #999',
                    }}
                  />
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      background: theme.tileB,
                      border: '1px solid #999',
                    }}
                  />
                  <span
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 6,
                      background: theme.wallBottom,
                      border: '1px solid #999',
                    }}
                  />
                </div>
                <div className="build-card-title">{theme.name}</div>
                <div className="build-card-foot">
                  <span className="price-tag">
                    {active ? 'Active' : theme.cost === 0 ? 'Free' : `RM ${theme.cost}`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : tab === 'expand' ? (
        <div className="build-items-row">
          {/* Permit Kaki Lima Outdoor Seating */}
          <button
            id="btn-unlock-kakilima"
            className={`build-card ${state.kakiLimaUnlocked ? 'selected' : ''} ${
              !state.kakiLimaUnlocked && state.rm < 150 ? 'locked' : ''
            }`}
            disabled={state.kakiLimaUnlocked || state.rm < 150}
            onClick={onUnlockKakiLima}
            style={{ minWidth: 195, maxWidth: 210 }}
          >
            <div className="build-card-top">
              <div className="build-card-title">🌙 Permit Kaki Lima</div>
            </div>
            <div className="build-card-sub">
              Unlock outdoor sidewalk seating with warm string lights! +30% Tips at Malam &amp; Supper!
            </div>
            <div className="build-card-foot">
              <span className="price-tag">
                {state.kakiLimaUnlocked ? '✅ Open!' : 'RM 150'}
              </span>
              <span className="pop-tag">+30% Night</span>
            </div>
          </button>

          {/* Khemah Kanopi Rain Awning */}
          <button
            id="btn-unlock-canopy"
            className={`build-card ${state.canopyUnlocked ? 'selected' : ''} ${
              !state.canopyUnlocked && (!state.kakiLimaUnlocked || state.rm < 220) ? 'locked' : ''
            }`}
            disabled={state.canopyUnlocked || !state.kakiLimaUnlocked || state.rm < 220}
            onClick={onUnlockCanopy}
            style={{ minWidth: 195, maxWidth: 210 }}
          >
            <div className="build-card-top">
              <div className="build-card-title">⛺ Khemah Kanopi</div>
            </div>
            <div className="build-card-sub">
              {state.kakiLimaUnlocked
                ? 'Striped Mamak awning keeps outdoor Kaki Lima seats dry & open during Hujan Lebat!'
                : 'Requires Permit Kaki Lima first.'}
            </div>
            <div className="build-card-foot">
              <span className="price-tag">
                {state.canopyUnlocked ? '✅ Installed' : 'RM 220'}
              </span>
              <span className="pop-tag">Rainproof</span>
            </div>
          </button>

          {EXPANSION_TIERS.map((tier) => {
            const owned = state.gridSize >= tier.size;
            const isNext = tier.size === state.gridSize + 2;
            const canUnlock = isNext && state.level >= tier.unlockLevel && state.rm >= tier.cost;
            return (
              <button
                key={tier.size}
                className={`build-card ${owned ? 'selected' : ''} ${!owned && !canUnlock ? 'locked' : ''}`}
                disabled={!canUnlock}
                onClick={() => onExpandShop(tier.size, tier.cost)}
                style={{ minWidth: 185 }}
              >
                <div className="build-card-title">{tier.label}</div>
                <div className="build-card-sub">
                  {owned
                    ? 'Unlocked & built!'
                    : state.level < tier.unlockLevel
                    ? `Requires Shop Lv.${tier.unlockLevel}`
                    : 'Adds more room for tables & decor!'}
                </div>
                <div className="build-card-foot">
                  <span className="price-tag">{owned ? '✅ Owned' : `RM ${tier.cost}`}</span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="build-items-row">
          {items.map((item) => {
            const locked = state.level < item.unlockLevel;
            const cantAfford = state.rm < item.cost;
            const selected = buildMode.selectedDefId === item.id && !buildMode.movingUid;
            return (
              <button
                key={item.id}
                className={`build-card ${selected ? 'selected' : ''} ${locked ? 'locked' : ''}`}
                onClick={() => {
                  if (locked) return;
                  onSelectDef(selected ? null : item.id);
                }}
              >
                <div className="build-card-top">
                  <div className="build-card-title">{item.name}</div>
                </div>
                <div className="build-card-sub">{item.malaySub}</div>
                <div className="build-card-foot">
                  <span
                    className="price-tag"
                    style={{ color: cantAfford && !locked ? '#c23b2b' : '#9e5a10' }}
                  >
                    {locked ? `Lv.${item.unlockLevel}` : `RM ${item.cost}`}
                  </span>
                  {item.badge ? (
                    <span className="pop-tag">{item.badge}</span>
                  ) : (
                    <span className="pop-tag">+{item.popularity}★</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
