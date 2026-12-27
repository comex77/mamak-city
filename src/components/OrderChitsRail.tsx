import { useState } from 'react';
import { DISH_MAP } from '../game/data';
import { isStove } from '../game/pathfinding';
import type { GameState } from '../game/types';

interface OrderChitsRailProps {
  state: GameState;
  onWokBoost: (stoveUid: string) => void;
}

interface ChitItem {
  key: string;
  kind: 'cooking' | 'ready' | 'waiting';
  dishEmoji: string;
  dishName: string;
  progressPct?: number;
  stoveUid?: string;
}

export function OrderChitsRail({ state, onWokBoost }: OrderChitsRailProps) {
  const [expanded, setExpanded] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );

  const chits: ChitItem[] = [];

  // 1. Active stoves cooking (tap to trigger Wok Hei!)
  for (const f of state.furniture) {
    if (!isStove(f.defId)) continue;
    if (f.cookingOrderId) {
      const cust = state.customers.find((c) => c.uid === f.cookingOrderId);
      const dish = cust ? DISH_MAP[cust.dishId] : null;
      chits.push({
        key: `cook-${f.uid}`,
        kind: 'cooking',
        dishEmoji: dish?.emoji ?? '🍳',
        dishName: dish?.name ?? 'Cooking',
        progressPct: Math.min(100, Math.round((f.cookProgress ?? 0) * 100)),
        stoveUid: f.uid,
      });
    } else if (f.readyDishId) {
      const dish = DISH_MAP[f.readyDishId];
      chits.push({
        key: `ready-${f.uid}`,
        kind: 'ready',
        dishEmoji: dish?.emoji ?? '🍛',
        dishName: dish?.name ?? 'Ready Dish',
      });
    }
  }

  // 2. Seated customers waiting for a stove
  const activeOrderCustIds = new Set<string>();
  for (const f of state.furniture) {
    if (f.cookingOrderId) activeOrderCustIds.add(f.cookingOrderId);
    if (f.readyForCustomerId) activeOrderCustIds.add(f.readyForCustomerId);
  }
  for (const st of state.staff) {
    if (st.carryingForCustomerId) activeOrderCustIds.add(st.carryingForCustomerId);
  }
  for (const c of state.customers) {
    if (
      (c.state === 'seated_ordering' || c.state === 'waiting_food') &&
      !activeOrderCustIds.has(c.uid)
    ) {
      const dish = DISH_MAP[c.dishId];
      chits.push({
        key: `wait-${c.uid}`,
        kind: 'waiting',
        dishEmoji: dish?.emoji ?? '🍽️',
        dishName: dish?.name ?? 'Order',
      });
    }
  }

  if (chits.length === 0) return null;
  const visible = chits.slice(0, 4);

  return (
    <aside className="order-chits-rail" id="order-chits-rail" aria-label="Live kitchen orders">
      <button
        id="btn-toggle-chits"
        className="order-chits-toggle"
        onClick={() => setExpanded((v) => !v)}
        title="Toggle live Mamak kitchen order chits"
      >
        <span>🧾</span>
        <span>Kitchen ({chits.length})</span>
        <span style={{ opacity: 0.7 }}>{expanded ? '▾' : '▸'}</span>
      </button>

      {expanded && (
        <div className="order-chits-list">
          {visible.map((chit) =>
            chit.kind === 'cooking' && chit.stoveUid ? (
              <button
                key={chit.key}
                className="order-chit cooking"
                onClick={() => onWokBoost(chit.stoveUid!)}
                title="Tap to trigger Wok Hei Boost!"
              >
                <div className="order-chit-head">
                  <span>
                    {chit.dishEmoji} {chit.dishName}
                  </span>
                  <span style={{ color: '#ea580c' }}>🔥 {chit.progressPct}%</span>
                </div>
                <div className="order-chit-bar">
                  <div style={{ width: `${chit.progressPct ?? 0}%` }} />
                </div>
                <div className="order-chit-sub">Tap for Wok Hei!</div>
              </button>
            ) : (
              <div key={chit.key} className={`order-chit ${chit.kind}`}>
                <div className="order-chit-head">
                  <span>
                    {chit.dishEmoji} {chit.dishName}
                  </span>
                  <span>{chit.kind === 'ready' ? '✅ Ready' : '⏳ Queue'}</span>
                </div>
                <div className="order-chit-sub">
                  {chit.kind === 'ready' ? 'Waiter picking up…' : 'Waiting for chef'}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </aside>
  );
}
