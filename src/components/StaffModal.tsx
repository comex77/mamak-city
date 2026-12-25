import { X } from 'lucide-react';
import { STAFF_CANDIDATES, STAFF_OUTFITS, staffXpRequired } from '../game/data';
import type { GameState, StaffOutfitId, StaffRole } from '../game/types';

interface StaffModalProps {
  state: GameState;
  onClose: () => void;
  onChangeRole: (staffUid: string, role: StaffRole) => void;
  onChangeOutfit: (staffUid: string, outfit: StaffOutfitId) => void;
  onBoostStaff: (staffUid: string, drink: 'kopi' | 'milo') => void;
  onHireStaff: (candidateId: string) => void;
}

const ROLES: Array<{ id: StaffRole; label: string; emoji: string }> = [
  { id: 'chef', label: 'Chef', emoji: '👨‍🍳' },
  { id: 'waiter', label: 'Waiter', emoji: '🍽️' },
  { id: 'cleaner', label: 'Cleaner', emoji: '🧹' },
];

export function StaffModal({
  state,
  onClose,
  onChangeRole,
  onChangeOutfit,
  onBoostStaff,
  onHireStaff,
}: StaffModalProps) {
  const hiredIds = new Set(state.staff.map((s) => s.candidateId));
  const availableToHire = STAFF_CANDIDATES.filter((c) => !hiredIds.has(c.id));

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-staff" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>👨‍🍳 Mamak Crew &amp; Hiring ({state.staff.length}/{STAFF_CANDIDATES.length})</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close staff">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          <div style={{ fontSize: 12.5, color: '#6c5343' }}>
            Staff level up (Lv.1–Lv.5) as they cook, serve &amp; clean (+8% speed per level) and unlock{' '}
            <strong>Malaysian Outfits</strong> (Kopitiam, Batik, Harimau Malaya)!
          </div>

          <h3 style={{ margin: 0, fontSize: 16 }}>Your Crew ({state.staff.length})</h3>
          <div className="card-grid-2">
            {state.staff.map((s) => {
              const lvl = s.level ?? 1;
              const xpNeeded = staffXpRequired(lvl);
              const xpPct = lvl >= 5 ? 100 : Math.min(100, Math.round(((s.xp ?? 0) / xpNeeded) * 100));
              return (
                <div key={s.uid} className="item-card">
                  <div className="item-card-head">
                    <div className="item-title-row">
                      <div
                        className="item-emoji-box"
                        style={{
                          background: s.shirtColor,
                          color: '#fff',
                          fontSize: 18,
                        }}
                      >
                        {s.role === 'chef' ? '👨‍🍳' : s.role === 'waiter' ? '🍽️' : '🧹'}
                      </div>
                      <div>
                        <div className="item-name">
                          {s.name}{' '}
                          <span className="mini-chip good" style={{ marginLeft: 4 }}>
                            Lv.{lvl}
                          </span>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#6c5343', fontWeight: 700 }}>
                          Speed {Math.round(s.speedBonus * 100)}% ·{' '}
                          {s.boostTimer > 0 ? `⚡ Turbo ${Math.ceil(s.boostTimer)}s` : s.state.replace(/_/g, ' ')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Staff XP Progress */}
                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11,
                        fontWeight: 700,
                        color: '#7c5c3e',
                        marginBottom: 3,
                      }}
                    >
                      <span>Crew XP</span>
                      <span>{lvl >= 5 ? 'MAX LEVEL ⭐' : `${s.xp ?? 0} / ${xpNeeded} XP`}</span>
                    </div>
                    <div className="progress-bar-lg" style={{ height: 6 }}>
                      <div
                        style={{
                          width: `${xpPct}%`,
                          background: 'linear-gradient(90deg, #f59e0b 0%, #fbbf24 100%)',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: 11.5,
                        fontWeight: 700,
                        marginBottom: 4,
                      }}
                    >
                      <span>Stamina</span>
                      <span>{Math.round(s.stamina)}%</span>
                    </div>
                    <div className="progress-bar-lg">
                      <div
                        style={{
                          width: `${Math.round(s.stamina)}%`,
                          background:
                            s.stamina < 28
                              ? '#dc2626'
                              : s.stamina < 55
                              ? '#f59e0b'
                              : 'linear-gradient(90deg, #2b937e 0%, #52b788 100%)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Role switcher */}
                  <div style={{ display: 'flex', gap: 5 }}>
                    {ROLES.map((r) => (
                      <button
                        key={r.id}
                        className={`btn btn-sm ${s.role === r.id ? 'btn-primary' : 'btn-ghost'}`}
                        style={{ flex: 1 }}
                        onClick={() => onChangeRole(s.uid, r.id)}
                      >
                        {r.emoji} {r.label}
                      </button>
                    ))}
                  </div>

                  {/* Malaysian Outfits */}
                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {Object.values(STAFF_OUTFITS).map((o) => {
                      const unlocked = lvl >= o.unlockStaffLv;
                      const active = (s.outfit ?? 'classic') === o.id;
                      return (
                        <button
                          key={o.id}
                          className={`btn btn-sm ${active ? 'btn-warm' : 'btn-ghost'}`}
                          style={{
                            flex: '1 1 45%',
                            fontSize: 11,
                            padding: '4px 6px',
                            opacity: unlocked ? 1 : 0.55,
                          }}
                          disabled={!unlocked}
                          onClick={() => onChangeOutfit(s.uid, o.id)}
                          title={unlocked ? o.desc : `Unlocks at Crew Lv.${o.unlockStaffLv}`}
                        >
                          {o.emoji} {o.name.split(' ')[0]}
                          {!unlocked ? ` (Lv.${o.unlockStaffLv})` : ''}
                        </button>
                      );
                    })}
                  </div>

                  {/* Energy boosts */}
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ flex: 1 }}
                      disabled={state.rm < 12}
                      onClick={() => onBoostStaff(s.uid, 'kopi')}
                    >
                      ☕ Kopi O (RM 12)
                    </button>
                    <button
                      className="btn btn-warm btn-sm"
                      style={{ flex: 1 }}
                      disabled={state.rm < 30}
                      onClick={() => onBoostStaff(s.uid, 'milo')}
                    >
                      ⚡ Milo Turbo (RM 30)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <h3 style={{ margin: '6px 0 0', fontSize: 16 }}>Hire New Staff</h3>
          {availableToHire.length === 0 ? (
            <div className="item-card">All legendary Malaysian crew members are on your team! 🎉</div>
          ) : (
            <div className="card-grid-2">
              {availableToHire.map((c) => {
                const locked = state.level < c.unlockLevel;
                const canAfford = !locked && state.rm >= c.hireCost;
                return (
                  <div key={c.id} className="item-card">
                    <div className="item-card-head">
                      <div className="item-title-row">
                        <div className="item-emoji-box" style={{ background: c.shirtColor, color: '#fff' }}>
                          {c.defaultRole === 'chef' ? '👨‍🍳' : c.defaultRole === 'waiter' ? '🍽️' : '🧹'}
                        </div>
                        <div>
                          <div className="item-name">{c.name}</div>
                          <div style={{ fontSize: 11.5, color: '#1f6f5f', fontWeight: 700 }}>
                            {c.nickname} · {Math.round(c.speedBonus * 100)}% speed
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="item-desc">“{c.quote}”</div>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!canAfford}
                      onClick={() => onHireStaff(c.id)}
                    >
                      {locked
                        ? `Unlocks at Shop Lv.${c.unlockLevel}`
                        : `Hire as ${c.defaultRole.toUpperCase()} · RM ${c.hireCost}`}
                    </button>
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
