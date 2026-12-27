import { Move, Package, RotateCw, Trash2, X } from 'lucide-react';
import { DISH_MAP, FURNITURE_MAP, RADIO_STATIONS } from '../game/data';
import { isStove, isTable } from '../game/pathfinding';
import type { GameState, RadioStationId, SelectedEntity, StaffRole } from '../game/types';

interface EntityPopoverProps {
  state: GameState;
  selected: SelectedEntity;
  onDismiss: () => void;
  onBoostStaff: (uid: string, drink: 'kopi' | 'milo') => void;
  onChangeRole: (uid: string, role: StaffRole) => void;
  onStartMoveFurniture: (uid: string) => void;
  onRotateFurniture: (uid: string) => void;
  onStoreFurniture: (uid: string) => void;
  onSellFurniture: (uid: string) => void;
  onWokBoost: (uid: string) => void;
  onManualClean: (uid: string) => void;
  onPetOyen: () => void;
  onFeedOyen: () => void;
  onTipBusker: () => void;
  onInteractPeddler: () => void;
  onSettleKira: (uid: string) => void;
  onRefillBuffet: () => void;
  onSelectRadioStation: (station: RadioStationId) => void;
}

export function EntityPopover({
  state,
  selected,
  onDismiss,
  onBoostStaff,
  onChangeRole,
  onStartMoveFurniture,
  onRotateFurniture,
  onStoreFurniture,
  onSellFurniture,
  onWokBoost,
  onManualClean,
  onPetOyen,
  onFeedOyen,
  onTipBusker,
  onInteractPeddler,
  onSettleKira,
  onRefillBuffet,
  onSelectRadioStation,
}: EntityPopoverProps) {
  if (!selected) return null;

  if (selected.kind === 'peddler') {
    const pd = state.peddler;
    if (!pd) return null;
    const isTisu = pd.kind === 'abang_tisu';
    return (
      <div className="entity-popover" id="entity-popover">
        <div className="entity-info">
          <strong>{isTisu ? '🙏 Abang Tisu' : '🥟 Mak Cik Karipap'}</strong>
          <span>
            {pd.bought
              ? pd.bubbleText
              : isTisu
                ? 'Buy 1 tissue pack (RM 5) for +15% RM Karma Aura for 60s!'
                : 'Buy her hot karipap basket (RM 25) to stock +8 Grab-and-Go Karipap (sells RM 9 each)!'}
          </span>
        </div>
        <div className="entity-actions">
          {!pd.bought && (
            <button
              id="btn-interact-peddler"
              className="btn btn-warm btn-sm"
              disabled={state.rm < (isTisu ? 5 : 25)}
              onClick={onInteractPeddler}
            >
              {isTisu ? '🙏 Buy Tissue (RM 5)' : '🥟 Buy Basket (RM 25)'}
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onDismiss} aria-label="Close">
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (selected.kind === 'oyen') {
    const oyen = state.oyen;
    if (!oyen) return null;
    return (
      <div className="entity-popover" id="entity-popover">
        <div className="entity-info">
          <strong>
            🐈 Kucing Oyen {state.oyenAdopted ? '👑 (Adopted Mascot)' : `(${state.oyenFeedsCount}/3 to Adopt)`}
          </strong>
          <span>
            {oyen.fed
              ? state.oyenAdopted
                ? 'Happy on Tilam Oyen! Permanent +10% Tip Luck active!'
                : 'Happy & full! Purr Aura (+20% Tips) active!'
              : 'Feed Ikan Bilis for +20% Tips, free Ingredient & adopt permanently at 3 feeds!'}
          </span>
        </div>
        <div className="entity-actions">
          <button className="btn btn-ghost btn-sm" onClick={onPetOyen}>
            ❤️ Pet Oyen (Free)
          </button>
          {!oyen.fed && (
            <button
              className="btn btn-warm btn-sm"
              disabled={state.rm < 5}
              onClick={onFeedOyen}
            >
              🐟 Feed Ikan Bilis (RM 5)
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onDismiss} aria-label="Close">
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (selected.kind === 'busker') {
    const busker = state.busker;
    if (!busker) return null;
    return (
      <div className="entity-popover" id="entity-popover">
        <div className="entity-info">
          <strong>🎸 Kaki Lima Acoustic Busker</strong>
          <span>
            {busker.musicTimer > 0
              ? `Playing live supper tunes (${Math.ceil(busker.musicTimer)}s) — customer wait drain -50%!`
              : 'Tip RM 10 for 45s of acoustic ballads that slow customer impatience by 50%!'}
          </span>
        </div>
        <div className="entity-actions">
          {busker.musicTimer <= 0 && (
            <button
              className="btn btn-warm btn-sm"
              disabled={state.rm < 10}
              onClick={onTipBusker}
            >
              🎸 Tip RM 10
            </button>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onDismiss} aria-label="Close">
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (selected.kind === 'staff') {
    const staff = state.staff.find((s) => s.uid === selected.uid);
    if (!staff) return null;
    return (
      <div className="entity-popover" id="entity-popover">
        <div className="entity-info">
          <strong>
            {staff.name} · Lv.{staff.level ?? 1} ({staff.role.toUpperCase()})
          </strong>
          <span>
            Stamina: {Math.round(staff.stamina)}%{' '}
            {staff.boostTimer > 0 ? `· ⚡ Turbo ${Math.ceil(staff.boostTimer)}s` : ''}
          </span>
        </div>
        <div className="entity-actions">
          <button
            className="btn btn-ghost btn-sm"
            disabled={state.rm < 12}
            onClick={() => onBoostStaff(staff.uid, 'kopi')}
          >
            ☕ Kopi O (RM 12)
          </button>
          <button
            className="btn btn-warm btn-sm"
            disabled={state.rm < 30}
            onClick={() => onBoostStaff(staff.uid, 'milo')}
          >
            ⚡ Milo Turbo (RM 30)
          </button>
          <select
            aria-label="Change staff role"
            value={staff.role}
            onChange={(e) => onChangeRole(staff.uid, e.target.value as StaffRole)}
            style={{
              padding: '5px 8px',
              borderRadius: 9,
              border: '2px solid #ccb596',
              background: '#fffdf7',
              fontWeight: 700,
              fontSize: 12,
            }}
          >
            <option value="chef">👨‍🍳 Chef</option>
            <option value="waiter">🍽️ Waiter</option>
            <option value="cleaner">🧹 Cleaner</option>
          </select>
          <button className="btn btn-ghost btn-sm" onClick={onDismiss} aria-label="Close">
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  if (selected.kind === 'customer') {
    const cust = state.customers.find((c) => c.uid === selected.uid);
    if (!cust) return null;
    const dish = DISH_MAP[cust.dishId];
    return (
      <div className="entity-popover" id="entity-popover">
        <div className="entity-info">
          <strong>
            {cust.isVip ? '👑 ' : ''}
            {cust.name}
          </strong>
          <span>
            Ordered: {dish?.emoji} {dish?.name} · Patience {Math.round(cust.patience)}%
          </span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onDismiss} aria-label="Close">
          <X size={14} />
        </button>
      </div>
    );
  }

  const activeFurniture =
    state.activeFloor === 2 && state.floor2Unlocked
      ? (state.furnitureFloor2 ?? [])
      : state.furniture;
  const furn = activeFurniture.find((f) => f.uid === selected.uid);
  if (!furn) return null;
  const def = FURNITURE_MAP[furn.defId];
  if (!def) return null;

  const refund = Math.round(def.cost * 0.6);
  const canWok = isStove(furn.defId) && Boolean(furn.cookingOrderId);
  const canClean =
    (isTable(furn.defId) && Boolean(furn.dirty)) ||
    (furn.defId === 'toilet' && (furn.dirtLevel ?? 0) >= 20 && !furn.occupiedBy);
  const isBuffet = furn.defId === 'buffet_counter';
  const isRadio = furn.defId === 'radio_mamak';
  const buffetStock = state.buffetStock ?? 0;

  return (
    <div className="entity-popover" id="entity-popover">
      <div className="entity-info">
        <strong>{def.name}</strong>
        <span>
          {isBuffet
            ? `🍛 Hot Lauk Stock: ${buffetStock}/8 · Self-serve +RM 24/10s`
            : isRadio
              ? `📻 Playing: ${RADIO_STATIONS.find((r) => r.id === (state.radioStation ?? 'lofi'))?.name ?? 'Kopitiam Lo-Fi'}`
              : `${def.malaySub} · +${def.popularity}★ Pop`}
        </span>
      </div>
      <div className="entity-actions">
        {isBuffet && buffetStock < 8 && (
          <button
            id="btn-refill-buffet"
            className="btn btn-warm btn-sm"
            disabled={state.rm < 35}
            onClick={onRefillBuffet}
          >
            🍛 Refill Lauk (RM 35)
          </button>
        )}
        {isRadio &&
          RADIO_STATIONS.map((st) => (
            <button
              key={st.id}
              id={`btn-pop-radio-${st.id}`}
              className={`btn btn-sm ${(state.radioStation ?? 'lofi') === st.id ? 'btn-warm' : 'btn-ghost'}`}
              onClick={() => onSelectRadioStation(st.id)}
              title={st.buffText}
            >
              {st.emoji}
            </button>
          ))}
        {canWok && (
          <button className="btn btn-warm btn-sm" onClick={() => onWokBoost(furn.uid)}>
            🔥 Wok Hei Boost!
          </button>
        )}
        {furn.billReady && (
          <button className="btn btn-warm btn-sm" onClick={() => onSettleKira(furn.uid)}>
            🧮 Kira! (+RM {furn.billAmount ?? 5})
          </button>
        )}
        {canClean && (
          <button className="btn btn-primary btn-sm" onClick={() => onManualClean(furn.uid)}>
            ✨ Clean (+RM 2)
          </button>
        )}
        <button className="btn btn-ghost btn-sm" onClick={() => onStartMoveFurniture(furn.uid)}>
          <Move size={13} /> Move
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => onRotateFurniture(furn.uid)}>
          <RotateCw size={13} /> Rotate
        </button>
        <button
          id="btn-store-furniture"
          className="btn btn-ghost btn-sm"
          onClick={() => onStoreFurniture(furn.uid)}
          title="Put in Storeroom for FREE — re-place anytime from Storage tab!"
        >
          <Package size={13} /> Store
        </button>
        <button className="btn btn-danger btn-sm" onClick={() => onSellFurniture(furn.uid)}>
          <Trash2 size={13} /> Sell (RM {refund})
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onDismiss} aria-label="Close">
          <X size={14} />
        </button>
      </div>
    </div>
  );
}
