import { X } from 'lucide-react';
import { useState } from 'react';
import {
  CATEGORY_LABELS,
  DISHES,
  DISH_MAP,
  INGREDIENTS,
  VIRAL_TOPPINGS,
  getDishPrice,
  getDishUpgradeCost,
  getDishXp,
} from '../game/data';
import type { DishCategory, GameState, IngredientId } from '../game/types';

interface MenuModalProps {
  state: GameState;
  onClose: () => void;
  onSelectDish: (category: DishCategory, dishId: string) => void;
  onUnlockDish: (dishId: string) => void;
  onUpgradeDish: (dishId: string) => void;
  onSetCombo: (foodId: string, drinkId: string) => void;
  onInventViral: (baseDishId: string, toppingId: string, name: string) => void;
}

const CATEGORIES: DishCategory[] = ['starter', 'main', 'dessert', 'drink'];

export function MenuModal({
  state,
  onClose,
  onSelectDish,
  onUnlockDish,
  onUpgradeDish,
  onSetCombo,
  onInventViral,
}: MenuModalProps) {
  const [selectedCat, setSelectedCat] = useState<DishCategory>('main');
  const [viralBase, setViralBase] = useState<string>(state.activeMenu.main || 'nasi_lemak');
  const [viralTop, setViralTop] = useState<string>(VIRAL_TOPPINGS[0].id);
  const [viralName, setViralName] = useState<string>('');

  const categoryDishes = DISHES.filter((d) => d.category === selectedCat);
  const activeFoods = [state.activeMenu.starter, state.activeMenu.main, state.activeMenu.dessert]
    .map((id) => DISH_MAP[id])
    .filter(Boolean);
  const activeDrink = DISH_MAP[state.activeMenu.drink];
  const comboFood = DISH_MAP[state.signatureCombo.foodId] ?? activeFoods[1] ?? activeFoods[0];
  const comboDrink = DISH_MAP[state.signatureCombo.drinkId] ?? activeDrink;
  const comboPrice = Math.round(
    (getDishPrice(comboFood.id, state.dishLevels[comboFood.id] ?? 1) +
      getDishPrice(comboDrink.id, state.dishLevels[comboDrink.id] ?? 1)) *
      1.35
  );

  const activeMenuIds = Object.values(state.activeMenu).filter((id) => Boolean(DISH_MAP[id]));
  const effectiveViralBase = activeMenuIds.includes(viralBase)
    ? viralBase
    : (state.activeMenu.main || activeMenuIds[0] || 'nasi_lemak');
  const selectedTopObj = VIRAL_TOPPINGS.find((t) => t.id === viralTop) ?? VIRAL_TOPPINGS[0];
  const selectedBaseObj = DISH_MAP[effectiveViralBase] ?? comboFood;
  const ingOwned = state.ingredients[selectedTopObj.ingredient] ?? 0;
  const canInventViral = state.rm >= 60 && ingOwned >= 2;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" id="modal-menu" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🍛 Malaysian Menu &amp; Recipes</h2>
          <button className="modal-close" onClick={onClose} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Classic 4-Slot Active Menu */}
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#6c5343', marginBottom: 6 }}>
              ACTIVE 4-SLOT MENU (Click a slot to customize!)
            </div>
            <div className="active-menu-strip">
              {CATEGORIES.map((cat) => {
                const activeId = state.activeMenu[cat];
                const dish = DISH_MAP[activeId];
                const lv = state.dishLevels[activeId] ?? 1;
                return (
                  <button
                    key={cat}
                    className={`slot-card ${selectedCat === cat ? 'active-slot' : ''}`}
                    onClick={() => setSelectedCat(cat)}
                  >
                    <div className="slot-card-cat">{CATEGORY_LABELS[cat].title}</div>
                    <div className="slot-card-emoji">{dish?.emoji}</div>
                    <div className="slot-card-name">{dish?.name}</div>
                    <div className="slot-card-meta">
                      Lv.{lv} · RM {getDishPrice(activeId, lv)}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Signature Set Jimat Combo Picker */}
          <div className="combo-banner-box" id="combo-picker">
            <div>
              <div className="item-name">
                🍱 Signature Set Jimat Combo (+35% Bill · RM {comboPrice})
              </div>
              <div className="item-desc">
                34% of customers order{' '}
                <strong>
                  {comboFood.emoji} {comboFood.name} + {comboDrink.emoji} {comboDrink.name}
                </strong>{' '}
                together!
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {activeFoods.map((f) => (
                <button
                  key={f.id}
                  className={`btn btn-sm ${
                    state.signatureCombo.foodId === f.id ? 'btn-warm' : 'btn-ghost'
                  }`}
                  onClick={() => onSetCombo(f.id, activeDrink.id)}
                >
                  {f.emoji} {f.name.split(' ')[0]} + {activeDrink.emoji}
                </button>
              ))}
            </div>
          </div>

          {/* Makmal Resipi Viral (Custom Secret Menu Lab) */}
          <div
            className="item-card"
            id="viral-menu-lab"
            style={{
              background: 'linear-gradient(135deg, #fff7ed 0%, #fef3c7 100%)',
              borderColor: '#f59e0b',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <div className="item-name">🧪 Makmal Resipi Viral (+50% RM Secret Menu)</div>
              {state.viralDish && (
                <span className="mini-chip good">
                  🔥 Active: {state.viralDish.emoji} {state.viralDish.name}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
              <select
                aria-label="Viral base dish"
                value={effectiveViralBase}
                onChange={(e) => setViralBase(e.target.value)}
                style={{
                  padding: '6px 8px',
                  borderRadius: 10,
                  border: '2px solid #d9b88c',
                  background: '#fffdf7',
                  fontWeight: 700,
                  fontSize: 12,
                }}
              >
                {Object.values(state.activeMenu).map((id) => {
                  const d = DISH_MAP[id];
                  if (!d) return null;
                  return (
                    <option key={id} value={id}>
                      {d.emoji} {d.name}
                    </option>
                  );
                })}
              </select>
              <select
                aria-label="Viral topping"
                value={viralTop}
                onChange={(e) => setViralTop(e.target.value)}
                style={{
                  padding: '6px 8px',
                  borderRadius: 10,
                  border: '2px solid #d9b88c',
                  background: '#fffdf7',
                  fontWeight: 700,
                  fontSize: 12,
                }}
              >
                {VIRAL_TOPPINGS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.emoji} {t.name} (2× {INGREDIENTS[t.ingredient]?.name})
                  </option>
                ))}
              </select>
              <input
                type="text"
                maxLength={32}
                value={viralName}
                onChange={(e) => setViralName(e.target.value)}
                placeholder={`${selectedBaseObj.name} ${selectedTopObj.name}`}
                style={{
                  flex: 1,
                  minWidth: 140,
                  padding: '6px 10px',
                  borderRadius: 10,
                  border: '2px solid #d9b88c',
                  background: '#fffdf7',
                  fontWeight: 700,
                  fontSize: 12,
                }}
              />
              <button
                id="btn-invent-viral"
                className="btn btn-warm btn-sm"
                disabled={!canInventViral}
                onClick={() => {
                  onInventViral(effectiveViralBase, viralTop, viralName);
                  setViralName('');
                }}
              >
                🧪 Launch (RM 60 + 2× {INGREDIENTS[selectedTopObj.ingredient]?.emoji})
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0, fontSize: 16 }}>
              {CATEGORY_LABELS[selectedCat].emoji} {CATEGORY_LABELS[selectedCat].title} (
              {CATEGORY_LABELS[selectedCat].sub})
            </h3>
            <span style={{ fontSize: 12.5, fontWeight: 700, color: '#9e5a10' }}>
              Your Balance: RM {state.rm.toLocaleString()}
            </span>
          </div>

          <div className="card-grid-2">
            {categoryDishes.map((dish) => {
              const unlocked = state.unlockedDishes.includes(dish.id);
              const isActive = state.activeMenu[dish.category] === dish.id;
              const lv = state.dishLevels[dish.id] ?? 1;
              const isMax = lv >= 10;
              const price = getDishPrice(dish.id, lv);
              const nextPrice = getDishPrice(dish.id, lv + 1);
              const xp = getDishXp(dish.id, lv);
              const upgrade = getDishUpgradeCost(dish.id, lv);

              const hasAllIngredients = Object.entries(upgrade.ingredients).every(
                ([ingId, qty]) => (state.ingredients[ingId as IngredientId] ?? 0) >= (qty ?? 0)
              );
              const canUpgrade = unlocked && !isMax && state.rm >= upgrade.rm && hasAllIngredients;
              const canUnlock =
                !unlocked && state.level >= dish.unlockLevel && state.rm >= dish.unlockCost;

              return (
                <div key={dish.id} className={`item-card ${isActive ? 'featured' : ''}`}>
                  <div className="item-card-head">
                    <div className="item-title-row">
                      <div className="item-emoji-box">{dish.emoji}</div>
                      <div>
                        <div className="item-name">{dish.name}</div>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: '#1f6f5f' }}>
                          {unlocked ? `Level ${lv}/10 · RM ${price} · +${xp} XP` : `Unlocks at Shop Lv.${dish.unlockLevel}`}
                        </div>
                      </div>
                    </div>
                    {isActive && <span className="pop-tag">Serving Now</span>}
                  </div>

                  <div className="item-desc">{dish.flavorText}</div>

                  {unlocked ? (
                    <>
                      {!isMax ? (
                        <div className="stat-row">
                          <span className="mini-chip">Next: RM {nextPrice}</span>
                          {Object.entries(upgrade.ingredients).map(([ingId, qty]) => {
                            const ing = INGREDIENTS[ingId as IngredientId];
                            const owned = state.ingredients[ingId as IngredientId] ?? 0;
                            const enough = owned >= (qty ?? 0);
                            return (
                              <span
                                key={ingId}
                                className={`mini-chip ${enough ? 'good' : 'missing'}`}
                                title={ing.name}
                              >
                                {ing.emoji} {owned}/{qty}
                              </span>
                            );
                          })}
                        </div>
                      ) : (
                        <span className="mini-chip good">⭐ MAX LEVEL MASTERED!</span>
                      )}

                      <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                        {!isActive && (
                          <button
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            onClick={() => onSelectDish(dish.category, dish.id)}
                          >
                            Put on Menu
                          </button>
                        )}
                        {!isMax && (
                          <button
                            className="btn btn-warm btn-sm"
                            style={{ flex: 1 }}
                            disabled={!canUpgrade}
                            onClick={() => onUpgradeDish(dish.id)}
                          >
                            Upgrade · RM {upgrade.rm}
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={!canUnlock}
                      onClick={() => onUnlockDish(dish.id)}
                    >
                      {state.level < dish.unlockLevel
                        ? `Requires Shop Lv.${dish.unlockLevel}`
                        : `Unlock Recipe · RM ${dish.unlockCost}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
