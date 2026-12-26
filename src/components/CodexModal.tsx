import { X } from 'lucide-react';
import { useState } from 'react';
import { BRANCHES, DISHES, FESTIVALS, REGULAR_CUSTOMERS, STAFF_CANDIDATES } from '../game/data';
import type { GameState } from '../game/types';

interface CodexModalProps {
  state: GameState;
  onClose: () => void;
}

export function CodexModal({ state, onClose }: CodexModalProps) {
  const [tab, setTab] = useState<'regulars' | 'collection'>('regulars');
  const dishPct = Math.round((state.unlockedDishes.length / DISHES.length) * 100);
  const staffPct = Math.round((state.staff.length / STAFF_CANDIDATES.length) * 100);
  const branchPct = Math.round(((state.unlockedBranches?.length ?? 1) / BRANCHES.length) * 100);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-codex" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>📖 Buku Koleksi &amp; Regulars</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close codex">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              id="codex-tab-regulars"
              className={`tab-pill ${tab === 'regulars' ? 'active' : ''}`}
              onClick={() => setTab('regulars')}
            >
              ❤️ VIP Regulars ({REGULAR_CUSTOMERS.length})
            </button>
            <button
              id="codex-tab-collection"
              className={`tab-pill ${tab === 'collection' ? 'active' : ''}`}
              onClick={() => setTab('collection')}
            >
              📖 Malaysia Album ({dishPct}%)
            </button>
          </div>

          {tab === 'regulars' ? (
            <div className="card-grid-2">
              {REGULAR_CUSTOMERS.map((reg) => {
                const prog = state.regulars?.[reg.id] ?? { visits: 0, level: 1 };
                return (
                  <div key={reg.id} className="item-card">
                    <div className="item-card-head">
                      <div className="item-title-row">
                        <div className="item-emoji-box" style={{ background: '#fef3c7', fontSize: 22 }}>
                          {reg.emoji}
                        </div>
                        <div>
                          <div className="item-name">{reg.name}</div>
                          <div style={{ fontSize: 11.5, color: '#9e5a10', fontWeight: 700 }}>
                            {reg.title}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: 13, letterSpacing: 2 }}>
                      {Array.from({ length: 5 }).map((_, i) => (i < prog.level ? '❤️' : '🤍'))}{' '}
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#6c5343', letterSpacing: 0 }}>
                        Lv.{prog.level}/5 ({prog.visits} visits)
                      </span>
                    </div>
                    <div className="item-desc">{reg.story}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="item-card">
                <div className="item-name">
                  🍛 Malaysian Dishes ({state.unlockedDishes.length}/{DISHES.length} · {dishPct}%)
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {DISHES.map((d) => {
                    const unlocked = state.unlockedDishes.includes(d.id);
                    return (
                      <span
                        key={d.id}
                        className={`mini-chip ${unlocked ? 'good' : ''}`}
                        style={{ opacity: unlocked ? 1 : 0.45 }}
                      >
                        {d.emoji} {unlocked ? d.name : '???'}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="card-grid-2">
                <div className="item-card">
                  <div className="item-name">
                    👨‍🍳 Crew Hired ({state.staff.length}/{STAFF_CANDIDATES.length} · {staffPct}%)
                  </div>
                  <div className="item-desc">
                    Hire &amp; level up your crew to Lv.5 to unlock Kopitiam, Batik &amp; Harimau Malaya outfits!
                  </div>
                </div>
                <div className="item-card">
                  <div className="item-name">
                    🗺️ Regional Branches ({state.unlockedBranches?.length ?? 1}/{BRANCHES.length} · {branchPct}%)
                  </div>
                  <div className="item-desc">
                    Festivals available: {FESTIVALS.filter((f) => f.id !== 'none').map((f) => f.emoji).join(' ')} ·
                    Perang Mamak Wins: 🏆 {state.rivalWins ?? 0}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
