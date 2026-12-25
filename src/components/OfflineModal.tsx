import { INGREDIENTS } from '../game/data';
import type { OfflineSummary } from '../game/types';

interface OfflineModalProps {
  summary: OfflineSummary;
  onClaim: () => void;
}

function formatDuration(sec: number): string {
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  return `${Math.max(1, mins)} min`;
}

export function OfflineModal({ summary, onClaim }: OfflineModalProps) {
  const ing = INGREDIENTS[summary.bonusIngredient];
  return (
    <div className="modal-backdrop">
      <div className="modal-panel" style={{ maxWidth: 460 }}>
        <div className="modal-header">
          <h2>🧋 Selamat Kembali, Boss!</h2>
        </div>
        <div className="modal-body" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 14, color: '#6c5343' }}>
            Your Mamak stayed open 24 Jam while you were away for{' '}
            <strong>{formatDuration(summary.secondsAway)}</strong>!
          </div>

          <div className="item-card featured" style={{ alignItems: 'center', gap: 10 }}>
            <div style={{ fontSize: 32 }}>💰 RM {summary.rmEarned.toLocaleString()}</div>
            <div className="stat-row" style={{ justifyContent: 'center' }}>
              <span className="mini-chip">🍽️ {summary.customersServed} Customers Served</span>
              <span className="mini-chip">⭐ +{summary.xpEarned} XP</span>
              <span className="mini-chip good">
                {ing.emoji} +{summary.bonusAmount} {ing.name}
              </span>
            </div>
          </div>

          <button className="btn btn-warm" onClick={onClaim} style={{ width: '100%', padding: 12 }}>
            Collect Earnings &amp; Open Shop!
          </button>
        </div>
      </div>
    </div>
  );
}
