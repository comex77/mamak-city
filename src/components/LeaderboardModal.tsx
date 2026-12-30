import { Copy, Swords, Trophy, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { BRANCH_MAP, LEADERBOARD_RIVALS } from '../game/data';
import type { GameState } from '../game/types';

interface LeaderboardModalProps {
  state: GameState;
  onChallengeRival: () => void;
  onClose: () => void;
}

export function LeaderboardModal({
  state,
  onChallengeRival,
  onClose,
}: LeaderboardModalProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const branch = BRANCH_MAP[state.activeBranch ?? 'kl'] ?? BRANCH_MAP.kl;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Deterministic shareable shop badge ID (distinct from MAMAK-XXXXXX Cloud Save codes)
  const hash = Math.abs(
    state.shopName.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), state.level * 13)
  )
    .toString(36)
    .toUpperCase()
    .slice(0, 4);
  const shopCode = `SHOP-${hash}`;

  const playerEntry = {
    name: `${state.shopName} (YOU)`,
    branch: `${branch.emoji} ${branch.name.split(' ')[0]}`,
    level: state.level,
    pop: Number(state.popularity.toFixed(1)),
    rm: state.stats.rm_earned,
    isPlayer: true,
  };

  const rows = [
    ...LEADERBOARD_RIVALS.map((r) => ({ ...r, isPlayer: false })),
    playerEntry,
  ].sort((a, b) => b.pop * 100 + b.rm * 0.01 - (a.pop * 100 + a.rm * 0.01));

  const copyCode = async () => {
    const shareText = `🧋 Visit my Mamak City shop "${state.shopName}" (${shopCode})! Lv.${state.level} | ⭐ ${state.popularity.toFixed(1)}/50 | Lifetime RM ${state.stats.rm_earned.toLocaleString()} — Play free: https://mamakcity.wanji.my`;
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
      } catch {
        // ignore
      }
      document.body.removeChild(ta);
    }
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-leaderboard" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🏆 Top Kedai Mamak &amp; Perang Mamak</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close leaderboard">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Shareable Shop Code + Challenge Rival */}
          <div
            className="item-card"
            style={{
              background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%)',
              borderColor: '#f59e0b',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div>
                <div className="item-name">Your Shop Code: {shopCode}</div>
                <div style={{ fontSize: 12, color: '#6c5343' }}>
                  Share your Mamak stats with friends or challenge a Rival Cafe!
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button id="btn-copy-shop-code" className="btn btn-primary btn-sm" onClick={copyCode}>
                  <Copy size={13} /> {copied ? 'Copied!' : 'Copy Code'}
                </button>
                <button
                  id="btn-challenge-rival"
                  className="btn btn-warm btn-sm"
                  disabled={Boolean(state.rivalBattle)}
                  onClick={() => {
                    onChallengeRival();
                    onClose();
                  }}
                >
                  <Swords size={13} /> {state.rivalBattle ? 'Battle Live!' : 'Perang Mamak!'}
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {rows.map((r, idx) => (
              <div
                key={r.name}
                className="item-card"
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '8px 12px',
                  background: r.isPlayer ? '#dcfce7' : undefined,
                  borderColor: r.isPlayer ? '#16a34a' : undefined,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ width: 24, fontSize: 14, color: idx < 3 ? '#d97706' : '#6c5343' }}>
                    {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                  </strong>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>{r.name}</div>
                    <div style={{ fontSize: 11, color: '#6c5343', fontWeight: 700 }}>
                      {r.branch} · Lv.{r.level}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 800, fontSize: 13, color: '#b45309' }}>
                    <Trophy size={12} style={{ verticalAlign: 'middle' }} /> {r.pop}★
                  </div>
                  <div style={{ fontSize: 11, color: '#15803d', fontWeight: 700 }}>
                    RM {r.rm.toLocaleString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
