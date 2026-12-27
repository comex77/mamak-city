import { CheckCircle2, X } from 'lucide-react';
import { useState } from 'react';
import { INGREDIENTS, QUESTS } from '../game/data';
import { getLocalDateKey } from '../game/simulation';
import { createFreshDailyChallenges } from '../game/storage';
import type { GameState, IngredientId } from '../game/types';

interface QuestsModalProps {
  state: GameState;
  onClose: () => void;
  onClaimQuest: (questId: string) => void;
  onClaimDailyTask: (taskId: string) => void;
  onClaimDailyChest: () => void;
}

export function QuestsModal({
  state,
  onClose,
  onClaimQuest,
  onClaimDailyTask,
  onClaimDailyChest,
}: QuestsModalProps) {
  const [tab, setTab] = useState<'daily' | 'milestones'>('daily');
  const today = getLocalDateKey();
  const daily =
    state.dailyChallenges && state.dailyChallenges.date === today
      ? state.dailyChallenges
      : createFreshDailyChallenges();
  const dailyTasks = daily.tasks;
  const allDailyDone = dailyTasks.length > 0 && dailyTasks.every((t) => t.progress >= t.target);
  const chestClaimed = Boolean(daily.chestClaimed);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-quests" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🏆 Misi &amp; Cabaran Harian</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close quests">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              id="tab-quests-daily"
              className={`btn btn-sm ${tab === 'daily' ? 'btn-warm' : 'btn-ghost'}`}
              style={{ flex: 1 }}
              onClick={() => setTab('daily')}
            >
              📅 Cabaran Harian ({dailyTasks.filter((t) => t.progress >= t.target).length}/3)
            </button>
            <button
              id="tab-quests-milestones"
              className={`btn btn-sm ${tab === 'milestones' ? 'btn-warm' : 'btn-ghost'}`}
              style={{ flex: 1 }}
              onClick={() => setTab('milestones')}
            >
              🏆 Milestones ({state.claimedQuests.length}/{QUESTS.length})
            </button>
          </div>

          {tab === 'daily' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12.5, color: '#6c5343' }}>
                Finish all 3 daily Mamak boss tasks (resets at Malaysia midnight) to unlock the{' '}
                <strong>🎁 Daily Bonus Chest</strong>!
              </div>

              <div
                className={`item-card ${allDailyDone && !chestClaimed ? 'featured' : ''}`}
                style={{
                  background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)',
                  borderColor: '#d97706',
                }}
              >
                <div className="item-card-head">
                  <div>
                    <div className="item-name">🎁 Daily Bonus Chest</div>
                    <div className="item-desc">
                      +RM 350 · +4 Random Pasar Spices · +30% Teh Tarik Fever
                    </div>
                  </div>
                  {chestClaimed ? (
                    <span className="mini-chip good">
                      <CheckCircle2 size={13} /> Opened
                    </span>
                  ) : (
                    <button
                      id="btn-claim-daily-chest"
                      className="btn btn-warm btn-sm"
                      disabled={!allDailyDone}
                      onClick={onClaimDailyChest}
                    >
                      {allDailyDone ? '🎁 Open Chest!' : 'Finish 3/3'}
                    </button>
                  )}
                </div>
              </div>

              {dailyTasks.map((t) => {
                const done = t.progress >= t.target;
                const pct = Math.min(100, Math.round((t.progress / Math.max(1, t.target)) * 100));
                return (
                  <div
                    key={t.id}
                    className={`item-card ${done && !t.claimed ? 'featured' : ''}`}
                    style={{ opacity: t.claimed ? 0.68 : 1 }}
                  >
                    <div className="item-card-head">
                      <div>
                        <div className="item-name">
                          {t.claimed ? '✅ ' : `${t.emoji} `}
                          {t.title}
                        </div>
                        <div className="item-desc">Reward: 💰 +RM {t.rewardRm}</div>
                      </div>
                      {t.claimed ? (
                        <span className="mini-chip good">
                          <CheckCircle2 size={13} /> Claimed
                        </span>
                      ) : done ? (
                        <button
                          id={`btn-claim-daily-${t.id}`}
                          className="btn btn-warm btn-sm"
                          onClick={() => onClaimDailyTask(t.id)}
                        >
                          Claim RM {t.rewardRm}
                        </button>
                      ) : (
                        <span className="mini-chip">
                          {t.progress} / {t.target}
                        </span>
                      )}
                    </div>
                    <div className="progress-bar-lg">
                      <div style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontSize: 12.5, color: '#6c5343' }}>
                Complete Malaysian Mamak milestones to earn bonus <strong>RM</strong>, <strong>XP</strong>, and free{' '}
                <strong>Pasar Ingredients</strong>!
              </div>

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
          )}
        </div>
      </div>
    </div>
  );
}
