import { RotateCw, X } from 'lucide-react';
import { useState } from 'react';
import {
  EXPANSION_TIERS,
  FLOOR_THEMES,
  FURNITURE,
  FURNITURE_MAP,
  RIDER_FLEET_TIERS,
} from '../game/data';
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
  onUnlockFloor2: () => void;
  onAdoptTompok: () => void;
  onAdoptMurai: () => void;
  onUpgradeRiderFleet: () => void;
}

type BuildTab = FurnitureCategory | 'storage' | 'floor' | 'expand';

const TABS: Array<{ id: BuildTab; label: string }> = [
  { id: 'kitchen', label: '🔥 Kitchen' },
  { id: 'dining', label: '🪑 Dining' },
  { id: 'utility', label: '🚻 Utility' },
  { id: 'decor', label: '🏮 Decor' },
  { id: 'storage', label: '📦 Storage' },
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
  onUnlockFloor2,
  onAdoptTompok,
  onAdoptMurai,
  onUpgradeRiderFleet,
}: ShopDrawerProps) {
  const [tab, setTab] = useState<BuildTab>('decor');

  const items = FURNITURE.filter((f) => f.category === tab);
  const invEntries = Object.entries(state.inventory ?? {}).filter(([, qty]) => qty > 0);
  const totalStored = invEntries.reduce((sum, [, qty]) => sum + qty, 0);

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
              {t.id === 'storage' ? `📦 Storage (${totalStored})` : t.label}
            </button>
          ))}
        </div>

        <div className="build-controls">
          {buildMode.selectedDefId && (
            <button id="btn-rotate-build" className="btn btn-ghost btn-sm" onClick={onRotate} title="Rotate (R)">
              <RotateCw size={14} /> Rotate ({(['SE', 'SW', 'NW', 'NE'] as const)[buildMode.rotation % 4]})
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

          {/* Tingkat 2 (2nd Floor Aircond VIP Rooftop Deck) */}
          <button
            id="btn-unlock-floor2"
            className={`build-card ${state.floor2Unlocked ? 'selected' : ''} ${
              !state.floor2Unlocked && (state.level < 4 || state.rm < 650) ? 'locked' : ''
            }`}
            disabled={state.floor2Unlocked || state.level < 4 || state.rm < 650}
            onClick={onUnlockFloor2}
            style={{ minWidth: 195, maxWidth: 215 }}
          >
            <div className="build-card-top">
              <div className="build-card-title">🏢 Tingkat 2 VIP Deck</div>
            </div>
            <div className="build-card-sub">
              {state.level < 4
                ? 'Requires Shop Lv.4. Unlock a 2nd Floor Rooftop Lounge with passive VIP income!'
                : 'Adds a 2nd Floor Rooftop VIP Lounge (1F/2F switcher) earning passive VIP RM!'}
            </div>
            <div className="build-card-foot">
              <span className="price-tag">
                {state.floor2Unlocked ? '✅ Open (1F/2F)' : state.level < 4 ? 'Lv.4' : 'RM 650'}
              </span>
              <span className="pop-tag">+Passive RM</span>
            </div>
          </button>

          {/* Kucing Tompok Shop Mascot */}
          <button
            id="btn-adopt-tompok"
            className={`build-card ${state.tompokAdopted ? 'selected' : ''} ${
              !state.tompokAdopted && (state.level < 3 || state.rm < 180) ? 'locked' : ''
            }`}
            disabled={state.tompokAdopted || state.level < 3 || state.rm < 180}
            onClick={onAdoptTompok}
            style={{ minWidth: 195, maxWidth: 215 }}
          >
            <div className="build-card-top">
              <div className="build-card-title">🐈‍⬛ Kucing Tompok</div>
            </div>
            <div className="build-card-sub">
              {state.level < 3 && !state.tompokAdopted
                ? 'Requires Shop Lv.3. Tuxedo shop cat patrols & auto-swats sneaky Lalat flies!'
                : 'Tuxedo cat patrols your floor & auto-swats sneaky Lalat flies (+RM 4 each)!'}
            </div>
            <div className="build-card-foot">
              <span className="price-tag">
                {state.tompokAdopted ? '✅ Adopted' : state.level < 3 ? 'Lv.3' : 'RM 180'}
              </span>
              <span className="pop-tag">Auto-Swat</span>
            </div>
          </button>

          {/* Burung Murai Songbird Mascot */}
          <button
            id="btn-adopt-murai"
            className={`build-card ${state.muraiAdopted ? 'selected' : ''} ${
              !state.muraiAdopted && (state.level < 4 || state.rm < 220) ? 'locked' : ''
            }`}
            disabled={state.muraiAdopted || state.level < 4 || state.rm < 220}
            onClick={onAdoptMurai}
            style={{ minWidth: 195, maxWidth: 215 }}
          >
            <div className="build-card-top">
              <div className="build-card-title">🐦 Burung Murai</div>
            </div>
            <div className="build-card-sub">
              {state.level < 4 && !state.muraiAdopted
                ? 'Requires Shop Lv.4. Golden songbird cage on the Kaki Lima calms waiting guests!'
                : 'Swaying golden songbird cage on the Kaki Lima! Melodic chirps slow impatience!'}
            </div>
            <div className="build-card-foot">
              <span className="price-tag">
                {state.muraiAdopted ? '✅ Singing' : state.level < 4 ? 'Lv.4' : 'RM 220'}
              </span>
              <span className="pop-tag">Calm Aura</span>
            </div>
          </button>

          {/* Permanent Rider Fleet (Kapcai -> Y15ZR -> Superbike) */}
          {(() => {
            const curLv = state.riderFleetLevel ?? 0;
            const nextTier = RIDER_FLEET_TIERS.find((t) => t.level === curLv + 1);
            const curTier = RIDER_FLEET_TIERS.find((t) => t.level === curLv);
            const isMax = !nextTier;
            const locked = !isMax && (state.level < nextTier.unlockLevel || state.rm < nextTier.cost);
            return (
              <button
                id="btn-upgrade-fleet"
                className={`build-card ${isMax ? 'selected' : ''} ${locked ? 'locked' : ''}`}
                disabled={isMax || locked}
                onClick={onUpgradeRiderFleet}
                style={{ minWidth: 200, maxWidth: 225 }}
              >
                <div className="build-card-top">
                  <div className="build-card-title">
                    {isMax
                      ? `🏁 ${curTier?.name}`
                      : `${nextTier.emoji} ${nextTier.name}`}
                  </div>
                </div>
                <div className="build-card-sub">
                  {isMax
                    ? `MAX Fleet! Earning +RM ${curTier?.payoutRm} every ${curTier?.intervalSec}s automatically!`
                    : nextTier.desc}
                </div>
                <div className="build-card-foot">
                  <span className="price-tag">
                    {isMax
                      ? '✅ MAX Fleet'
                      : state.level < nextTier.unlockLevel
                        ? `Lv.${nextTier.unlockLevel}`
                        : `RM ${nextTier.cost}`}
                  </span>
                  <span className="pop-tag">Auto Tapau</span>
                </div>
              </button>
            );
          })()}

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
      ) : tab === 'storage' ? (
        <div className="build-items-row">
          {invEntries.length === 0 ? (
            <div style={{ padding: '14px 12px', fontSize: 13, color: '#6c5343', fontWeight: 600 }}>
              📦 Your Storeroom is empty! Tap any placed furniture in your shop and press{' '}
              <strong>Store</strong> to keep it here for free instead of selling it.
            </div>
          ) : (
            invEntries.map(([defId, qty]) => {
              const item = FURNITURE_MAP[defId];
              if (!item) return null;
              const selected = buildMode.selectedDefId === item.id && !buildMode.movingUid;
              return (
                <button
                  key={item.id}
                  id={`storage-item-${item.id}`}
                  className={`build-card ${selected ? 'selected' : ''}`}
                  onClick={() => onSelectDef(selected ? null : item.id)}
                >
                  <div className="build-card-top">
                    <div className="build-card-title">{item.name}</div>
                  </div>
                  <div className="build-card-sub">{item.malaySub}</div>
                  <div className="build-card-foot">
                    <span className="price-tag" style={{ color: '#15803d' }}>
                      FREE (×{qty})
                    </span>
                    <span className="pop-tag">Stored</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      ) : (
        <div className="build-items-row">
          {items.map((item) => {
            const storedQty = state.inventory?.[item.id] ?? 0;
            const locked = state.level < item.unlockLevel && storedQty === 0;
            const cantAfford = storedQty === 0 && state.rm < item.cost;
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
                    style={{
                      color:
                        storedQty > 0
                          ? '#15803d'
                          : cantAfford && !locked
                            ? '#c23b2b'
                            : '#9e5a10',
                    }}
                  >
                    {storedQty > 0
                      ? `📦 ×${storedQty} FREE`
                      : locked
                        ? `Lv.${item.unlockLevel}`
                        : `RM ${item.cost}`}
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
