import { CheckCircle2, X } from 'lucide-react';
import { INGREDIENTS, QUESTS } from '../game/data';
import type { GameState, IngredientId } from '../game/types';

interface QuestsModalProps {
  state: GameState;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
}

export function QuestsModal({ state, onClose, onClaimQuest }: QuestsModalProps) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-quests" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🏆 Misi Boss (Mamak Milestones)</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close quests">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ fontSize: 12.5, color: '#6c5343' }}>
            Complete Malaysian Mamak milestones to earn bonus <strong>RM</strong>, <strong>XP</strong>, and free{' '}
            <strong>Pasar Ingredients</strong>!
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {QUESTS.map((q) => {
              const claimed = state.claimedQuests.includes(q.id);
              const progress = Math.min(q.target, state.stats[q.metric] ?? 0);
              const done = progress >= q.target;
              const pct = Math.round((progress / q.target) * 100);

              return (
                <div
                  key={q.id}
                  className={`item-card ${done && !claimed ? 'featured' : ''}`}
                  style={{ opacity: claimed ? 0.68 : 1 }}
                >
                  <div className="item-card-head">
                    <div>
                      <div className="item-name">
                        {claimed ? '✅ ' : done ? '🎁 ' : '📋 '}
                        {q.title}
                      </div>
                      <div className="item-desc">{q.description}</div>
                    </div>

                    {claimed ? (
                      <span className="mini-chip good">
                        <CheckCircle2 size={13} /> Claimed
                      </span>
                    ) : done ? (
                      <button
                        className="btn btn-warm btn-sm"
                        onClick={() => onClaimQuest(q.id)}
                      >
                        Claim Reward!
                      </button>
                    ) : (
                      <span className="mini-chip">
                        {progress} / {q.target}
                      </span>
                    )}
                  </div>

                  <div className="progress-bar-lg">
                    <div style={{ width: `${pct}%` }} />
                  </div>

                  <div className="stat-row">
                    <span className="mini-chip">💰 +RM {q.rewardRm}</span>
                    <span className="mini-chip">⭐ +{q.rewardXp} XP</span>
                    {q.rewardIngredients &&
                      Object.entries(q.rewardIngredients).map(([ingId, qty]) => {
                        const ing = INGREDIENTS[ingId as IngredientId];
                        return (
                          <span key={ingId} className="mini-chip good">
                            {ing.emoji} +{qty} {ing.name}
                          </span>
                        );
                      })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
