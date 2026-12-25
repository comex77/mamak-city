import { DISH_MAP } from '../game/data';
import type { TapauOrder } from '../game/types';

interface TapauWidgetProps {
  order: TapauOrder;
  streak: number;
  onPack: () => void;
}

export function TapauWidget({ order, streak, onPack }: TapauWidgetProps) {
  const pct = Math.max(0, Math.min(100, (order.remaining / order.duration) * 100));
  const dishNames = order.dishIds.map((id) => {
    const d = DISH_MAP[id];
    return d ? `${d.emoji} ${d.name}` : id;
  });

  return (
    <aside
      className="tapau-widget"
      id="tapau-widget"
      style={{ borderColor: order.color }}
      aria-label="Tapau Delivery Rider Order"
    >
      <div className="tapau-head">
        <span className="tapau-platform" style={{ background: order.color }}>
          🛵 {order.platform}
        </span>
        {streak > 0 && <span className="tapau-streak">🔥 {streak}× Streak</span>}
        <span className="tapau-time">{Math.ceil(order.remaining)}s</span>
      </div>

      <div className="tapau-rider">{order.riderName} is waiting outside!</div>
      <div className="tapau-dishes">{dishNames.join(' + ')}</div>

      <div className="tapau-timer-bar">
        <div
          style={{
            width: `${pct}%`,
            background: pct < 30 ? '#ef4444' : order.color,
          }}
        />
      </div>

      <button
        id="btn-pack-tapau"
        className="btn btn-warm btn-sm tapau-pack-btn"
        onClick={onPack}
      >
        🥡 Tap to Pack ({order.packsDone}/{order.packsNeeded}) · +RM {order.rewardRm}
      </button>
    </aside>
  );
}
